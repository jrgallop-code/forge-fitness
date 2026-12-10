import {createSharedWorkoutPackage,importSharedWorkoutPackage} from './workout-sharing.js';
const base='https://api.leveluphypertrophy.com/v1/community-programs';
const token=()=>{try{return JSON.parse(localStorage.getItem('level_up_cloud_session')||'null')?.token||''}catch{return ''}};
async function api(path='',method='GET',body){
 const headers={Accept:'application/json'};if(token())headers.Authorization='Bearer '+token();
 if(body!==undefined)headers['Content-Type']='application/json';
 const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const v=await r.json();if(!r.ok)throw Error(v.error||'Community unavailable');return v;
}
export async function getCreatorProfile(){return (await api('/profile')).profile;}
export function editCreatorProfile(profile=null){
 return new Promise((resolve,reject)=>{
 const d=document.createElement('dialog');d.style.cssText='position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100dvh;max-height:none;box-sizing:border-box;background:var(--surface);color:var(--text);border:0;padding:calc(env(safe-area-inset-top) + 18px) 18px calc(env(safe-area-inset-bottom) + 18px);overflow:auto';
 const form=document.createElement('form');const h=document.createElement('h2');h.textContent='Your Creator Profile';const intro=document.createElement('p');intro.textContent='Set up once. Your public name and profile will be used for all future community publications.';form.append(h,intro);
 const inputs={};for(const [key,label,max] of [['displayName','Display name',40],['username','Username',30],['bio','Biography (optional)',500],['instagram','Instagram URL (optional)',500],['youtube','YouTube URL (optional)',500],['website','Website URL (optional)',500]]){
 const l=document.createElement('label');l.style.cssText='display:grid;gap:6px;margin:12px 0';l.textContent=label;const input=document.createElement(key==='bio'?'textarea':'input');input.value=profile?.[key]||'';input.maxLength=max;input.required=key==='displayName'||key==='username';if(key==='username')input.pattern='[A-Za-z0-9_]{3,30}';input.style.cssText='width:100%;box-sizing:border-box;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:12px;font-size:16px';l.append(input);form.append(l);inputs[key]=input;}
 let photo=profile?.photo||'';const avatar=document.createElement('img');avatar.alt='Profile photo';avatar.style.cssText='width:80px;height:80px;object-fit:cover;border-radius:50%;display:block';avatar.hidden=!photo;if(photo)avatar.src=photo;
 const file=document.createElement('input');file.type='file';file.accept='image/*';const photoLabel=document.createElement('label');photoLabel.textContent='Profile photo (optional)';photoLabel.append(file);const remove=document.createElement('button');remove.type='button';remove.textContent='Remove photo';remove.className='secondary-btn';remove.onclick=()=>{photo='';avatar.hidden=true;file.value=''};
 const status=document.createElement('p');status.setAttribute('role','status');const save=document.createElement('button');save.type='submit';save.className='primary-btn';save.textContent='Save profile';const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary-btn';cancel.textContent='Cancel';cancel.onclick=()=>d.close();
 file.onchange=async()=>{save.disabled=true;let url;try{const f=file.files[0];if(!f)return;url=URL.createObjectURL(f);const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const size=Math.min(img.width,img.height);canvas.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,256,256);photo=canvas.toDataURL('image/jpeg',.75);avatar.src=photo;avatar.hidden=false;status.textContent=''}catch(e){status.textContent='Unable to load photograph.'}finally{if(url)URL.revokeObjectURL(url);save.disabled=false}};
 form.append(avatar,photoLabel,remove,status,save,cancel);d.append(form);document.body.append(d);let completed=false;
 d.addEventListener('close',()=>{d.remove();if(!completed)reject(Error('Profile setup cancelled.'))},{once:true});
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const v=await api('/profile','PUT',{...Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.value.trim()])),photo});completed=true;resolve(v.profile);d.close()}catch(err){status.textContent=err.message;save.disabled=false}};
 d.showModal();
 });
}
export async function ensureCreatorProfile(){const profile=await getCreatorProfile();return profile||editCreatorProfile();}
export async function submitCommunityProgram(plan,creatorName){
 if(!token())throw Error('Sign in to publish a program.');
 await ensureCreatorProfile();return api('','POST',{workout:createSharedWorkoutPackage(plan),permissionConfirmed:true});
}
export function openCommunityPrograms(initialOwn=false){
 if(document.querySelector('[data-community-dialog]'))return;
 const d=document.createElement('dialog');d.dataset.communityDialog='';
 d.style.cssText='position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100dvh;max-height:none;box-sizing:border-box;background:var(--surface);color:var(--text);border:0;padding:calc(env(safe-area-inset-top) + 18px) 18px calc(env(safe-area-inset-bottom) + 18px);overflow:auto';
 const h=document.createElement('h2');h.textContent=initialOwn?'My Publications':'Community Programs';
 const close=document.createElement('button');close.textContent='‹ Back';close.className='secondary-btn';close.onclick=()=>d.close();
 const intro=document.createElement('p');intro.textContent='Share your training routines. Every submission is reviewed by Level Up before it appears publicly.';
 const publish=document.createElement('button');publish.className='primary-btn';publish.textContent='Publish an existing routine';publish.style.cssText='width:100%;margin:12px 0;min-height:46px';
 const body=document.createElement('div');
 const profileButton=document.createElement('button');profileButton.type='button';profileButton.className='secondary-btn';profileButton.textContent='Create / edit creator profile';profileButton.onclick=async()=>{try{const p=await getCreatorProfile();const updated=await editCreatorProfile(p);profileButton.textContent='Publishing as @'+updated.username;}catch(e){if(e.message!=='Profile setup cancelled.')alert(e.message)}};if(initialOwn&&token())getCreatorProfile().then(p=>{if(p&&d.isConnected)profileButton.textContent='Publishing as @'+p.username}).catch(()=>{});d.append(close,h,intro,profileButton,publish,body);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
 const load=mountCommunityPrograms(body);
 publish.onclick=()=>{
  let plans=[];try{plans=JSON.parse(localStorage.getItem('forge_workout_plans')||'[]')}catch{}
  body.replaceChildren();const title=document.createElement('h3');title.textContent='Choose a routine';body.append(title);
  const back=document.createElement('button');back.className='secondary-btn';back.textContent='Back to publications';back.onclick=()=>load(true);body.append(back);
  if(!Array.isArray(plans)||!plans.length){const p=document.createElement('p');p.textContent='Create a workout in My Routines first.';body.append(p);return}
  for(const plan of plans.filter(p=>p?.id&&Array.isArray(p.days))){
   const b=document.createElement('button');b.className='secondary-btn';b.style.cssText='display:block;width:100%;margin:8px 0;text-align:left;padding:12px';b.textContent=String(plan.name||'Routine')+' · '+plan.days.length+' days';
   b.onclick=()=>renderSubmission(body,plan,()=>load(true));body.append(b);
  }
 };
 // Server authorizes all moderation requests; no owner role is inferred from local storage.
 const admin=document.createElement('button');admin.type='button';admin.className='secondary-btn';admin.textContent='Review submissions';admin.hidden=true;d.insertBefore(admin,body);
 admin.onclick=async()=>{body.textContent='Loading review queue…';try{const v=await api('/queue/moderate');body.replaceChildren();if(!v.programs.length)body.textContent='No submissions to review.';for(const p of v.programs){const card=document.createElement('section');card.style.cssText='border:1px solid var(--line);border-radius:12px;padding:12px;margin:12px 0';const title=document.createElement('h3');title.textContent=p.workout.plan.name;const meta=document.createElement('p');meta.textContent='By '+p.creatorName+' · '+p.status;const desc=document.createElement('p');desc.textContent=p.workout.plan.description||'';card.append(title,meta,desc);for(const day of p.workout.plan.days){const heading=document.createElement('strong');heading.textContent=day.name;card.append(heading);const list=document.createElement('ul');for(const ex of day.exercises){const li=document.createElement('li');li.textContent=ex.id.replace(/[-_]/g,' ')+' · '+ex.sets+' sets × '+ex.reps;list.append(li)}card.append(list)}for(const [label,status] of [['Approve and publish','public'],['Hide / reject','hidden']]){const b=document.createElement('button');b.type='button';b.className=status==='public'?'primary-btn':'secondary-btn';b.textContent=label;b.onclick=async()=>{if(!confirm(label+'?'))return;b.disabled=true;try{await api('/'+encodeURIComponent(p.id)+'/moderate','PUT',{status});admin.click()}catch(e){b.textContent=e.message;b.disabled=false}};card.append(b)}body.append(card)}}catch(e){body.textContent=e.message}};
 if(initialOwn&&token())fetch('https://api.leveluphypertrophy.com/v1/me',{headers:{Authorization:'Bearer '+token()}}).then(r=>r.ok?r.json():null).then(v=>{if(v?.user?.isAdmin===true&&d.isConnected)admin.hidden=false}).catch(()=>{});
 d.showModal();load(initialOwn);
}
function renderSubmission(body,plan,onDone){
 body.replaceChildren();const form=document.createElement('form');
 const title=document.createElement('h3');title.textContent='Review your publication';form.append(title);
 function field(label,value,max,multiline=false){const l=document.createElement('label');l.style.cssText='display:grid;gap:6px;margin:12px 0';l.textContent=label;const el=document.createElement(multiline?'textarea':'input');el.value=String(value||'');el.maxLength=max;el.style.cssText='width:100%;box-sizing:border-box;padding:10px;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:10px;font-size:16px';l.append(el);form.append(l);return el}
 const name=field('Program name',plan.name,120);name.required=true;
 const desc=field('Public description',plan.description,2000,true);
 const creator=document.createElement('p');creator.textContent='Your saved creator profile will be used automatically.';form.append(creator);getCreatorProfile().then(p=>{if(p&&creator.isConnected)creator.textContent='Publishing as @'+p.username}).catch(()=>{});
 const summary=document.createElement('p');summary.textContent=plan.days.length+' training days · '+plan.days.reduce((n,d)=>n+(d.exercises||[]).length,0)+' exercises. Personal training history and logged weights are not included.';form.append(summary);
 const consent=document.createElement('label');consent.style.cssText='display:flex;align-items:flex-start;gap:8px;margin:16px 0';const check=document.createElement('input');check.type='checkbox';check.required=true;consent.append(check,document.createTextNode('I have permission to distribute this routine and understand it will be public after approval.'));form.append(consent);
 const submit=document.createElement('button');submit.className='primary-btn';submit.type='submit';submit.textContent='Submit for review';const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary-btn';cancel.textContent='Cancel';cancel.onclick=onDone;const status=document.createElement('p');status.setAttribute('role','status');form.append(submit,cancel,status);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{await submitCommunityProgram({...plan,name:name.value,description:desc.value},undefined);status.textContent='Submitted for review. Your original routine is unchanged.';submit.textContent='Submitted';cancel.textContent='View my publications'}catch(err){status.textContent=err.message;submit.disabled=false}};
 body.append(form);
}

