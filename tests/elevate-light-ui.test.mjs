import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Light UI is isolated and does not alter navigation or logger hit targets',()=>{
 const css=read('css/elevate-light-ui.css').replace(/\/\*[\s\S]*?\*\//g,'');
 let count=0;
 for(const [,sel,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){assert.ok(sel.trim().startsWith('html[data-theme="elevate-light"]'),sel);assert.doesNotMatch(body,/(?:^|;)\s*(?:display|position|z-index|pointer-events|touch-action|overflow|transform|grid-template-columns)\s*:/);if(sel.includes('session-set-row')||sel.includes('bottom-nav'))assert.doesNotMatch(body,/(?:^|;)\s*(?:width|height|min-height|padding|margin|gap)\s*:/);count++;}
 assert.ok(count>=25);assert.match(read('index.html'),/css\/elevate-light-ui\.css\?v=1/);assert.match(read('tools/verify-ipa-thumbnails.py'),/css\/elevate-light-ui\.css/);
});
