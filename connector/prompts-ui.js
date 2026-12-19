import {LOGO_DATA_URI} from './brand.js';
export const PROMPTS_URI='ui://level-up/coach-home-v1.html';
export const PROMPTS_HTML=String.raw`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
*{box-sizing:border-box}
body{margin:0;background:transparent;color:#172033;font:14px system-ui,-apple-system,sans-serif;color-scheme:light}
main{background:#fff;border:1px solid #e0e5ed;border-radius:16px;padding:16px;max-width:720px;margin:auto}
.brand{display:flex;align-items:center;gap:11px}.logo{width:44px;height:44px;border-radius:10px;object-fit:contain;background:#101722}
.identity{flex:1}.identity strong{display:block;font-size:16px;letter-spacing:-.25px}.connected[hidden]{display:none}.connected{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#23724b;background:#e7f5ed;border-radius:5px;padding:3px 7px;font-weight:600;margin-top:4px}
.hero{margin:20px 0 12px}h1{font-size:clamp(20px,5vw,26px);line-height:1.2;letter-spacing:-.65px;margin:0;font-weight:740}
.askline{display:grid;gap:8px;margin:0 0 17px}.askline textarea{display:block;resize:vertical;min-height:78px;max-height:180px;width:100%;font:inherit;line-height:1.5;border:1px solid #d7dfe9;border-radius:12px;padding:11px;background:#fff;color:inherit}.askline textarea:focus{outline:2px solid #287af5;outline-offset:1px}
.primary{background:#287af5;color:white;border:0;border-radius:9px;padding:11px 14px;font:inherit;font-weight:700;cursor:pointer;width:100%}.primary:disabled{background:#96b7e9;cursor:default}.primary:focus-visible{outline:2px solid #287af5;outline-offset:2px}
.quick-label{color:#657286;font-size:12px;font-weight:600;margin:0 0 9px;padding-top:14px;border-top:1px solid #e4e9ef}
.prompts{display:grid;gap:8px}.prompt{display:flex;gap:11px;align-items:center;width:100%;padding:12px;background:#fff;border:1px solid #e2e7ee;color:inherit;border-radius:11px;text-align:left;font:inherit;cursor:pointer}.prompt:hover,.prompt:focus-visible{outline:2px solid #287af5;outline-offset:1px}
.mark{display:grid;place-items:center;flex:0 0 26px;height:26px;color:#287af5;font-size:20px;font-weight:750}.prompt-label{font-size:14px;font-weight:650}.arrow{margin-left:auto;color:#68798c;font-size:20px}
.status{font-size:12px;color:#566478;margin-top:8px}.status:empty{display:none}
@media(max-width:360px){main{padding:12px}.prompt{padding:10px}}
@media(prefers-color-scheme:dark){body{color-scheme:dark;color:#edf3fa}main{background:#18212d;border-color:#384352}.askline textarea,.prompt{background:#1e2836;border-color:#3d4a59}.quick-label,.status,.arrow{color:#a1afbe}.quick-label{border-color:#3a4655}.connected{background:#1e4936;color:#a9e5c4}.mark{color:#83b5ff}.primary:disabled{background:#3d587c}}
</style><main><div class="brand"><img class="logo" alt="Level Up logo" src="`+LOGO_DATA_URI+String.raw`"><div class="identity"><strong>Level Up AI Coach</strong><span id="connection" class="connected" hidden>Connected</span></div></div><div class="hero"><h1>How can I help you today?</h1></div><div id="root">Loading your available options…</div><div class="status" id="status" role="status"></div></main>
<script>
const root=document.getElementById('root'),status=document.getElementById('status');let rid=0,init,ready=false;const pending=new Map();
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
function send(method,params,id){parent.postMessage({jsonrpc:'2.0',method,params,...(id?{id}:{})},'*')}
function size(){send('ui/notifications/size-changed',{height:document.documentElement.scrollHeight})}
function ask(text){if(window.openai?.sendFollowUpMessage&&!ready){window.openai.sendFollowUpMessage({prompt:text});return}const id=++rid;pending.set(id,true);status.textContent='Opening your request…';send('ui/message',{role:'user',content:[{type:'text',text}]},id)}
function render(data){if(!Array.isArray(data?.prompts))return;root.replaceChildren();document.getElementById('connection').hidden=false;
 const askForm=el('form',null,'askline'),input=el('textarea');input.placeholder='Build me a workout, review my nutrition, or ask about my progress…';input.maxLength=1000;input.rows=3;input.required=true;input.setAttribute('aria-label','Ask your Level Up coach');const askBtn=el('button','Ask coach','primary');askBtn.type='submit';askBtn.disabled=true;input.addEventListener('input',()=>{askBtn.disabled=!input.value.trim()});askForm.append(input,askBtn);askForm.addEventListener('submit',e=>{e.preventDefault();const text=input.value.trim();if(text)ask('Using Level Up: '+text)});root.append(askForm);
 if(data.prompts.length){root.append(el('p','Quick actions','quick-label'));const prompts=el('div',null,'prompts');for(const p of data.prompts){const b=el('button',null,'prompt');b.type='button';const icon=el('span',p.mark||'›','mark');icon.setAttribute('aria-hidden','true');b.append(icon,el('span',p.title||p.label,'prompt-label'),el('span','›','arrow'));b.addEventListener('click',()=>ask(p.prompt));prompts.append(b)}root.append(prompts)}size();
}
window.addEventListener('message',e=>{if(e.source!==parent||e.data?.jsonrpc!=='2.0')return;const m=e.data;if(m.id===init&&m.result){ready=true;send('ui/notifications/initialized',{});size()}if(pending.has(m.id)){pending.delete(m.id);status.textContent=m.error||m.result?.isError?'Could not open the request. Try again.':''}if(m.method==='ui/notifications/tool-result')render(m.params?.structuredContent)});
if(window.openai?.toolOutput)render(window.openai.toolOutput);init=++rid;send('ui/initialize',{appInfo:{name:'Level Up AI Coach',version:'3.0.0'},appCapabilities:{},protocolVersion:'2026-01-26'},init);
new ResizeObserver(size).observe(document.body);
</script></html>`;
