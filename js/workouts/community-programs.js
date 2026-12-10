import {createSharedWorkoutPackage,importSharedWorkoutPackage} from './workout-sharing.js';
const base='https://api.leveluphypertrophy.com/v1/community-programs';
const token=()=>{try{return JSON.parse(localStorage.getItem('level_up_cloud_session')||'null')?.token||''}catch{return ''}};
async function api(path='',method='GET',body){
 const headers={Accept:'application/json'};if(token())headers.Authorization='Bearer '+token();
 if(body!==undefined)headers['Content-Type']='application/json';
 const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const v=await r.json();if(!r.ok)throw Error(v.error||'Community unavailable');return v;
}
export async function submitCommunityProgram(plan,creatorName){
 if(!token())throw Error('Sign in to publish a program.');
 return api('','POST',{workout:createSharedWorkoutPackage(plan),creatorName,permissionConfirmed:true});
}
export function openCommunityPrograms(initialOwn=false){
 if(document.querySelector('[data-community-dialog]'))return;
 const d=document.createElement('dialog');d.dataset.communityDialog='';d.style.cssText='width:min(92vw,640px);max-height:85dvh;background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:18px;padding:16px;overflow:auto';
 const h=document.createElement('h2');h.textContent='Community Programs';
 const close=document.createElement('button');close.textContent='Close';close.className='secondary-btn';close.onclick=()=>d.close();
 const tabs=document.createElement('div'),body=document.createElement('div');tabs.style.cssText='display:flex;gap:8px;margin:12px 0';
 const browse=document.createElement('button'),mine=document.createElement('button');browse.textContent='Newest';mine.textContent='My publications';browse.className=mine.className='secondary-btn';tabs.append(browse,mine);d.append(h,close,tabs,body);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
 const load=mountCommunityPrograms(body);
 browse.onclick=()=>load();mine.onclick=()=>load(true);d.showModal();load(initialOwn);
}

export function mountCommunityPrograms(body,getQuery=()=>"",initialOwn=false){
 let generation=0;
 async function load(own=false,offset=0){
  const current=++generation;body.textContent='Loading…';
  try{
   const v=await api(own?'/mine':'?offset='+offset);if(current!==generation||!body.isConnected)return;body.replaceChildren();
   if(!v.programs.length)body.textContent=own?'No submissions yet.':'No approved community programs yet.';
   const query=String(getQuery()).trim().toLowerCase();
   const visible=v.programs.filter(p=>own||!query||[p.workout.plan.name,p.creatorName,p.workout.plan.description].join(" ").toLowerCase().includes(query));
   if(v.programs.length&&!visible.length)body.textContent="No matches on this page.";
   for(const p of visible){
    const card=document.createElement('section');card.style.cssText='border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0';
    const title=document.createElement('strong');title.textContent=p.workout.plan.name;
    const meta=document.createElement('p');meta.textContent='By '+p.creatorName+' · '+p.workout.plan.days.length+' days'+(own?' · '+p.status:'');
    const desc=document.createElement('p');desc.textContent=p.workout.plan.description||'';
    card.append(title,meta,desc);
    const button=document.createElement('button');button.className='primary-btn';button.textContent=own?'Withdraw':'Add to My Routines';button.disabled=own&&p.status==='withdrawn';
    button.onclick=async()=>{button.disabled=true;try{if(own){if(!confirm('Withdraw this listing?')){button.disabled=false;return}await api('/'+encodeURIComponent(p.id),'DELETE');load(true)}else{importSharedWorkoutPackage(p.workout);button.textContent='Added'}}catch(e){button.textContent=e.message;button.disabled=false}};
    card.append(button);
    if(!own){const report=document.createElement('button');report.className='secondary-btn';report.textContent='Report';report.onclick=async()=>{if(!confirm('Report this program for moderation?'))return;try{await api('/'+encodeURIComponent(p.id)+'/report','POST');report.textContent='Reported';report.disabled=true}catch(e){report.textContent=e.message}};card.append(report);}
    body.append(card);
   }
   if(!own&&v.hasMore){const next=document.createElement('button');next.textContent='Next page';next.onclick=()=>load(false,offset+20);body.append(next);}
  }catch(e){if(current===generation)body.textContent=e.message;}
 }

 return load;
}
