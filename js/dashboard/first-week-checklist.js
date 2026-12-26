import {getTrainingPreferences} from "../core/training-preferences.js";
const DRAFT="level_up_onboarding_draft_v3",DISMISSED="level_up_onboarding_checklist_dismissed_v3";
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}}
function href(page){document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page}}));}
export function renderFirstWeekChecklist(){
 const prefs=getTrainingPreferences();
 if(!prefs.onboardingComplete&&read(DRAFT,null))return '<section class="section-card ob-first-week"><h3>Finish your setup</h3><p>Pick up where you left off.</p><button type="button" class="primary-btn" data-ob-check-action="resume">Resume setup</button></section>';
 if(!prefs.onboardingV3At||Date.now()-Date.parse(prefs.onboardingV3At)>7*86400000||localStorage.getItem(DISMISSED)===prefs.onboardingV3At)return "";
 const training=prefs.onboardingInitialMode!=="nutrition",nutrition=prefs.onboardingInitialMode!=="training";
 const plans=read("forge_workout_plans",[]),workouts=read("forge_workout_sessions",[]),food=read("level_up_food_log_v1",{}),weights=read("forge_weight_entries",[]);
 const tasks=[...(training?[["program","Choose a workout program",Array.isArray(plans)&&plans.length>0,"workout"],["workout","Complete your first workout",Array.isArray(workouts)&&workouts.length>0,"workout"]]:[]),...(nutrition?[["meal","Log your first meal",Object.values(food||{}).some(x=>Array.isArray(x)&&x.length),"nutrition"],["weight","Record your first weigh-in",Array.isArray(weights)&&weights.length>0,"progress"]]:[])];
 const done=tasks.filter(x=>x[2]).length;
 if(!tasks.length||done===tasks.length)return "";
 return '<section class="section-card ob-first-week"><div class="ob-first-week-head"><div><h3>Get started with Level Up</h3><small>'+done+' of '+tasks.length+' completed</small></div><button type="button" class="ob-check-dismiss" aria-label="Dismiss getting started checklist" data-ob-check-action="dismiss">×</button></div><div class="ob-check-progress"><i style="width:'+done/tasks.length*100+'%"></i></div>'+tasks.map(([,label,complete,page])=>'<button type="button" class="ob-check-row" data-ob-check-action="'+page+'" '+(complete?'disabled':'')+'><span aria-hidden="true">'+(complete?'✓':'○')+'</span><span>'+label+'</span><span aria-hidden="true">'+(complete?'':'›')+'</span></button>').join("")+'</section>';
}
document.addEventListener("click",event=>{const b=event.target.closest?.("[data-ob-check-action]");if(!b)return;const action=b.dataset.obCheckAction;if(action==="dismiss"){localStorage.setItem(DISMISSED,getTrainingPreferences().onboardingV3At||"");b.closest(".ob-first-week")?.remove();}else if(action==="resume"){document.dispatchEvent(new CustomEvent("levelup:resume-onboarding"));}else href(action);});
