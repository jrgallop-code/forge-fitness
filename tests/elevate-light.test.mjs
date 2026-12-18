import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Elevate Light is an independent persisted light appearance',()=>{
 const js=read('js/core/appearance-theme.js'),html=read('index.html'),css=read('css/appearance-themes.css');
 assert.match(js,/id: "elevate-light", name: "Elevate Light", description: "White · Electric blue", mode: "light"/);
 assert.match(html,/\["arctic","pure","ocean","elevate-light"\]\.includes\(r\)/);
 const light=css.match(/html\[data-theme="elevate-light"\] \{([^}]+)\}/)[1];
 assert.match(light,/--bg:#ffffff/);assert.match(light,/--accent:#3788fa/);assert.match(light,/--text:#16181c/);
 const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 for(const [a,b] of [['#16181c','#ffffff'],['#5e6673','#eef1f5'],['#175bb5','#ffffff'],['#101114','#3788fa']])assert.ok((Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)>=4.5);
 const late=read('css/ios-visual-refinement.css').split('/* Elevate Light inherits')[1];
 for(const [,selector,body] of late.slice(late.indexOf('*/')+2).matchAll(/([^{}]+)\{([^{}]*)\}/g)){assert.ok(selector.trim().startsWith('html[data-theme="elevate-light"]'));assert.doesNotMatch(body,/(?:^|;)\s*(?:display|position|width|height|padding|margin|overflow|pointer-events|touch-action)\s*:/);}
});
