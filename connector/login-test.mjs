import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('./connect.html',import.meta.url),'utf8').split('<script type=module>')[1].split('</script>')[0];
for(const method of ['apple','google','wrongState','unknown']){
 const calls=[],els=[],storage=new Map();
 let options,apple;
 const main={append(...items){els.push(...items)},replaceChildren(){els.length=0}};
 const info={},ctx={URLSearchParams,TextEncoder,crypto,location:{hash:'#%3Fscope%3Dtraining.read',reload(){calls.push('reload')}},history:{replaceState(){}},localStorage:{getItem(){}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 document:{querySelector:q=>q==='main'?main:info,head:{append:s=>s.onload()},createElement:tag=>({tag,style:{}})},
 google:{accounts:{id:{initialize:o=>options=o,renderButton(){}}}},
 AppleID:{auth:{init:o=>apple=o,signIn:()=>({authorization:{state:method==='wrongState'?'bad':apple.state,id_token:'test',code:'test'}})}},
 fetch:async url=>{calls.push(url);return {ok:method!=='unknown',json:async()=>({token:'test',enabled:true,redirectURI:'https://leveluphypertrophy.com/coach-join.html'})}}};
 ctx.window=ctx;ctx.top=ctx.self=ctx;
 const run=()=>vm.runInNewContext('(async()=>{'+source+'})()',ctx);
 await run();
 if(method==='google'||method==='unknown')await options.callback({credential:'test'});
 else {const btn=els.find(e=>e.tag==='button');for(let i=0;btn.disabled&&i<100;i++)await new Promise(r=>setTimeout(r,2));await btn.onclick()}
 if(['apple','google'].includes(method)){
 assert(calls.includes('reload'));await run();await new Promise(r=>setImmediate(r));assert(els.some(e=>e.textContent==='Allow access'));assert(!storage.size)
 }else assert(!calls.includes('reload'));
 if(method==='wrongState')assert(!calls.some(s=>s.includes('/session/')));
 assert(!calls.some(s=>/approve|drafts/.test(s)));console.log(method,'passed')
}
