import { shareWorkoutPlan } from './workout-sharing.js?v=ios-share-workout-2';
import { CUSTOM_PROGRAM_COVERS, validProgramCover, getPlanArtwork } from './workout-art-manifest.js?v=illustrated-covers-1';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FOCUS = ['Hypertrophy','Strength','Strength + muscle','General fitness','Conditioning'];
const LEVEL = ['Not specified','Beginner','Intermediate','Advanced'];
const EQUIPMENT = ['Not specified','Full gym','Home gym','Dumbbells only','Bodyweight','Mixed equipment'];
export function inferredProgramDetails(plan){
 const coach=plan.smartBuild||{},m=plan.programDetails||{};
 const goal=String(coach.goal||plan.trainingType||'').toLowerCase();
 const focus=goal==='hybrid'||goal.includes('strength + muscle')?'Strength + muscle':goal==='strength'?'Strength':goal==='maintain'?'General fitness':goal.includes('cardio')||goal.includes('conditioning')?'Conditioning':'Hypertrophy';
 const level=String(coach.experience||plan.level||'');const difficulty=LEVEL.find(x=>x.toLowerCase()===level.toLowerCase())||LEVEL[0];
 const eq=Array.isArray(coach.equipment)?coach.equipment.map(x=>String(x).toLowerCase()):[];
 const equipment=eq.includes('full gym')?'Full gym':eq.length===1&&eq[0]==='dumbbells'?'Dumbbells only':eq.length===1&&eq[0]==='bodyweight'?'Bodyweight':eq.length?'Mixed equipment':'Not specified';
 return {focus,difficulty,equipment,...m};
}
export function programMetadata(plan, fields) {
    return {...plan,name:String(fields.name||'').trim().slice(0,120),description:String(fields.description||'').trim().slice(0,2000),programDetails:{focus:FOCUS.includes(fields.focus)?fields.focus:FOCUS[0],difficulty:LEVEL.includes(fields.difficulty)?fields.difficulty:LEVEL[0],equipment:EQUIPMENT.includes(fields.equipment)?fields.equipment:EQUIPMENT[0],coverImage:validProgramCover(fields.coverImage)?fields.coverImage:CUSTOM_PROGRAM_COVERS[0]}};
}
export function programCoverMarkup(){return '';}
function styles(){
 if(document.getElementById('lu-program-details-style'))return;
 const s=document.createElement('style');s.id='lu-program-details-style';s.textContent=`
 .lu-program-details[open]{position:fixed!important;inset:0!important;margin:0!important;width:100%!important;max-width:none!important;height:100dvh!important;max-height:none!important;border:0!important;border-radius:0!important;padding:0!important;box-sizing:border-box;background:var(--surface);color:var(--text);display:flex!important;flex-direction:column;overflow:hidden!important;z-index:50000}
 .lu-program-details::backdrop{background:var(--surface)}
 .lu-program-details>.lu-details-header{flex:none;display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top) + 18px) 18px 12px;background:var(--surface);border-bottom:1px solid var(--line)}
 .lu-details-header h2{flex:1;margin:0;font-size:20px;color:var(--heading,var(--text))}.lu-details-header button{width:44px;height:44px;padding:0;display:grid;place-items:center;border:0;background:transparent;color:var(--text);font-size:26px}
 .lu-program-details>.lu-details-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:16px 18px;box-sizing:border-box}
 .lu-program-details [hidden]{display:none!important}
 .lu-details-fields{display:grid;gap:16px;max-width:640px;margin:auto}
 .lu-details-fields label{display:grid;gap:6px;font-size:14px;font-weight:650}
 .lu-details-fields input,.lu-details-fields textarea,.lu-details-fields select,.lu-share-controls select{width:100%;min-height:44px;box-sizing:border-box;border:1px solid var(--line);border-radius:12px;background:var(--surface-raised,var(--surface));color:var(--text);padding:10px 12px;font:inherit;font-size:16px}
 .lu-details-fields textarea{min-height:92px;resize:vertical}
 .lu-details-fields p,.lu-share-controls p{margin:0;color:var(--muted,var(--text));font-size:13px;line-height:1.45}
 .lu-program-details>.lu-details-footer{flex:none;display:flex;gap:10px;padding:12px 18px calc(12px + env(safe-area-inset-bottom));background:var(--surface);border-top:1px solid var(--line)}
 .lu-details-footer button{flex:1;min-height:46px;font-size:15px!important;white-space:nowrap;padding:10px!important}
 .lu-cover-current{display:flex;align-items:center;gap:14px}.lu-cover-current img{width:100px;aspect-ratio:4/3;object-fit:cover;border-radius:12px}.lu-cover-current button{flex:1}
 .lu-cover-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.lu-cover-options button{padding:2px;border:2px solid transparent;border-radius:12px;background:transparent;min-width:0}.lu-cover-options button[aria-pressed=true]{border-color:var(--accent)}.lu-cover-options img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px}
 .lu-program-details .workout-plan-detail-screen{margin:0;padding-bottom:12px;min-width:0}.lu-share-controls{display:grid;gap:10px;margin-top:16px;padding:14px;border:1px solid var(--line);border-radius:14px}
 `;document.head.appendChild(s);
}
async function imageThumbnail(file){
 if(!file||!file.type.startsWith('image/'))throw Error('Choose an image');
 const url=URL.createObjectURL(file);
 try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=360;canvas.height=270;const ctx=canvas.getContext('2d');const scale=Math.max(360/image.width,270/image.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,360,270);ctx.drawImage(image,(360-image.width*scale)/2,(270-image.height*scale)/2,image.width*scale,image.height*scale);for(const quality of [.8,.65,.5,.35,.2]){const data=canvas.toDataURL('image/jpeg',quality);if(validProgramCover(data))return data;}throw Error('Image is too large');}finally{URL.revokeObjectURL(url);}
}
const options=(list,value)=>list.map(x=>'<option'+(x===value?' selected':'')+'>'+esc(x)+'</option>').join('');
export function openProgramDetails(plan,{onSave,defaultDescription=''}={}){
 if(document.querySelector('.lu-program-details'))return;
 styles();
 const d=document.createElement('dialog');d.className='lu-program-details';d.setAttribute('aria-labelledby','lu-program-details-title');
 const m=inferredProgramDetails(plan);let cover=validProgramCover(m.coverImage)?m.coverImage:getPlanArtwork(plan).src,draft=null,saved=false;
 if(!validProgramCover(cover))cover=CUSTOM_PROGRAM_COVERS[0];
 const days=plan.days||[];
 d.innerHTML='<div class="lu-details-header"><button type="button" data-close aria-label="Back">‹</button><h2 id="lu-program-details-title">Program details</h2><small data-step>2 / 3</small></div><div class="lu-details-scroll"><div class="lu-details-fields" data-fields><label>Program name<input data-name maxlength="120" required value="'+esc(plan.name)+'"></label><label>About this program<textarea data-description maxlength="2000" placeholder="Describe your program">'+esc(plan.description||defaultDescription)+'</textarea></label><strong>Program thumbnail</strong><div class="lu-cover-current"><img data-current-cover src="'+esc(cover)+'" alt="Selected thumbnail"><button type="button" class="secondary-btn" data-photo>Choose your photo</button><input type="file" accept="image/*" data-file hidden></div><p data-photo-status role="status"></p><p>Or select existing Level Up artwork</p><div class="lu-cover-options">'+CUSTOM_PROGRAM_COVERS.map((x,i)=>'<button type="button" data-cover="'+x+'" aria-label="Artwork '+(i+1)+'" aria-pressed="'+(x===cover)+'"><img src="'+x+'" alt="" loading="lazy"></button>').join('')+'</div><label>Training focus<select data-focus>'+options(FOCUS,m.focus)+'</select></label><label>Experience level<select data-level>'+options(LEVEL,m.difficulty)+'</select></label><label>Equipment<select data-equipment>'+options(EQUIPMENT,m.equipment)+'</select></label><p>'+days.length+' training days · '+days.reduce((n,x)=>n+(x.exercises||[]).length,0)+' exercises</p></div><div data-preview hidden></div></div><div class="lu-details-footer"><button type="button" class="secondary-btn" data-back>Back</button><button type="button" class="primary-btn" data-next>View program</button></div>';
 document.body.appendChild(d);
 const q=s=>d.querySelector(s),next=q('[data-next]'),back=q('[data-back]');
 d.addEventListener('close',()=>d.remove(),{once:true});q('[data-close]').onclick=()=>d.close();
 const choose=value=>{cover=value;q('[data-current-cover]').src=value;d.querySelectorAll('[data-cover]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.cover===value)));};
 d.querySelectorAll('[data-cover]').forEach(b=>b.onclick=()=>choose(b.dataset.cover));
 q('[data-photo]').onclick=()=>q('[data-file]').click();q('[data-file]').onchange=async()=>{next.disabled=true;try{choose(await imageThumbnail(q('[data-file]').files[0]));q('[data-photo-status]').textContent='Photo selected';}catch(e){q('[data-photo-status]').textContent='Could not load photo. Choose another image.';}finally{next.disabled=false;}};
 back.onclick=()=>{if(saved||!draft){d.close();return;}draft=null;q('[data-fields]').hidden=false;q('[data-preview]').hidden=true;next.textContent='View program';back.textContent='Back';q('h2').textContent='Program details';q('[data-step]').textContent='2 / 3';q('.lu-details-scroll').scrollTop=0;};
 next.onclick=async()=>{
  if(saved)return;
  if(!draft){
   const name=q('[data-name]');if(!name.value.trim()){name.setCustomValidity('Enter a program name');name.reportValidity();name.setCustomValidity('');return;}
   draft=programMetadata(plan,{name:name.value,description:q('[data-description]').value,focus:q('[data-focus]').value,difficulty:q('[data-level]').value,equipment:q('[data-equipment]').value,coverImage:cover});
   q('[data-fields]').hidden=true;q('[data-preview]').hidden=false;q('h2').textContent='Program preview';q('[data-step]').textContent='3 / 3';back.textContent='Edit details';next.textContent='Save program';
   const {renderDraftProgramPreview}=await import('./workout-plan-details.js?v=carousel-performance-1');
   q('[data-preview]').replaceChildren();renderDraftProgramPreview(q('[data-preview]'),draft);
   q('[data-preview]').insertAdjacentHTML('beforeend','<section class="lu-share-controls"><strong>Save & share</strong><label><select data-visibility aria-label="Sharing option"><option value="private">Keep private</option><option value="link">Save and share a link</option><option value="community">Submit to Community for review</option></select></label><div data-community-fields hidden><p data-creator-summary>Your saved creator profile will be used automatically.</p><button type="button" class="secondary-btn" data-edit-creator>Create / edit creator profile</button><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" data-community-consent style="width:20px;min-height:20px">I have permission to distribute this routine.</label><p>Level Up reviews submissions before they become public.</p></div><p>Only share routines you have permission to distribute. Anyone with the link can import a copy.</p><p data-status role="status"></p></section>');
   const visibility=q('[data-visibility]');
   const refreshCreator=async()=>{try{const mod=await import('./community-programs.js');const profile=await mod.getCreatorProfile();if(d.isConnected&&q('[data-creator-summary]'))q('[data-creator-summary]').textContent=profile?'Publishing as @'+profile.username:'Create your profile once before your first submission.';}catch(e){if(q('[data-creator-summary]'))q('[data-creator-summary]').textContent=e.message;}};
   q('[data-edit-creator]').onclick=async()=>{try{const mod=await import('./community-programs.js');await mod.editCreatorProfile(await mod.getCreatorProfile());refreshCreator();}catch(e){if(e.message!=='Profile setup cancelled.')q('[data-status]').textContent=e.message;}};
   visibility.onchange=()=>{const community=visibility.value==='community';q('[data-community-fields]').hidden=!community;next.textContent=community?'Submit for review':'Save program';if(community)refreshCreator();};
   q('.lu-details-scroll').scrollTop=0;return;
  }
  next.disabled=true;back.disabled=true;
  const share=q('[data-visibility]').value==='link';
  const community=q('[data-visibility]').value==='community';
  if(community){if(!q('[data-community-consent]').checked){q('[data-status]').textContent='Confirm distribution permission.';next.disabled=false;back.disabled=false;return;}try{const mod=await import('./community-programs.js');await mod.ensureCreatorProfile();}catch(e){q('[data-status]').textContent=e.message;next.disabled=false;back.disabled=false;return;}}
  try{
   await onSave(draft);saved=true;
   if(community){try{const {submitCommunityProgram}=await import('./community-programs.js');await submitCommunityProgram(draft);q('[data-status]').textContent='Saved and submitted for moderation. Track it in Community Programs → My publications.';}catch(e){q('[data-status]').textContent='Saved privately. Community submission failed: '+e.message;}back.textContent='Close';back.disabled=false;next.textContent='Saved';return;}
   if(share){
    try{const result=await shareWorkoutPlan(draft);if(result.method==='unsupported'||result.method==='cancelled'){q('[data-status]').textContent='Saved. Copy the link below.';const field=document.createElement('textarea');field.readOnly=true;field.value=result.link;q('[data-preview]').appendChild(field);next.textContent='Saved';back.textContent='Close';back.disabled=false;return;}}
    catch(e){q('[data-status]').textContent='Saved privately. Sharing failed; try Share Workout from My Plans.';back.textContent='Close';back.disabled=false;next.textContent='Saved';return;}
   }
   d.close();
  }catch(e){q('[data-status]').textContent='Could not save the program. Please try again.';next.disabled=false;back.disabled=false;}
 };
 d.showModal();
}
