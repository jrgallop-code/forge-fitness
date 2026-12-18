import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Elevate v2 is scoped to optional appearance and avoids layout changes',()=>{
 const css=read('css/ios-visual-refinement.css').split('/* Elevate visual experiment v2')[1].split('/* Elevate Light inherits')[0];
 assert.ok(css);
 const rules=css.slice(css.indexOf('*/')+2).matchAll(/([^{}]+)\{([^{}]*)\}/g);
 let count=0;
 for(const [,selector,body] of rules){
  assert.ok(selector.trim().startsWith('html[data-theme="elevate"]'),selector);
  assert.doesNotMatch(body,/(?:^|;)\s*(?:display|position|width|height|min-height|max-height|padding|margin|gap|overflow|transform|pointer-events|z-index|grid-template-columns|touch-action)\s*:/);
  count++;
 }
 assert.ok(count>=20);
 assert.match(read('index.html'),/ios-visual-refinement\.css\?v=20261207-1-elevate-v2/);
});
