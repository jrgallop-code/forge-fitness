import { shareWorkoutPlan } from './workout-sharing.js?v=ios-share-workout-2';
import { getExerciseById } from './exercise-library.js?v=exercise-library-catalogue-2';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FOCUS = ['Hypertrophy','Strength','Strength + muscle','General fitness','Conditioning'];
const LEVEL = ['Not specified','Beginner','Intermediate','Advanced'];
const EQUIPMENT = ['Not specified','Full gym','Home gym','Dumbbells only','Bodyweight','Mixed equipment'];
const COVERS = ['Classic','Strength','Minimal','Endurance'];
export function programMetadata(plan, fields) {
    return {...plan,name:String(fields.name||'').trim().slice(0,120),description:String(fields.description||'').trim().slice(0,2000),programDetails:{focus:FOCUS.includes(fields.focus)?fields.focus:FOCUS[0],difficulty:LEVEL.includes(fields.difficulty)?fields.difficulty:LEVEL[0],equipment:EQUIPMENT.includes(fields.equipment)?fields.equipment:EQUIPMENT[0],cover:COVERS.includes(fields.cover)?fields.cover:COVERS[0]}};
}
export function programCoverMarkup(plan) {
    const cover=plan?.programDetails?.cover;
    if(!COVERS.includes(cover)) return '';
    return '<div class="lu-program-cover cover-'+cover.toLowerCase()+'" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M13 24h22M8 16v16M13 12v24M35 12v24M40 16v16M4 21v6M44 21v6"/></svg><small>LEVEL UP</small></div>';
}
function styles(){
 if(document.getElementById('lu-program-details-style'))return;
 const s=document.createElement('style');s.id='lu-program-details-style';s.textContent=`
 .lu-program-details{box-sizing:border-box;width:min(94vw,560px);max-height:90dvh;padding:0;border:1px solid var(--line);border-radius:20px;background:var(--surface);color:var(--text);overflow:auto;box-shadow:var(--shadow)}
 .lu-program-details::backdrop{background:rgba(0,0,0,.65)}
 .lu-program-details header,.lu-program-details footer{padding:16px;background:var(--surface);position:sticky;z-index:2;display:flex;gap:10px;align-items:center}
 .lu-program-details header{top:0;border-bottom:1px solid var(--line)}.lu-program-details footer{bottom:0;border-top:1px solid var(--line);padding-bottom:calc(16px + env(safe-area-inset-bottom))}
 .lu-program-details header h2{flex:1;font-size:19px;margin:0;color:var(--heading,var(--text))}.lu-program-details header button{min-width:40px}
 .lu-program-details main{padding:16px;display:grid;gap:15px}.lu-program-details label{display:grid;gap:6px;font-weight:600;font-size:14px}.lu-program-details input,.lu-program-details textarea,.lu-program-details select{width:100%;box-sizing:border-box;min-height:44px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--surface-raised,var(--surface));color:var(--text);font:inherit}.lu-program-details textarea{min-height:100px;resize:vertical}.lu-program-details p{margin:0;line-height:1.5;color:var(--text-secondary,var(--text))}.lu-program-details footer button{flex:1}.lu-program-details .lu-preview-day{padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface-raised,var(--surface))}.lu-preview-day ul{padding-left:20px;margin:8px 0 0}.lu-program-details [hidden]{display:none!important}
 .lu-program-cover{aspect-ratio:4/3;min-width:70px;max-width:150px;display:grid;place-content:center;justify-items:center;gap:5px;border-radius:12px;background:linear-gradient(145deg,#25262a,#55575d);color:white;overflow:hidden}.lu-program-cover svg{width:48px;height:48px}.lu-program-cover small{font-size:10px;letter-spacing:2px;font-weight:800}.lu-program-cover.cover-strength{background:linear-gradient(145deg,#4e1b22,#a44c39)}.lu-program-cover.cover-minimal{background:linear-gradient(145deg,#4b565b,#8d9da1)}.lu-program-cover.cover-endurance{background:linear-gradient(145deg,#17383e,#28776e)}.lu-cover-options{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.lu-cover-options button{border:2px solid transparent;background:transparent;color:var(--text);padding:2px;font-size:11px}.lu-cover-options button[aria-pressed=true]{border-color:var(--accent);border-radius:12px}.lu-cover-options .lu-program-cover{min-width:0;width:100%}.lu-cover-options svg{width:28px;height:28px}
 `;document.head.appendChild(s);
}
const options=(list,value)=>list.map(x=>'<option'+(x===value?' selected':'')+'>'+esc(x)+'</option>').join('');
export function openProgramDetails(plan,{onSave,defaultDescription=''}={}){
 if(document.querySelector('.lu-program-details'))return;
 styles();
 const d=document.createElement('dialog');d.className='lu-program-details';d.setAttribute('aria-labelledby','lu-program-details-title');
 const m=plan.programDetails||{};let cover=COVERS.includes(m.cover)?m.cover:COVERS[0],draft=null,saved=false;
 const days=plan.days||[];
 d.innerHTML='<header><h2 id="lu-program-details-title">Program details</h2><button type="button" class="secondary-btn" data-close aria-label="Close">×</button></header><main data-fields><p>Give your routine a name and tell people what it is designed for.</p><label>Program name<input data-name maxlength="120" required value="'+esc(plan.name)+'"></label><label>About this program<textarea data-description maxlength="2000" placeholder="Goals, structure and progression guidance">'+esc(plan.description||defaultDescription)+'</textarea></label><label>Training focus<select data-focus>'+options(FOCUS,m.focus)+'</select></label><label>Experience level<select data-level>'+options(LEVEL,m.difficulty)+'</select></label><label>Equipment<select data-equipment>'+options(EQUIPMENT,m.equipment)+'</select></label><strong>Cover artwork</strong><div class="lu-cover-options">'+COVERS.map(x=>'<button type="button" data-cover="'+x+'" aria-pressed="'+(x===cover)+'">'+programCoverMarkup({programDetails:{cover:x}})+esc(x)+'</button>').join('')+'</div><p>'+days.length+' training days · '+days.reduce((n,x)=>n+(x.exercises||[]).length,0)+' exercises</p></main><main data-preview hidden></main><footer><button type="button" class="secondary-btn" data-back>Cancel</button><button type="button" class="primary-btn" data-next>Preview program</button></footer>';
 document.body.appendChild(d);
 const q=s=>d.querySelector(s),next=q('[data-next]'),back=q('[data-back]');
 d.addEventListener('close',()=>d.remove(),{once:true});q('[data-close]').onclick=()=>d.close();
 d.querySelectorAll('[data-cover]').forEach(b=>b.onclick=()=>{cover=b.dataset.cover;d.querySelectorAll('[data-cover]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});
 back.onclick=()=>{if(saved||!draft){d.close();return;}draft=null;q('[data-fields]').hidden=false;q('[data-preview]').hidden=true;next.textContent='Preview program';back.textContent='Cancel';q('h2').textContent='Program details';};
 next.onclick=async()=>{
  if(saved)return;
  if(!draft){
   const name=q('[data-name]');if(!name.value.trim()){name.setCustomValidity('Enter a program name');name.reportValidity();name.setCustomValidity('');return;}
   draft=programMetadata(plan,{name:name.value,description:q('[data-description]').value,focus:q('[data-focus]').value,difficulty:q('[data-level]').value,equipment:q('[data-equipment]').value,cover});
   q('[data-fields]').hidden=true;q('[data-preview]').hidden=false;q('h2').textContent='Preview & save';back.textContent='Edit details';next.textContent='Save program';
   q('[data-preview]').innerHTML=programCoverMarkup(draft)+'<h2>'+esc(draft.name)+'</h2><p>'+esc(draft.description||'No description added.')+'</p><p>'+esc([draft.programDetails.focus,draft.programDetails.difficulty,draft.programDetails.equipment].join(' · '))+'</p>'+days.map((day,i)=>'<section class="lu-preview-day"><strong>Day '+(i+1)+' · '+esc(day.name)+'</strong><ul>'+(day.exercises||[]).map(e=>'<li>'+esc(getExerciseById(e.id)?.name||e.name||e.id)+' · '+esc(e.sets||'')+' × '+esc(e.reps||'')+'</li>').join('')+'</ul></section>').join('')+'<label><select data-visibility aria-label="Sharing option"><option value="private">Keep private</option><option value="link">Save and share a link</option></select></label><p>Only share routines you have permission to distribute. Anyone with the link can import a copy.</p><p data-status role="status"></p>';
   d.scrollTop=0;return;
  }
  next.disabled=true;back.disabled=true;
  const share=q('[data-visibility]').value==='link';
  try{
   await onSave(draft);saved=true;
   if(share){
    try{const result=await shareWorkoutPlan(draft);if(result.method==='unsupported'||result.method==='cancelled'){q('[data-status]').textContent='Saved. Copy the link below.';const field=document.createElement('textarea');field.readOnly=true;field.value=result.link;q('[data-preview]').appendChild(field);next.textContent='Saved';back.textContent='Close';back.disabled=false;return;}}
    catch(e){q('[data-status]').textContent='Saved privately. Sharing failed; try Share Workout from My Plans.';back.textContent='Close';back.disabled=false;next.textContent='Saved';return;}
   }
   d.close();
  }catch(e){q('[data-status]').textContent='Could not save the program. Please try again.';next.disabled=false;back.disabled=false;}
 };
 d.showModal();
}
