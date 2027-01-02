const API='https://api.leveluphypertrophy.com';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>v==null?'—':typeof v==='string'&&/^\d+%$/.test(v)?v:Number(v).toLocaleString();
const dateToday=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Halifax',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');};
export function renderFirstPartyAnalytics() {
  return `<section class="admin-analytics-card admin-analytics-wide" id="first-party-analytics" aria-labelledby="first-party-title">
    <div class="fp-heading"><div><h3 id="first-party-title">App usage</h3><p>Confirmed unique accounts · iOS, web and older clients</p></div>
    <div class="fp-filters"><label>Range <select data-fp-days><option value="7">Last 7 days</option><option value="30" selected>Last 30 days</option><option value="60">Last 60 days</option><option value="90">Last 90 days</option></select></label><label>Ending <input type="date" data-fp-end value="${dateToday()}" max="${dateToday()}"></label><button type="button" data-fp-refresh>Refresh</button></div></div>
    <p data-fp-status role="status">Loading first-party analytics…</p><div data-fp-content hidden></div>
  </section>`;
}
export function initializeFirstPartyAnalytics(tokenProvider,onTodayUsage) {
  const root=document.getElementById('first-party-analytics');if(!root)return;
  const $=q=>root.querySelector(q), status=$('[data-fp-status]'),content=$('[data-fp-content]');
  let sequence=0;
  async function load(){
    const token=tokenProvider(),current=++sequence;if(!token)return;
    status.hidden=false;status.textContent='Loading first-party analytics…';
    try{
      const query=new URLSearchParams({days:$('[data-fp-days]').value,end:$('[data-fp-end]').value});
      const response=await fetch(API+'/v1/admin/first-party-analytics?'+query,{headers:{Authorization:'Bearer '+token},cache:'no-store'});
      if(!response.ok)throw Error('First-party usage report unavailable. Try again after deployment.');
      const d=await response.json();if(d.definition!=='confirmed_account_activity_v2')throw Error('Unified usage report is being deployed. Refresh shortly.');if(current!==sequence||!root.isConnected||token!==tokenProvider())return;
      content.innerHTML=renderReport(d);content.hidden=false;status.hidden=true;
      if(d.end===dateToday()&&d.active?.dau!=null)onTodayUsage?.(d.end,d.active.dau);
    }catch(error){if(current===sequence&&root.isConnected){content.hidden=true;status.textContent=error.message;}}
  }
  $('[data-fp-days]').addEventListener('change',load);$('[data-fp-end]').addEventListener('change',load);$('[data-fp-refresh]').addEventListener('click',load);
  void load();
  return load;
}
function lineChart(rows) {
  if(!rows.length)return '<p>No reporting data yet.</p>';
  const width=660,height=156,max=Math.max(1,...rows.map(r=>Number(r.dau||0)));
  const x=i=>32+i*(width-48)/Math.max(1,rows.length-1), y=v=>height-24-(height-40)*Number(v||0)/max;
  const points=key=>rows.map((r,i)=>x(i).toFixed(2)+','+y(r[key]).toFixed(2)).join(' ');
  return `<figure class="fp-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Confirmed active accounts per Atlantic calendar day">
   ${[0,.5,1].map(f=>`<line x1="32" x2="${width-16}" y1="${y(max*f)}" y2="${y(max*f)}" stroke="currentColor" opacity=".13"/><text x="27" y="${y(max*f)+4}" font-size="10" fill="currentColor" text-anchor="end">${Math.round(max*f)}</text>`).join('')}
   <polyline fill="none" stroke="#3788fa" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${points('dau')}"/>
   <text x="32" y="${height-5}" font-size="10" fill="currentColor">${esc(rows[0].day)}</text><text x="${width-16}" y="${height-5}" font-size="10" fill="currentColor" text-anchor="end">${esc(rows.at(-1).day)}</text>
   </svg><figcaption><span class="fp-blue">●</span> Confirmed active accounts per day</figcaption></figure>`;
}
export function renderReport(d) {
  const rows=d.daily||[],a=d.active||{},c=d.coverage||{},last=rows.at(-1)||{};
  const sum=key=>rows.some(r=>r[key]==null)?null:rows.reduce((s,r)=>s+Number(r[key]||0),0);
  const box=(label,num,sub)=>`<div class="fp-kpi"><small>${esc(label)}</small><strong>${num==null?'—':n(num)}</strong><span>${esc(sub)}</span></div>`;
  const pct=(v,total)=>v==null?'—':total>0?Math.round(100*Number(v)/total)+'% ('+n(v)+'/'+n(total)+')':'—';
  return `<p class="fp-period">${esc(d.start)} – ${esc(d.end)} · Atlantic time (America/Halifax)</p>
    <div class="fp-kpis">${box('Daily active users',a.dau,'DAU · unique accounts on end date')}${box('Weekly active users',a.wau,'WAU · unique accounts in final 7 days')}${box('Monthly active users',a.mau,'MAU · unique accounts in final 30 days')}</div>
    <div class="fp-kpis">${box('Confirmed app opens',last.opened_users,'Unique accounts with open/foreground evidence on end date')}${box('Opened · no log reported',last.opened_without_reported_log,'No food, completed workout or weigh-in indicator on end date')}${box('Logged activity',last.logged_users,'Unique accounts with reported food, workout or weigh-in on end date')}</div>
    <p class="fp-note">Active users include confirmed opens, authorized sign-in evidence and recorded activity without duplicates. Service-only activity without a recorded grant is shown separately. An open does not require a workout or food log. Counts are a confirmed minimum: missing activity records do not establish inactivity. Automatic backups are excluded.</p>
    ${lineChart(rows)}
    ${d.warnings?.length?'<p class="fp-note">Some additional reports are temporarily unavailable: '+esc(d.warnings.join(', '))+'. Missing data is displayed as —, not zero.</p>':''}
    <div class="fp-kpis">${box('New accounts',sum('signups'),'Selected dates')}${box('New iOS signups',sum('ios_signups'),'Selected dates')}${box('Workout logging days',sum('workout_users'),'Distinct accounts per day, summed')}${box('Meal logging days',sum('meal_users'),'Distinct accounts per day, summed')}</div>
    <h4>Signup to first workout</h4><div class="fp-kpis">${box('New accounts',sum('cohort_signups'),'Signup cohorts in selected dates')}${box('Completed first recorded workout',sum('first_workout_signups'),'New accounts with at least one recorded completed workout by end date')}${box('Recorded conversion',sum('cohort_signups')>0&&sum('first_workout_signups')!=null?Math.round(100*sum('first_workout_signups')/sum('cohort_signups'))+'%':null,'Confirmed signup-to-first-workout minimum')}</div>
    <p class="fp-note">Signups are account creations, not downloads. A missing or unreported workout is unknown. Each signup is counted only once.</p>
    <div class="fp-table-wrap"><table class="fp-table"><thead><tr><th>Signup date</th><th>New accounts</th><th>First workout reported</th><th>Conversion</th></tr></thead><tbody>${[...rows].reverse().map(r=>'<tr><td>'+esc(r.day)+'</td><td>'+n(r.cohort_signups)+'</td><td>'+n(r.first_workout_signups)+'</td><td>'+pct(r.first_workout_signups,r.cohort_signups)+'</td></tr>').join('')}</tbody></table></div>
    <h4>Paywall and conversion</h4><div class="fp-kpis">${box('Paywall viewer-days',sum('paywall_users'),'Distinct accounts per day, summed')}${box('Trials started',sum('trial_starts'),'Verified production Apple trials')}${box('Paid subscriptions',sum('subscriptions_started'),'First paid transaction, including trial conversion')}</div>
    <p class="fp-note">Period counts, not a same-user attribution funnel. Renewals, Sandbox transactions and free promo codes are not paid starts.</p>
    <h4>Daily activity</h4><div class="fp-table-wrap"><table class="fp-table"><thead><tr>${['Date','Active users','App opens','Opened · no log reported','Signups','Workout users','Meal users','Paywall users','Trials','Paid'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${[...rows].reverse().map(r=>'<tr><td>'+esc(r.day)+'</td>'+['dau','opened_users','opened_without_reported_log','signups','workout_users','meal_users','paywall_users','trial_starts','subscriptions_started'].map(k=>'<td>'+n(r[k])+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
    <h4>Signup cohort retention</h4><p class="fp-note">Share of signup accounts with confirmed activity exactly 1, 7 or 30 Atlantic calendar days later. — = the cohort has not yet had the full day to return. Historical return rates are minimums based on available records.</p>
    <div class="fp-table-wrap"><table class="fp-table"><thead><tr><th>Signup cohort</th><th>Signups</th><th>Day 1</th><th>Day 7</th><th>Day 30</th></tr></thead><tbody>${(d.retention||[]).map(r=>'<tr><td>'+esc(r.day)+'</td><td>'+n(r.signups)+'</td><td>'+pct(r.d1,r.signups)+'</td><td>'+pct(r.d7,r.signups)+'</td><td>'+pct(r.d30,r.signups)+'</td></tr>').join('')||'<tr><td colspan="5">'+(d.warnings?.includes('retention')?'Retention temporarily unavailable.':'No signup cohorts in this range.')+'</td></tr>'}</tbody></table></div>
    <details><summary>New iOS event reporting (diagnostics)</summary><p class="fp-note">Only counts received from the new implementation; not total app usage. — means no reports received for this period. Older recorded activity is already included above.</p><div class="fp-kpis">${box('Direct app-open user-days',sum('event_reports')?sum('direct_open_users'):null,'New event reporting only')}${box('Workouts started',sum('event_reports')?sum('workouts_started'):null,'New event reporting only')}${box('Workouts finished',sum('event_reports')?sum('workouts_finished'):null,'New event reporting only')}${box('Meals logged',sum('event_reports')?sum('meals_logged'):null,'New event reporting only')}</div></details>
    <p class="fp-note">Coverage: ${n(c.open_enabled)} of ${n(c.ios_accounts)} iOS signup accounts have timestamped app-use reporting enabled; ${n(c.event_enabled)} have reviewed event counts; ${n(c.declined)} explicitly declined basic activity. Guest activity and activity with no existing record are not counted.</p>`;
}

