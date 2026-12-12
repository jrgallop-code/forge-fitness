import {editPhoto} from './photo-editor.js?v=community-photo-editor-1';
import {getPlanArtwork} from "./workout-art-manifest.js?v=cover-preservation-2";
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
function creatorEditorStyles(){
 if(document.getElementById('lu-creator-editor-style'))return;
 const s=document.createElement('style');s.id='lu-creator-editor-style';s.textContent=".lu-creator-editor[open]{position:fixed!important;inset:0!important;margin:0!important;width:100%!important;max-width:none!important;height:100dvh!important;max-height:none!important;border:0!important;border-radius:0!important;padding:0!important;box-sizing:border-box;background:var(--surface)!important;color:var(--text)!important;display:flex!important;flex-direction:column;overflow:hidden!important}\n.lu-creator-editor::backdrop{background:var(--surface)}.lu-creator-editor *{box-sizing:border-box}.lu-creator-editor [hidden]{display:none!important}\n.lu-creator-top{display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top) + 14px) 18px 14px;border-bottom:1px solid var(--line);flex:none}.lu-creator-top h2{font-size:20px;margin:0;color:var(--heading);flex:1}.lu-creator-top button{border:0!important;background:transparent!important;color:var(--text)!important;width:40px;height:44px;padding:0;display:grid;place-items:center}\n.lu-creator-editor form{display:flex;flex-direction:column;min-height:0;flex:1;margin:0}.lu-creator-scroll{flex:1;min-height:0;overflow:auto;padding:22px 20px;overscroll-behavior:contain}.lu-creator-content{max-width:540px;margin:auto}.lu-creator-intro h1{font-size:28px;letter-spacing:-.04em;line-height:1.15;margin:0 0 8px;color:var(--heading)}.lu-creator-intro p{font-size:14px;line-height:1.5;margin:0;color:var(--muted)}\n.lu-creator-avatar-area{display:grid;justify-items:center;gap:8px;margin:26px 0 30px}.lu-creator-avatar{position:relative;width:96px;height:96px;border-radius:50%;display:grid;place-items:center;background:var(--surface-raised);border:1px solid var(--line);color:var(--muted)}.lu-creator-avatar img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}.lu-creator-avatar .lu-creator-camera{position:absolute;right:-3px;bottom:0;width:30px;height:30px;border-radius:50%;background:var(--accent);color:var(--accent-contrast);display:grid;place-items:center;border:2px solid var(--surface)}.lu-creator-avatar-area button{background:transparent!important;border:0!important;color:var(--accent-text)!important;min-height:36px;font-size:14px;font-weight:700}.lu-creator-avatar-area .lu-creator-remove{color:var(--muted)!important;font-size:12px}\n.lu-creator-section{margin:0 0 24px}.lu-creator-section h3{font-size:17px;margin:0 0 5px;color:var(--heading)}.lu-creator-section>p{font-size:12px;color:var(--muted);margin:0 0 15px;line-height:1.4}.lu-creator-field{display:grid;gap:7px;margin:0 0 15px;font-size:13px;font-weight:650;color:var(--heading)}.lu-creator-input{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:12px;background:var(--input-bg);padding:0 12px;min-height:50px;color:var(--muted)}.lu-creator-input:focus-within{border-color:var(--accent)}.lu-creator-input input,.lu-creator-input textarea{width:100%;min-width:0;border:0!important;background:transparent!important;color:var(--text)!important;font:inherit;font-size:16px;font-weight:400;padding:12px 0;outline:0!important;box-shadow:none!important}.lu-creator-input textarea{min-height:100px;resize:vertical}.lu-creator-input svg{width:20px;height:20px;flex:none}.lu-creator-hint{font-size:12px;font-weight:400;color:var(--muted)}.lu-creator-footer{flex:none;padding:12px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--surface)}.lu-creator-footer button{width:100%;min-height:50px;border-radius:12px;font-size:16px;font-weight:750}.lu-creator-footer p{font-size:13px;margin:0 0 8px;color:var(--danger-text);line-height:1.4}.lu-creator-footer p:empty{display:none}.lu-creator-privacy{display:flex;align-items:flex-start;gap:10px;font-size:12px;color:var(--muted);line-height:1.5;padding:12px;background:var(--surface-raised);border-radius:12px}.lu-creator-privacy svg{flex:none}";document.head.append(s);
}
const creatorIcon=(paths,size=22)=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width',size);svg.setAttribute('height',size);svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');for(const value of paths){const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',value);svg.append(path)}return svg;};
export function editCreatorProfile(profile=null){
 return new Promise((resolve,reject)=>{
 creatorEditorStyles();const d=document.createElement('dialog');d.className='lu-creator-editor';d.setAttribute('aria-labelledby','lu-creator-title');
 const top=document.createElement('header');top.className='lu-creator-top';const cancel=document.createElement('button');cancel.type='button';cancel.setAttribute('aria-label','Back');cancel.append(creatorIcon(['m15 18-6-6 6-6']));cancel.onclick=()=>d.close();
 const header=document.createElement('h2');header.id='lu-creator-title';header.textContent=profile?'Edit profile':'Create profile';top.append(cancel,header);
 const form=document.createElement('form'),scroll=document.createElement('div'),content=document.createElement('div');scroll.className='lu-creator-scroll';content.className='lu-creator-content';scroll.append(content);
 const intro=document.createElement('div');intro.className='lu-creator-intro';const h=document.createElement('h1');h.textContent=profile?'Your creator profile':'Make it yours';const sub=document.createElement('p');sub.textContent='Introduce yourself to the Level Up community. Set this up once and publish under the same profile every time.';intro.append(h,sub);content.append(intro);
 let photo=profile?.photo||'';const avatarArea=document.createElement('div');avatarArea.className='lu-creator-avatar-area';const circle=document.createElement('div');circle.className='lu-creator-avatar';circle.append(creatorIcon(['M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2','M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],40));
 const avatar=document.createElement('img');avatar.alt='Profile photo';avatar.hidden=!photo;if(photo)avatar.src=photo;circle.append(avatar);const camera=document.createElement('span');camera.className='lu-creator-camera';camera.append(creatorIcon(['M3 7h4l2-3h6l2 3h4v13H3z','M15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0'],16));circle.append(camera);
 const file=document.createElement('input');file.type='file';file.accept='image/*';file.hidden=true;const photoButton=document.createElement('button');photoButton.type='button';photoButton.textContent=photo?'Change profile photo':'Add profile photo';photoButton.onclick=()=>file.click();const remove=document.createElement('button');remove.type='button';remove.className='lu-creator-remove';remove.textContent='Remove photo';remove.onclick=()=>{photo='';avatar.hidden=true;file.value='';photoButton.textContent='Add profile photo'};avatarArea.append(circle,photoButton,file,remove);content.append(avatarArea);
 const inputs={};function section(title,description){const s=document.createElement('section');s.className='lu-creator-section';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=description;s.append(h,p);content.append(s);return s}
 const identity=section('About you','This information appears on your public creator page.');const socials=section('Social links','Optional links to help athletes discover your work.');
 const defs=[['displayName','Display name',40,'Your public name',identity],['username','Username',30,'your_username',identity],['bio','Bio',500,'Tell athletes about your training style…',identity],['instagram','Instagram',500,'https://instagram.com/yourname',socials],['youtube','YouTube',500,'https://youtube.com/@yourname',socials],['website','Website',500,'https://yourwebsite.com',socials]];
 for(const [key,label,max,placeholder,parent] of defs){const l=document.createElement('label');l.className='lu-creator-field';const title=document.createElement('span');title.textContent=label+(key==='bio'||parent===socials?' · optional':'');const shell=document.createElement('div');shell.className='lu-creator-input';const input=document.createElement(key==='bio'?'textarea':'input');input.value=profile?.[key]||'';input.placeholder=placeholder;input.maxLength=max;input.required=key==='displayName'||key==='username';if(key==='username'){input.pattern='[A-Za-z0-9_]{3,30}';input.autocapitalize='none';input.spellcheck=false;const at=document.createElement('span');at.textContent='@';shell.append(at)}if(parent===socials){input.type='url';input.autocapitalize='none';shell.append(creatorIcon(['M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2','M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2']))}shell.append(input);l.append(title,shell);if(key==='username'){const hint=document.createElement('span');hint.className='lu-creator-hint';hint.textContent='3–30 letters, numbers or underscores.';l.append(hint)}parent.append(l);inputs[key]=input}
 const privacy=document.createElement('div');privacy.className='lu-creator-privacy';privacy.append(creatorIcon(['M6 11V7a6 6 0 0 1 12 0v4','M4 11h16v10H4z'],18),document.createTextNode('Your email, personal workout logs and health information stay private. Only your creator details and approved programs are public.'));content.append(privacy);
 const footer=document.createElement('footer');footer.className='lu-creator-footer';const status=document.createElement('p');status.setAttribute('role','status');const save=document.createElement('button');save.type='submit';save.className='primary-btn';save.textContent=profile?'Save changes':'Create profile';footer.append(status,save);form.append(scroll,footer);d.append(top,form);document.body.append(d);let completed=false;
 file.onchange=async()=>{save.disabled=true;try{const f=file.files[0];if(!f)return;const edited=await editPhoto(f,{profile:true});if(!edited)return;photo=edited;avatar.src=photo;avatar.hidden=false;photoButton.textContent='Change profile photo';status.textContent=''}catch(e){status.textContent='Unable to load photograph.'}finally{file.value='';save.disabled=false}};

 d.addEventListener('close',()=>{d.remove();if(!completed)reject(Error('Profile setup cancelled.'))},{once:true});
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const v=await api('/profile','PUT',{...Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.value.trim()])),photo});completed=true;resolve(v.profile);d.close()}catch(err){status.textContent=err.message;save.disabled=false}};

 d.showModal();
 });
}
export async function ensureCreatorProfile(){const profile=await getCreatorProfile();return profile||editCreatorProfile();}
export async function submitCommunityProgram(plan,creatorName){
 if(!token())throw Error('Sign in to publish a program.');
 await ensureCreatorProfile();const snapshot={...plan,programDetails:{...plan.programDetails,coverImage:getPlanArtwork(plan).src}};return api('','POST',{workout:createSharedWorkoutPackage(snapshot),permissionConfirmed:true});
}
export function openCommunityPrograms(initialOwn=false, workoutsOnly=false){
 if(document.querySelector('[data-community-dialog]'))return;
 const d=document.createElement('dialog');d.dataset.communityDialog='';d.classList.add('workout-live-page');
 d.style.cssText='position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100dvh;max-height:none;box-sizing:border-box;background:var(--surface);color:var(--text);border:0;padding:calc(max(env(safe-area-inset-top), 48px) + 12px) 18px calc(env(safe-area-inset-bottom) + 18px);overflow:auto';
 const h=document.createElement('h2');h.textContent=initialOwn?'My Publications':workoutsOnly?'Community Workouts':'Community Programs';
 const close=document.createElement('button');close.textContent='‹ Back';close.className='secondary-btn';close.onclick=()=>d.close();
 const intro=document.createElement('p');intro.textContent='Share your training routines. Every submission is reviewed by Level Up before it appears publicly.';
 const publish=document.createElement('button');publish.className='primary-btn';publish.textContent='Publish an existing routine';publish.style.cssText='width:100%;margin:12px 0;min-height:46px';
 const body=document.createElement('div');
 const profileButton=document.createElement('button');profileButton.type='button';profileButton.className='secondary-btn';publicationProfileHeader(profileButton,null);profileButton.onclick=()=>openMyCreatorProfile().catch(e=>{if(e.message!=='Profile setup cancelled.')alert(e.message)});if(initialOwn&&token())getCreatorProfile().then(p=>{if(p&&d.isConnected)publicationProfileHeader(profileButton,p)}).catch(()=>{});d.append(close,h,intro,profileButton,publish,body);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
 const load=mountCommunityPrograms(body,()=>'',false,workoutsOnly);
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
 body.replaceChildren();const form=document.createElement('form');form.style.cssText='display:grid;gap:14px;padding:16px 0';
 const title=document.createElement('h3');title.textContent='Review your publication';form.append(title);
 const name=document.createElement('h2');name.textContent=plan.name;name.style.margin='0';form.append(name);
 let desc=null;
 if(String(plan.description||'').trim()){const p=document.createElement('p');p.textContent=plan.description;p.style.cssText='white-space:pre-wrap;margin:0';form.append(p);}
 else{const label=document.createElement('label');label.textContent='Add a description';label.style.cssText='display:grid;gap:8px';desc=document.createElement('textarea');desc.maxLength=2000;desc.placeholder='Describe the program and who it is for';desc.style.cssText='width:100%;min-height:88px;box-sizing:border-box;padding:12px;border:1px solid var(--line);background:var(--surface-raised);color:var(--text);border-radius:12px;font-size:16px';label.append(desc);form.append(label);}
 const creator=document.createElement('p');creator.textContent='Your saved creator profile will be used.';form.append(creator);getCreatorProfile().then(p=>{if(p&&creator.isConnected)creator.textContent='Publishing as @'+p.username}).catch(()=>{});
 const summary=document.createElement('p');summary.textContent=plan.days.length+' training days · '+plan.days.reduce((n,d)=>n+(d.exercises||[]).length,0)+' exercises. Personal training history and logged weights are not included.';form.append(summary);
 const consent=document.createElement('label');consent.style.cssText='display:flex;align-items:flex-start;gap:10px';const check=document.createElement('input');check.type='checkbox';check.required=true;consent.append(check,document.createTextNode('I have permission to distribute this routine and understand it will be public after approval.'));form.append(consent);
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.style.cssText='margin:0;font-size:14px;line-height:1.45;overflow-wrap:anywhere';
 const submit=document.createElement('button');submit.className='primary-btn';submit.type='submit';submit.textContent='Submit for review';const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary-btn';cancel.textContent='Cancel';cancel.onclick=onDone;form.append(status,submit,cancel);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;submit.textContent='Submitting…';status.textContent='Submitting your program for review…';try{await submitCommunityProgram({...plan,description:desc?desc.value.trim():plan.description});status.textContent='Submitted for review. Your original routine is unchanged.';submit.textContent='Submitted ✓';cancel.textContent='View my publications';onDone();}catch(err){status.textContent=err.message;submit.textContent='Try again';submit.disabled=false;status.scrollIntoView({block:'nearest'});}};
 body.append(form);
}

