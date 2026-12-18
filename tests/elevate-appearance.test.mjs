import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Elevate is selectable, persistent, and boot-safe',()=>{
 const store=new Map(),root={dataset:{},style:{}};
 const ctx=vm.createContext({localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},document:{documentElement:root,querySelector:()=>null,addEventListener:()=>{}},window:{addEventListener:()=>{},setTimeout:()=>1,clearTimeout:()=>{},dispatchEvent:()=>{}},requestAnimationFrame:()=>{},CustomEvent:class{},Event:class{}});
 vm.runInContext(read('js/core/appearance-theme.js').replace(/^import .*;\n/gm,'').replace(/export /g,''),ctx);
 assert.equal(ctx.applyAppearanceTheme('elevate',{announce:false}).effective,'elevate');
 assert.equal(ctx.getAppearanceTheme(),'elevate');
 assert.equal(root.dataset.themeMode,'dark');
 assert.equal(ctx.applyAppearanceTheme('arctic',{announce:false}).effective,'arctic');
 assert.match(read('index.html'),/"slate","pulse","elevate"/);
 assert.match(read('css/appearance-themes.css'),/\.theme-preview-elevate\{/);
});
test('Elevate theme uses flat surfaces and accessible text',()=>{
 const css=read('css/appearance-themes.css');
 const block=css.match(/html\[data-theme="elevate"\] \{([\s\S]*?)\n\}/)[1];
 for(const hex of ['#101114','#1c1e23','#3788fa','#f5f6f8','#969ca8','#35b978'])assert.ok(block.includes(hex));
 const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 for(const [a,b] of [['#f5f6f8','#1c1e23'],['#969ca8','#24272d'],['#3788fa','#101114'],['#79b3ff','#1c1e23']])assert.ok((Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)>=4.5);
 assert.match(read('js/core/muscle-map-colors.js'),/elevate: \{ recovery: "#3788FA"/);
});
