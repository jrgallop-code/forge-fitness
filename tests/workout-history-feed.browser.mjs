import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {browserSource} from './workout-history-feed.fixture.mjs';
const {firefox,webkit}=createRequire(import.meta.url)('playwright');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const styles=[...read('index.html').matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)]
    .map(m=>m[1]).filter(p=>existsSync(new URL('../'+p,import.meta.url))).map(read).join('\n');
const engine=process.env.HISTORY_ENGINE||'firefox';
const browser=await ({firefox,webkit}[engine]).launch({headless:true});
try {
    for(const theme of ['elevate-light','elevate-dark']) {
        for(const width of [320,390,430]){
            // setContent alone can retain global lexical bindings and old fixture state.
            const page=await browser.newPage({viewport:{width,height:844}});
            const errors=[];
            page.on('pageerror',error=>errors.push(error.message));
            try {
            await page.setContent(`<!doctype html><html class="levelup-native-ios" data-theme="${theme}" data-theme-mode="${theme.endsWith('light')?'light':'dark'}"><head><style>${styles}</style></head><body><div id="app"><main id="content"></main></div><div class="bottom-nav" style="position:fixed;z-index:30000;bottom:0"><button>Home</button></div></body></html>`);
            await page.addScriptTag({content:browserSource});
            assert.deepEqual(errors,[],`${theme} ${width}: history fixture script error`);
            const cards=page.locator('.history-workout-card');
            assert.equal(await cards.count(),3,`${theme} ${width}: history initial render`);
            const card=cards.first();
            assert.equal(await card.getAttribute('data-session-id'),'newest');
            assert.equal(await card.locator('.history-exercise-row').count(),5);
            const s=await card.evaluate(el=>{const c=getComputedStyle(el);return [c.backgroundColor,c.borderRadius,c.borderBottomWidth,c.boxShadow]});
            assert.deepEqual(s,['rgba(0, 0, 0, 0)','0px','4px','none'],`${theme} ${width} flat divider`);
            const rows=await card.locator('.history-exercise-row').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect(),thumb=el.querySelector('.routine-thumbnail').getBoundingClientRect();return {x:r.x,right:r.right,height:r.height,thumb:thumb.width};}));
            for(const r of rows)assert(r.x>=-1&&r.right<=width+1&&r.height>=48&&Math.abs(r.thumb-48)<1,'Thumbnail row fits device');
            await card.locator('.history-exercise-row').first().click();
            const modal=page.locator('#workout-history-preview');
            assert.equal(await modal.count(),1);
            assert.equal(await modal.locator('.workout-preview-exercise').count(),5);
            assert.equal(await modal.locator('.workout-preview-parent-set').count(),5);
            assert(await modal.locator('.workout-preview-drop-list').isVisible(),'Drop set details preserved');
            assert.match(await modal.innerText(),/RIR 2/);
            assert.match(await modal.innerText(),/900 m/);
            assert.equal(await modal.locator('[data-preview-edit]').innerText(),'Edit');
            const overlay=await modal.evaluate(el=>({z:Number(getComputedStyle(el).zIndex),rect:el.getBoundingClientRect().toJSON()}));
            assert(overlay.z>30001&&Math.abs(overlay.rect.width-width)<1,'Detail overlays native tab bar');
            const sheet=modal.locator('.workout-history-preview-sheet');
            const scroll=await sheet.evaluate(el=>{el.scrollTop=el.scrollHeight;return [el.scrollTop,el.clientHeight,el.scrollHeight];});
            assert(scroll[0]>0&&scroll[2]>scroll[1],'Detail exercises scroll vertically');
            const bar=await modal.locator('.workout-preview-header').boundingBox();
            assert(bar&&bar.y>=-1&&bar.y<16,'Toolbar stays visible while scrolling');
            await modal.locator('[data-preview-close]').click();
            assert.equal(await modal.count(),0);
            assert.equal(await page.evaluate(()=>document.activeElement?.hasAttribute('data-history-open')),true);
            await card.locator('[data-history-open]').click();
            await modal.locator('[data-preview-edit]').click();
            assert.equal(await modal.count(),0);
            assert.deepEqual(await page.evaluate(()=>window.historyTest.calls.slice(-2)),[['navigate','workout'],['edit','newest']]);
            await card.locator('[data-history-open]').click();
            await modal.locator('[data-preview-resume]').click();
            assert.deepEqual(await page.evaluate(()=>window.historyTest.calls.slice(-2)),[['navigate','workout'],['resume','newest']]);
            await card.locator('.delete-history-workout').click();
            assert.equal(await page.locator('.history-workout-card').count(),2);
            assert.deepEqual(await page.evaluate(()=>window.historyTest.calls.slice(-1)),[['delete','newest']]);
            assert.deepEqual(errors,[],`${theme} ${width}: unexpected page errors`);
            console.log(`Verified history ${theme} ${width}px (${engine})`);
            } finally { await page.close(); }
        }
    }
    console.log('Workout history UI and existing actions verified in both Elevate themes at 320/390/430px ('+engine+')');
}finally{await browser.close()}