function publicationProfileHeader(button,p){
 button.replaceChildren();button.style.cssText='display:flex;align-items:center;gap:12px;text-align:left;width:100%;padding:12px;border-radius:16px;min-height:76px';
 const avatar=document.createElement('span');avatar.style.cssText='width:52px;height:52px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--surface-raised);flex:none';if(p?.photo){const img=document.createElement('img');img.src=p.photo;img.alt='';img.style.cssText='width:100%;height:100%;object-fit:cover';avatar.append(img);}else avatar.append(creatorIcon(['M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2','M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],24));
 const copy=document.createElement('span');copy.style.cssText='display:grid;gap:3px;flex:1';const name=document.createElement('strong');name.textContent=p?.displayName||'My creator profile';const handle=document.createElement('small');handle.textContent=p?'@'+p.username:'Set up your profile';handle.style.color='var(--muted)';copy.append(name,handle);button.append(avatar,copy,creatorIcon(['m9 18 6-6-6-6'],20));
}
const socialIcons={instagram:['M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z','M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0','M17.5 6.5h.01'],youtube:['M3 7c0-2 2-3 9-3s9 1 9 3v10c0 2-2 3-9 3s-9-1-9-3z','m10 8 6 4-6 4z'],website:['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0','M3 12h18','M12 3c5 5 5 13 0 18-5-5-5-13 0-18']};
async function openPublicCreator(id){const v=await api('/creator-'+encodeURIComponent(id));showCreatorPage(v.profile,v.programs||[]);}
export async function openMyCreatorProfile(){
 let p=await getCreatorProfile();if(!p)p=await editCreatorProfile();
 const v=await api('/mine');showCreatorPage(p,(v.programs||[]).filter(x=>x.status==='public'),true);
}
function showCreatorPage(profile,programs,own=false){
 creatorEditorStyles();const d=document.createElement('dialog');d.className='lu-creator-editor workout-live-page';d.dataset.creatorPage='';
 const top=document.createElement('header');top.className='lu-creator-top';top.style.paddingTop='calc(max(env(safe-area-inset-top),48px) + 10px)';
 const back=document.createElement('button');back.type='button';back.setAttribute('aria-label','Back');back.append(creatorIcon(['m15 18-6-6 6-6']));back.onclick=()=>d.close();const title=document.createElement('h2');title.textContent=own?'My Profile':'Creator Profile';top.append(back,title);
 const scroll=document.createElement('main');scroll.className='lu-creator-scroll';const content=document.createElement('div');content.className='lu-creator-content';scroll.append(content);d.append(top,scroll);
 function render(){
  content.replaceChildren();const hero=document.createElement('section');hero.style.cssText='display:grid;justify-items:center;text-align:center;gap:8px;padding:0 0 24px;border-bottom:1px solid var(--line)';
  const avatar=document.createElement('div');avatar.className='lu-creator-avatar';if(profile.photo){const img=document.createElement('img');img.src=profile.photo;img.alt='Creator photo';avatar.append(img);}else avatar.append(creatorIcon(['M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2','M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],40));
  const name=document.createElement('h1');name.textContent=profile.displayName;name.style.cssText='font-size:27px;letter-spacing:-.04em;margin:4px 0 0;color:var(--heading)';
  const handle=document.createElement('span');handle.textContent='@'+profile.username;handle.style.color='var(--muted)';const banner=document.createElement('div');banner.className='lu-creator-gym-banner';banner.style.cssText='width:100%;height:172px;border-radius:15px;background:#24272a url(assets/creator-gym-banner.svg) center/cover no-repeat';hero.append(banner,avatar,name,handle);avatar.style.cssText+=';margin-top:-54px;border:4px solid var(--surface);width:108px;height:108px;z-index:1';
  if(profile.bio){const bio=document.createElement('p');bio.textContent=profile.bio;bio.style.cssText='white-space:pre-wrap;line-height:1.5;font-size:14px;margin:6px 0';hero.append(bio);}
  const social=document.createElement('div');social.style.cssText='display:flex;gap:10px;justify-content:center;margin:8px 0';
  for(const [key,label] of [['instagram','Instagram'],['youtube','YouTube'],['website','Website']]){if(!profile[key])continue;try{const url=new URL(profile[key]);if(url.protocol!=='https:')continue;const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',label);link.title=label;link.style.cssText='width:46px;height:46px;display:grid;place-items:center;border:1px solid var(--line);border-radius:14px;color:var(--text);background:var(--surface-raised)';link.append(creatorIcon(socialIcons[key],23));social.append(link);}catch{}}
  if(social.children.length)hero.append(social);
  if(own){const edit=document.createElement('button');edit.type='button';edit.className='secondary-btn';edit.textContent='Edit profile';edit.style.cssText='min-height:44px;min-width:160px';edit.onclick=async()=>{try{profile=await editCreatorProfile(profile);render();}catch(e){if(e.message!=='Profile setup cancelled.')alert(e.message);}};hero.append(edit);}
  content.append(hero);
  const header=document.createElement('div');header.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;margin:24px 0 12px';const h=document.createElement('h3');h.textContent='Published programs';h.style.margin='0';const count=document.createElement('span');count.textContent=programs.length+(programs.length===1?' program':' programs');count.style.color='var(--muted)';header.append(h,count);content.append(header);
  if(!programs.length){const p=document.createElement('p');p.textContent='No published programs yet.';p.style.color='var(--muted)';content.append(p);}
  if(programs.length){const cards=document.createElement('div');content.append(cards);communityCards(cards,programs).catch(e=>{cards.textContent=e.message;});}
  if(own){const hint=document.createElement('p');hint.textContent='Only approved programs appear here. Pending submissions stay private in My Publications.';hint.style.cssText='color:var(--muted);font-size:12px;line-height:1.5';content.append(hint);}
 }
 render();document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
}
function communityPlan(program){return {...program.workout.plan,id:program.id,communityProgram:true,sourceLabel:'By '+program.creatorName,subtitle:'By '+program.creatorName};}
async function communityCards(host,programs){
 const [{renderPlanRow},{hydrateRatings}]=await Promise.all([import('./workout-landing-live.js'),import('./program-reviews.js')]);
 if(!host.isConnected)return;
 host.classList.add('workout-live-plan-list','lu-community-program-cards');host.innerHTML=programs.map((p,i)=>renderPlanRow(communityPlan(p),i)).join('');
 const byId=new Map(programs.map(p=>[p.id,p]));host.onclick=e=>{const b=e.target.closest('[data-community-program]');if(b&&byId.has(b.dataset.communityProgram))openCommunityDetail(byId.get(b.dataset.communityProgram)).catch(err=>alert(err.message));};hydrateRatings(host);
}
async function openCommunityDetail(program){
 const {renderCommunityProgramPreview}=await import('./workout-plan-details.js?v=carousel-performance-1');
 creatorEditorStyles();const d=document.createElement('dialog');d.className='lu-creator-editor workout-page';d.dataset.communityDetail='';
 const top=document.createElement('header');top.className='lu-creator-top';top.style.paddingTop='calc(max(env(safe-area-inset-top),48px) + 10px)';const back=document.createElement('button');back.type='button';back.setAttribute('aria-label','Back');back.append(creatorIcon(['m15 18-6-6 6-6']));back.onclick=()=>d.close();const title=document.createElement('h2');title.textContent='Community program';top.append(back,title);
 const scroll=document.createElement('main');scroll.className='lu-creator-scroll';scroll.style.padding='12px 14px';const footer=document.createElement('footer');footer.className='lu-creator-footer';
 const add=document.createElement('button');add.type='button';add.className='primary-btn';add.textContent='Add to My Routines';add.onclick=()=>{try{const saved=importSharedWorkoutPackage(program.workout);add.disabled=true;add.textContent='Added to My Routines ✓';}catch(e){add.textContent=e.message;}};
 footer.append(add);d.append(top,scroll,footer);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 const screen=renderCommunityProgramPreview(scroll,communityPlan(program));
 if(program.creatorId){const byline=screen?.querySelector('.plan-illustrated-header p');if(byline){const creator=document.createElement('a');creator.href='#creator-'+encodeURIComponent(program.creatorId);creator.textContent=program.creatorName||'Creator';creator.style.cssText='color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer';creator.setAttribute('aria-label','View creator profile: '+creator.textContent);creator.onclick=e=>{e.preventDefault();openPublicCreator(program.creatorId).catch(err=>alert(err.message));};byline.replaceChildren(document.createTextNode('By '),creator);}}
 const menu=document.createElement('details');menu.style.cssText='position:relative;margin-left:auto;flex:none';
 const trigger=document.createElement('summary');trigger.setAttribute('aria-label','Program options');trigger.style.cssText='display:grid;place-items:center;width:44px;height:44px;list-style:none;cursor:pointer;color:var(--text);font-size:22px';trigger.textContent='⋯';
 const report=document.createElement('button');report.type='button';report.textContent='Report program';report.className='secondary-btn';report.style.cssText='position:absolute;top:100%;right:0;z-index:20;white-space:nowrap;min-width:140px;background:var(--surface-raised,var(--card));box-shadow:0 4px 12px #0003';report.onclick=async()=>{menu.open=false;if(!confirm('Report this program for moderation?'))return;try{await api('/'+encodeURIComponent(program.id)+'/report','POST');report.textContent='Reported';report.disabled=true;alert('Program reported.');}catch(e){alert(e.message);}};menu.append(trigger,report);top.append(menu);

}

export function mountCommunityPrograms(body,getQuery=()=>"",initialOwn=false,workoutsOnly=false){
 let generation=0;
 async function load(own=false,offset=0){
  const current=++generation;body.textContent='Loading…';
  try{
   const v=await api(own?'/mine':'?offset='+offset);if(current!==generation||!body.isConnected)return;body.replaceChildren();
   if(!v.programs.length)body.textContent=own?'No submissions yet.':'No approved community programs yet.';
   const query=String(getQuery()).trim().toLowerCase();
   const visible=v.programs.filter(p=>(!workoutsOnly||p.workout?.plan?.standaloneWorkout===true||p.workout?.plan?.days?.length===1)&&(own||!query||[p.workout.plan.name,p.creatorName,p.workout.plan.description].join(" ").toLowerCase().includes(query)));
   if(v.programs.length&&!visible.length)body.textContent="No matches on this page.";
   if(!own&&visible.length){const cards=document.createElement('div');body.append(cards);await communityCards(cards,visible);}
   if(own)for(const p of visible){const card=document.createElement('section');card.style.cssText='margin:12px 0;display:grid;gap:8px';const cards=document.createElement('div');card.append(cards);body.append(card);await communityCards(cards,[p]);if(p.status!=='public'){cards.onclick=null;cards.querySelectorAll('button').forEach(b=>b.disabled=true);}const controls=document.createElement('div');controls.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';const meta=document.createElement('small');meta.textContent=({public:'Published',pending:'Pending review',hidden:'Hidden / rejected',withdrawn:'Withdrawn'})[p.status]||p.status;const button=document.createElement('button');button.className='secondary-btn';button.textContent='Withdraw';button.disabled=p.status==='withdrawn';button.onclick=async()=>{if(!confirm('Withdraw this listing?'))return;try{await api('/'+encodeURIComponent(p.id),'DELETE');load(true);}catch(e){button.textContent=e.message;}};controls.append(meta,button);card.append(controls);}
   if(!own&&v.hasMore){const next=document.createElement('button');next.textContent='Next page';next.onclick=()=>load(false,offset+20);body.append(next);}
  }catch(e){if(current===generation)body.textContent=e.message;}
 }

 return load;
}
