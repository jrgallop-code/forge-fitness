import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('css/elevate-typography.css');
test('load the shared type layer after legacy theme and keypad styles; cache for offline use',()=>{
    const html=read('index.html');
    const asset='css/elevate-typography.css?v=2';
    assert.equal(html.split(asset).length,2);
    assert(html.indexOf(asset)>html.indexOf('css/elevate-section-layout.css'));
    assert(html.indexOf(asset)>html.indexOf('css/logger-keypad.css'));
    assert(read('service-worker.js').includes('"./'+asset+'"'));
    assert.match(read('service-worker.js'),/typography-20261231-1/);
});
test('shared semantic roles use native type and restrained weights in both themes',()=>{
    assert.match(css,/--lu-type-family:\s*-apple-system,\s*BlinkMacSystemFont,\s*system-ui/);
    for (const [token,value] of Object.entries({page:'25px',section:'19px',row:'17px',body:'15px',detail:'13px',caption:'12px',regular:'400',medium:'500',semibold:'600'})) {
        assert(css.includes('--lu-type-'+token+': '+value+';'),token);
    }
    const rules=css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]+)\}/g);
    let count=0;
    for(const [,selectors,body] of rules){
        count++;
        assert(selectors.includes('[data-theme="elevate-light"]')&&selectors.includes('[data-theme="elevate-dark"]'));
        for(const declaration of body.split(';').filter(x=>x.trim())){
            const property=declaration.split(':')[0].trim();
            assert.match(property,/^(--lu-type-[\w-]+|font-(family|size|weight|variant-numeric)|letter-spacing|line-height|text-transform|white-space|overflow-wrap)$/,'Unexpected non-typography property: '+property);
        }
    }
    assert(count>=20);
    assert.match(css,/\.session-set-row,\.session-warmup-row\) input[\s\S]*?font-size: 16px !important/);
});
