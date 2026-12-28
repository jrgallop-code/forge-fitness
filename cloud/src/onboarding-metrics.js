// Calculate aggregate onboarding cohorts using the same activity rows already read by admin.
export function summarizeOnboarding({events=[],usage=[],workouts=[],reportedDays=[],dateKey,today}){
 const users=new Map(),funnel=new Map(),active=new Map(),food=new Map(),work=new Map();
 const offset=(day,n)=>{const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
 const add=(m,id,value)=>{if(!m.has(id))m.set(id,[]);m.get(id).push(value);};
 for(const e of events){
  const key=e.event_name+":"+e.event_key;
  if(!funnel.has(key))funnel.set(key,{event_name:e.event_name,event_key:e.event_key,ids:new Set()});funnel.get(key).ids.add(e.user_id);
  if(!users.has(e.user_id))users.set(e.user_id,{});
  const u=users.get(e.user_id);
  if(e.event_key==="onboarding-v3"&&e.event_name==="onboarding_started")u.started=e.occurred_at;
  if(e.event_key==="onboarding-v3"&&e.event_name==="onboarding_completed")u.completed=e.occurred_at;
  if(e.event_key==="onboarding-v3"&&e.event_name==="onboarding_paywall_viewed")u.paywall=e.occurred_at;
  if(e.event_name==="onboarding_membership_choice")u[e.event_key.replace("onboarding-v3-","")]=e.occurred_at;
 }
 for(const e of usage){if(!users.has(e.user_id))continue;if(e.event_name==="app_active")add(active,e.user_id,dateKey(e.occurred_at));else if(e.event_name==="food_logged")add(food,e.user_id,e.occurred_at);}
 for(const e of workouts){if(users.has(e.user_id))add(work,e.user_id,e.occurred_at);}
 for(const e of reportedDays){if(!users.has(e.user_id))continue;add(active,e.user_id,e.day);if(e.workout_at)add(work,e.user_id,e.workout_at);if(e.food_at)add(food,e.user_id,e.food_at);}
 const metrics={started:0,completedFromStarted:0,completed:0,paywallViewed:0,trialSelected:0,paidSelected:0,freeSelected:0,proConfirmed:0,activationEligible:0,firstWorkout:0,firstMeal:0,day1Eligible:0,day1Returned:0,day7Eligible:0,day7Returned:0,day30Eligible:0,day30Returned:0};
 for(const [id,u] of users){
  if(u.started){metrics.started++;if(u.completed&&u.completed>=u.started)metrics.completedFromStarted++;}
  if(u.paywall){metrics.paywallViewed++;for(const [key,name] of [["trial_selected","trialSelected"],["paid_selected","paidSelected"],["free","freeSelected"],["pro_confirmed","proConfirmed"]])if(u[key]&&u[key]>=u.paywall)metrics[name]++;}
  if(!u.completed)continue;metrics.completed++;
  const day=dateKey(u.completed),d1=offset(day,1),d7=offset(day,7),d30=offset(day,30),returns=active.get(id)||[];
  if(today>d1){metrics.day1Eligible++;if(returns.includes(d1))metrics.day1Returned++;}
  if(today>d7){metrics.day7Eligible++;if(returns.includes(d7))metrics.day7Returned++;}
  if(today>d30){metrics.day30Eligible++;if(returns.includes(d30))metrics.day30Returned++;}
  if(today>=d7){metrics.activationEligible++;const qualifies=t=>t>=u.completed&&dateKey(t)<d7;
   if((work.get(id)||[]).some(qualifies))metrics.firstWorkout++;
   if((food.get(id)||[]).some(qualifies))metrics.firstMeal++;
  }
 }
 return {funnel:[...funnel.values()].map(({ids,...row})=>({...row,users:ids.size})),metrics};
}
