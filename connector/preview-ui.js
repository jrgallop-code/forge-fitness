export const UI_URI='ui://level-up/plan-preview-v1.html';
export const UI_HTML=String.raw`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:0;font:14px system-ui,sans-serif;color:light-dark(#242424,#eee);color-scheme:light dark;background:transparent}main{padding:14px 12px 16px}.eyebrow{font-size:11px;font-weight:750;letter-spacing:.1em;color:#e04444}.header{display:flex;justify-content:space-between;align-items:center;gap:12px}h1{font-size:20px;margin:6px 0}p{margin:4px 0;color:light-dark(#606060,#aaa)}.routine{margin:12px 0;border:1px solid light-dark(#ddd,#454545);border-radius:12px;overflow:hidden;border-left:4px solid #c94242}.routine summary{cursor:pointer;padding:12px 14px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px}.routine summary span{font-size:12px;font-weight:400;color:light-dark(#666,#aaa)}.exercise{display:flex;align-items:center;gap:12px;padding:9px 12px;border-top:1px solid light-dark(#eee,#333)}.thumbnail{width:48px;height:48px;border-radius:8px;object-fit:contain;background:#fff}.placeholder{width:48px;height:48px;border-radius:8px;background:light-dark(#eee,#393939);display:grid;place-items:center;font-size:19px}.detail{flex:1;min-width:0}.detail strong{font-weight:650}.meta{font-size:12px;color:light-dark(#666,#aaa);margin-top:3px}.sets{font-size:13px;font-weight:650;white-space:nowrap}.footer{font-size:12px;color:light-dark(#555,#aaa);border-top:1px solid light-dark(#ddd,#454545);padding-top:12px} button{font:inherit;border:1px solid light-dark(#ccc,#555);border-radius:8px;padding:9px 12px;background:transparent;color:inherit;cursor:pointer}button:hover{border-color:#c94242}
</style><main><div class="eyebrow">LEVEL UP · PROGRAM BUILDER</div><div id="root" role="status">Loading workout preview…</div></main>
<script>
const root=document.getElementById('root');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
let rid=0,init;
function send(method,params,id){window.parent.postMessage({jsonrpc:'2.0',method,params,...(id?{id}:{})},'*')}
function size(){send('ui/notifications/size-changed',{height:document.documentElement.scrollHeight})}
function render(data){
 if(!data||!Array.isArray(data.routines))return;root.replaceChildren();
 const header=el('div',null,'header'),title=el('div');title.append(el('h1',data.title||'Workout plan'),el('p',data.routines.length+' training days · '+data.routines.reduce((n,r)=>n+(Number(r.workingSets)||0),0)+' working sets'));header.append(title);root.append(header);
 for(const r of data.routines){const details=el('details',null,'routine');details.open=true;const summary=el('summary',null);summary.append(el('strong',r.name),el('span',r.workingSets+' sets'));details.append(summary);
  for(const ex of r.exercises||[]){const row=el('div',null,'exercise');let image;
   if(typeof ex.imageUrl==='string'&&ex.imageUrl.startsWith('https://app.leveluphypertrophy.com/assets/exercise-thumbnails/')){image=el('img',null,'thumbnail');image.src=ex.imageUrl;image.alt='';image.loading='lazy';image.addEventListener('error',()=>image.replaceWith(el('div','↔','placeholder')),{once:true});}else image=el('div','↔','placeholder');
   const desc=el('div',null,'detail');desc.append(el('strong',ex.name),el('div',[ex.muscleGroup,ex.equipment].filter(Boolean).join(' · '),'meta'));row.append(image,desc,el('div',ex.sets+' × '+ex.low+'–'+ex.high,'sets'));details.append(row);
  } details.addEventListener('toggle',size);root.append(details);
 }
 const footer=el('div',null,'footer');footer.append(el('p','Preview only. Review days and exercises before saving.'));root.append(footer);size();
}
window.addEventListener('message',e=>{if(e.source!==parent||e.data?.jsonrpc!=='2.0')return;const msg=e.data;if(msg.id===init&&msg.result){send('ui/notifications/initialized',{});size()}if(msg.method==='ui/notifications/tool-result')render(msg.params?.structuredContent)});
if(window.openai?.toolOutput)render(window.openai.toolOutput);
init=++rid;send('ui/initialize',{appInfo:{name:'Level Up Plan Preview',version:'1.0.0'},appCapabilities:{},protocolVersion:'2026-01-26'},init);
new ResizeObserver(size).observe(document.body);
</script></html>`;
