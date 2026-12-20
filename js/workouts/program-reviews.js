const API="https://api.leveluphypertrophy.com/v1/program-reviews";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const token=()=>{try{return JSON.parse(localStorage.getItem("level_up_cloud_session")||"null")?.token||""}catch{return ""}};
const idFor=p=>String(p.sourceTemplateId||p.id||"");
let summaries=null, fetched=0, pending=null;
async function api(path="",method="GET",body){
 const headers={};const auth=token();if(auth)headers.Authorization="Bearer "+auth;if(body!==undefined)headers["Content-Type"]="application/json";
 const r=await fetch(API+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});const v=await r.json();if(!r.ok)throw Error(v.error||"Reviews unavailable. Try again.");return v;
}
const label={below:"Below expectations",met:"Met expectations",above:"Above expectations",early:"Too early to tell",none:"No changes",minor:"Minor changes",major:"Significant changes"};
function stars(n){return '<span class="lu-review-stars" aria-label="'+Number(n||0).toFixed(1)+' out of 5">'+[1,2,3,4,5].map(i=>'<span class="'+(i<=Math.round(n||0)?"filled":"")+'">★</span>').join("")+'</span>'}
function style(){if(document.getElementById("lu-program-review-style"))return;const el=document.createElement("style");el.id="lu-program-review-style";el.textContent=CSS;document.head.append(el)}
export function ratingSlot(plan){if(plan.isSavedPlan&&!plan.sourceTemplateId)return "";return '<span class="lu-rating-mini lu-rating-inline" data-lu-rating="'+esc(idFor(plan))+'" hidden></span>'}
const usageCache=new Map(),usagePending=new Map();
export function usageSlot(plan){
 if(plan.isSavedPlan&&!plan.sourceTemplateId)return "";
 const id=idFor(plan);if(!id)return "";
 return '<span class="lu-program-usage" data-lu-usage="'+esc(id)+'" data-lu-usage-name="'+esc(plan.name||"")+'" hidden></span>';
}
function paintUsage(root=document){
 root.querySelectorAll("[data-lu-usage]").forEach(el=>{
   const n=usageCache.get(el.dataset.luUsage)?.count||0;
   if(el.dataset.luPaintedCount===String(n))return;
   el.dataset.luPaintedCount=String(n);
   el.hidden=n<1;
   if(n>0){el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/></svg><span>'+n.toLocaleString()+'</span>';el.setAttribute("aria-label",n+" lifetime users who have trained this program");}
   else {el.textContent="";el.removeAttribute("aria-label");}
 });
}
async function hydrateUsage(root){
 paintUsage(root);
 if(!token())return;
 const programs=new Map();
 root.querySelectorAll("[data-lu-usage]").forEach(el=>{
   const id=el.dataset.luUsage;
   if(!usagePending.has(id)&&(!usageCache.has(id)||Date.now()-usageCache.get(id).time>60000))programs.set(id,{id,name:el.dataset.luUsageName||""});
 });
 const list=[...programs.values()];
 for(let i=0;i<list.length;i+=100){
   const batch=list.slice(i,i+100);
   const task=api("/usage","POST",{programs:batch}).then(v=>{
     if(!Array.isArray(v.usage))return;
     const counts=new Map(v.usage.map(x=>[x.program_id,Number(x.users)||0]));
     batch.forEach(p=>usageCache.set(p.id,{count:counts.get(p.id)||0,time:Date.now()}));
     paintUsage(document);
   }).catch(()=>{}).finally(()=>batch.forEach(p=>usagePending.delete(p.id)));
   batch.forEach(p=>usagePending.set(p.id,task));
 }
}
export function ratedArtwork(plan,markup){return '<span class="lu-rated-artwork">'+markup+'</span>';}
function paintRatings(root=document){
 if(!summaries||!root||root.isConnected===false)return;
 root.querySelectorAll("[data-lu-rating]").forEach(el=>{const s=summaries.get(el.dataset.luRating);const label=s?.count?"★ "+Number(s.average).toFixed(1)+" ("+s.count+")":"";if(el.textContent!==label)el.textContent=label;if(el.hidden!==!s?.count)el.hidden=!s?.count;});
}
export function hydrateRatings(root=document,{force=false}={}){
 style();paintRatings(root);void hydrateUsage(root);
 if(!force&&summaries&&Date.now()-fetched<30000)return Promise.resolve();
 if(!pending)pending=api().then(v=>{summaries=new Map((v.summaries||[]).map(s=>[s.program_id,s]));fetched=Date.now();paintRatings(document);}).catch(()=>{}).finally(()=>pending=null);
 return pending.then(()=>paintRatings(root));
}
function reviewCard(r){return '<article class="lu-review-card">'+stars(r.stars)+(r.comment?'<p class="lu-review-comment">'+esc(r.comment)+'</p>':'')+["strength","muscle","modifications"].filter(k=>r[k]).map(k=>'<div class="lu-review-result"><small>'+({strength:"Strength gains",muscle:"Muscle gains",modifications:"Program changes"}[k])+'</small><span>'+esc(label[r[k]]||"")+'</span></div>').join("")+'<footer><strong>'+esc(r.public_name)+'</strong><small>'+esc(new Date(r.updated_at).toLocaleDateString())+'</small><button type="button" data-report="'+esc(r.id)+'">Report</button></footer></article>'}
export function mountProgramReviews(screen,plan){
 style();const host=screen.querySelector("[data-lu-program-reviews]");if(!host)return;const id=encodeURIComponent(idFor(plan));const url="/"+id;let data=null;
 host.innerHTML='<div class="lu-review-heading"><h3>Ratings &amp; Reviews</h3><button type="button" class="lu-review-button" data-add-review>Add Review</button></div><div data-review-content aria-live="polite">Loading ratings…</div>';
 const body=host.querySelector("[data-review-content]");
 async function load(){try{data=await api(url);if(!host.isConnected)return;const n=Number(data.summary?.count||0),avg=Number(data.summary?.average||0);body.innerHTML='<div class="lu-review-overall">'+stars(avg)+'<div><strong>'+ (n?avg.toFixed(2):"Not yet rated")+'</strong> <small>'+ (n?"("+n+" ratings)":"Be the first to review")+'</small></div></div>'+(n?'<div class="lu-review-carousel">'+data.reviews.slice(0,5).map(reviewCard).join("")+'</div><button type="button" class="lu-review-button lu-review-full" data-all-reviews>View All Reviews</button>':'<p class="lu-review-muted">Share your first impressions or training experience at any time.</p>');summaries ||= new Map();summaries.set(idFor(plan),{count:n,average:avg});fetched=0;paintRatings(document);}catch(e){if(host.isConnected){body.textContent="Ratings are currently unavailable.";const b=document.createElement("button");b.type="button";b.className="lu-review-button";b.textContent="Retry";b.onclick=load;body.append(b)}}}
 function modal(title){const dialog=document.createElement("dialog");dialog.className="lu-review-dialog";dialog.innerHTML='<header><button type="button" data-close aria-label="Close">×</button><h3>'+esc(title)+'</h3></header><div class="lu-review-dialog-body"></div>';screen.append(dialog);dialog.querySelector("[data-close]").onclick=()=>dialog.close();dialog.addEventListener("close",()=>dialog.remove(),{once:true});dialog.showModal();return dialog}
 async function report(button){if(!token()){window.alert("Sign in to report a review.");return}if(!window.confirm("Report this review to Level Up for moderation?"))return;button.disabled=true;try{await api(url+"/report","POST",{id:button.dataset.report});button.textContent="Reported"}catch(e){button.disabled=false;window.alert(e.message)}}
 async function edit(){const d=modal("Leave a Review"),b=d.querySelector(".lu-review-dialog-body");if(!token()){b.textContent="Sign in to your Level Up account to leave a public review. You can review any catalogue program at any time.";return}b.textContent="Loading your review…";let mine;try{mine=(await api(url+"/mine")).review}catch(e){b.textContent=e.message;return}if(!d.isConnected)return;
 const initial=mine||{};let rating=Number(initial.stars||0);
 const choice=(key,question,options)=>'<fieldset><legend>'+question+'</legend><div class="lu-review-choices">'+options.map(k=>'<label><input type="radio" name="'+key+'" value="'+k+'" '+(initial[key]===k?"checked":"")+'><span>'+label[k]+'</span></label>').join("")+'</div></fieldset>';
 b.innerHTML='<form><p class="lu-review-muted">'+esc(plan.name)+' · Review at any time</p><h4>How would you rate this program?</h4><div class="lu-review-picker" role="group" aria-label="Overall rating">'+[1,2,3,4,5].map(n=>'<button type="button" data-star="'+n+'" aria-label="'+n+' stars">★</button>').join("")+'</div><p class="lu-review-muted" data-star-text></p>'+choice("strength","How would you rate your strength gains?",["below","met","above","early"])+choice("muscle","How would you rate your muscle gains?",["below","met","above","early"])+choice("modifications","Did you modify the program?",["none","minor","major"])+'<label class="lu-review-text">Your experience (optional)<textarea name="comment" maxlength="1000" rows="4" placeholder="What worked well? What could improve?">'+esc(initial.comment||"")+'</textarea></label><label class="lu-review-name"><input type="checkbox" name="showName" '+(mine&&mine.public_name!=="Anonymous athlete"?"checked":"")+'> Show my first name publicly</label><p class="lu-review-muted">Your rating, answers and comment will be public. No age, gender or workout history is shared.</p><p data-review-error role="alert"></p><button class="lu-review-submit" type="submit">Publish Review</button>'+(mine?'<button type="button" class="lu-review-button lu-review-full" data-delete>Delete My Review</button>':'')+'</form>';
 const form=b.querySelector("form"),submit=form.querySelector("[type=submit]"),err=form.querySelector("[data-review-error]");
 function paint(){form.querySelectorAll("[data-star]").forEach(x=>{const on=Number(x.dataset.star)<=rating;x.classList.toggle("filled",on);x.setAttribute("aria-pressed",String(on))});form.querySelector("[data-star-text]").textContent=["Select 1–5 stars","Poor","Fair","Good","Very good","Excellent"][rating];submit.disabled=!rating}
 paint();form.querySelectorAll("[data-star]").forEach(x=>x.onclick=()=>{rating=Number(x.dataset.star);paint()});
 form.onsubmit=async e=>{e.preventDefault();if(!rating||submit.disabled)return;submit.disabled=true;err.textContent="";const fd=new FormData(form);try{await api(url+"/mine","PUT",{stars:rating,strength:fd.get("strength")||"",muscle:fd.get("muscle")||"",modifications:fd.get("modifications")||"",comment:fd.get("comment")||"",showName:fd.has("showName")});d.close();load()}catch(e){err.textContent=e.message;submit.disabled=false}};
 form.querySelector("[data-delete]")?.addEventListener("click",async()=>{if(!window.confirm("Delete your public review?"))return;try{await api(url+"/mine","DELETE");d.close();load()}catch(e){err.textContent=e.message}});
 }
 async function all(){const d=modal("Community Reviews"),b=d.querySelector(".lu-review-dialog-body");let offset=0;const list=document.createElement("div");list.className="lu-review-list";const more=document.createElement("button");more.type="button";more.className="lu-review-button lu-review-full";more.textContent="Load more";b.append(list,more);async function next(){more.disabled=true;try{const v=await api(url+"?offset="+offset);if(!d.isConnected)return;list.insertAdjacentHTML("beforeend",v.reviews.map(reviewCard).join(""));offset+=v.reviews.length;more.hidden=!v.hasMore;more.textContent="Load more"}catch(e){more.textContent="Retry: "+e.message}finally{more.disabled=false}}more.onclick=next;list.onclick=e=>{const button=e.target.closest("[data-report]");if(button)report(button)};next()}
 host.addEventListener("click",e=>{const button=e.target.closest("button");if(!button)return;if(button.hasAttribute("data-add-review"))edit();else if(button.hasAttribute("data-all-reviews"))all();else if(button.hasAttribute("data-report"))report(button)});
 load();
}
const CSS=String.raw`
.lu-program-social{display:flex;align-items:center;gap:10px;min-width:0;min-height:0}.lu-program-social:has(> :not([hidden])){margin-top:4px}.lu-program-social>.lu-rating-inline:not([hidden]){margin:0!important}.lu-program-usage{display:inline-flex;align-items:center;gap:3px;color:var(--text-secondary,var(--muted));font-size:11px;font-weight:650;white-space:nowrap}.lu-program-usage[hidden]{display:none!important}.lu-program-usage svg{width:13px;height:13px;flex:none}.workout-live-program-copy .lu-program-usage{color:#fff}

.lu-rating-mini{font-size:12px!important;color:#d9a53a!important;font-weight:750;white-space:nowrap}.lu-rating-mini[hidden]{display:none!important}
.lu-rated-artwork{position:relative;display:block;width:max-content;max-width:100%;flex:none;grid-area:photo;line-height:0;align-self:start}.lu-rated-artwork>img{display:block;margin:0!important}.lu-rating-cover{position:absolute!important;bottom:5px;right:5px;left:auto;z-index:3;padding:3px 5px;border:1px solid #ffffff35;border-radius:6px;background:#111116e8;color:#f6c35b!important;font-size:10px!important;line-height:1.3!important;pointer-events:none;box-shadow:0 1px 5px #0005}.lu-rating-inline:not([hidden]){display:block!important;width:fit-content;line-height:1.35!important;margin:2px 0;color:#d9a53a!important;font-weight:750}.workout-live-program-copy>.lu-rating-inline{color:#f6c35b!important;font-size:12px!important;margin:4px 0 2px}.plan-similar-carousel .lu-rating-inline{margin:2px 0}
.lu-review-heading{display:flex;align-items:center;justify-content:space-between;gap:10px}.lu-review-heading h3{margin:0;font-size:18px}.lu-review-button{border:1px solid var(--line);background:var(--surface-raised,var(--card));color:var(--text);border-radius:10px;padding:10px 13px;font:inherit;font-weight:650;font-size:13px}.lu-review-full{width:100%;margin-top:12px}.lu-review-overall{margin:14px 0}.lu-review-overall strong{font-size:27px;color:var(--heading,var(--text))}.lu-review-overall small,.lu-review-muted,.lu-review-card small{color:var(--muted);font-size:12px}.lu-review-stars{display:flex;gap:3px;font-size:25px;line-height:1.15;color:var(--muted)}.lu-review-stars .filled,.lu-review-picker .filled{color:#e5ad40}.lu-review-carousel{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;padding:2px 0 8px}.lu-review-card{flex:0 0 85%;min-width:0;scroll-snap-align:start;border:1px solid var(--line);border-radius:13px;padding:13px;background:var(--surface-raised,var(--card));color:var(--text);overflow-wrap:anywhere}.lu-review-card .lu-review-stars{font-size:18px}.lu-review-comment{font-size:14px;white-space:pre-wrap;margin:9px 0}.lu-review-result{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:8px 0}.lu-review-result span{font-size:12px;border-radius:6px;background:var(--card);padding:4px 7px}.lu-review-card footer{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;font-size:12px}.lu-review-card footer button{margin-left:auto;border:0;background:none;color:var(--muted);font-size:11px}.lu-review-list{display:grid;gap:10px}
.lu-review-dialog{box-sizing:border-box;width:min(100%,460px);max-width:100%;max-height:90dvh;margin:auto auto 0;border:1px solid var(--line);border-radius:22px 22px 0 0;background:var(--card);color:var(--text);padding:0;overflow:auto}.lu-review-dialog::backdrop{background:rgba(0,0,0,.65)}.lu-review-dialog header{display:flex;align-items:center;gap:12px;padding:16px;position:sticky;top:0;background:var(--card);z-index:1;border-bottom:1px solid var(--line)}.lu-review-dialog header h3{margin:0;font-size:19px}.lu-review-dialog header button{background:none;border:0;color:var(--text);font-size:30px;line-height:1}.lu-review-dialog-body{padding:16px 16px calc(18px + env(safe-area-inset-bottom))}.lu-review-dialog h4{text-align:center;margin:18px 0 10px}.lu-review-picker{display:flex;justify-content:center;gap:5px}.lu-review-picker button{border:0;background:none;color:var(--muted);font-size:40px;padding:2px;line-height:1.2}.lu-review-picker+[data-star-text]{text-align:center}.lu-review-dialog fieldset{border:0;padding:0;margin:20px 0}.lu-review-dialog legend{font-weight:700;font-size:15px;margin-bottom:9px}.lu-review-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.lu-review-choices label{position:relative;display:block}.lu-review-choices input{position:absolute;opacity:0;inset:0}.lu-review-choices span{display:block;text-align:center;padding:12px 5px;border:1px solid var(--line);border-radius:9px;font-size:12px;background:var(--surface-raised,var(--card))}.lu-review-choices input:checked+span{border-color:#e5ad40;color:var(--text);box-shadow:inset 0 0 0 1px #e5ad40}.lu-review-choices input:focus-visible+span{outline:2px solid var(--accent)}.lu-review-text{display:grid;gap:8px;font-size:14px;font-weight:650}.lu-review-text textarea{width:100%;box-sizing:border-box;background:var(--input-bg,var(--surface-raised));border:1px solid var(--line);color:var(--text);border-radius:9px;padding:10px;font:inherit}.lu-review-name{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:13px}.lu-review-submit{width:100%;background:var(--accent);color:var(--accent-contrast,#fff);border:0;border-radius:10px;padding:15px;font-size:15px;font-weight:750}.lu-review-submit:disabled{opacity:.45}.lu-review-dialog [data-review-error]{color:var(--danger-text,#e66);font-size:13px}
`;