async function openPublicCreator(id){
 const v=await api('/creator-'+encodeURIComponent(id));const p=v.profile;
 const d=document.createElement('dialog');d.style.cssText='position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100dvh;max-height:none;box-sizing:border-box;background:var(--surface);color:var(--text);border:0;padding:calc(env(safe-area-inset-top) + 18px) 18px calc(env(safe-area-inset-bottom) + 18px);overflow:auto';
 const back=document.createElement('button');back.type='button';back.className='secondary-btn';back.textContent='‹ Back';back.onclick=()=>d.close();d.append(back);
 if(p.photo){const img=document.createElement('img');img.src=p.photo;img.alt='Creator profile photo';img.style.cssText='display:block;width:88px;height:88px;border-radius:50%;object-fit:cover;margin:16px auto';d.append(img)}
 const h=document.createElement('h2');h.textContent=p.displayName;const handle=document.createElement('p');handle.textContent='@'+p.username;const bio=document.createElement('p');bio.textContent=p.bio||'';d.append(h,handle,bio);
 for(const [key,label] of [['instagram','Instagram'],['youtube','YouTube'],['website','Website']]){if(!p[key])continue;try{const url=new URL(p[key]);if(url.protocol!=='https:')continue;const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=label;link.style.cssText='display:inline-block;margin:0 12px 12px 0';d.append(link)}catch{}}
 const heading=document.createElement('h3');heading.textContent='Published Programs';d.append(heading);
 for(const program of v.programs){const card=document.createElement('section');card.style.cssText='border:1px solid var(--line);padding:12px;border-radius:12px;margin:10px 0';const name=document.createElement('strong');name.textContent=program.workout.plan.name;const meta=document.createElement('p');meta.textContent=program.workout.plan.days.length+' days · '+(program.workout.plan.description||'');const add=document.createElement('button');add.className='primary-btn';add.textContent='Add to My Routines';add.onclick=()=>{try{importSharedWorkoutPackage(program.workout);add.disabled=true;add.textContent='Added'}catch(e){add.textContent=e.message}};card.append(name,meta,add);d.append(card)}
 document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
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
    if(!own&&p.creatorId){const profile=document.createElement('button');profile.type='button';profile.className='secondary-btn';profile.textContent='View creator';profile.onclick=()=>openPublicCreator(p.creatorId).catch(e=>alert(e.message));card.append(profile);}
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
