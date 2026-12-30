const API='https://api.leveluphypertrophy.com';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number(v||0).toLocaleString();
const dateToday=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Halifax',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');};
export function renderFirstPartyAnalytics() {
  return `<section class="admin-analytics-card admin-analytics-wide" id="first-party-analytics" aria-labelledby="first-party-title">
    <div class="fp-heading"><div><h3 id="first-party-title">iOS app usage</h3><p>First-party foreground activity, engagement and retention</p></div>
    <div class="fp-filters"><label>Range <select data-fp-days><option value="7">Last 7 days</option><option value="30" selected>Last 30 days</option><option value="60">Last 60 days</option><option value="90">Last 90 days</option></select></label><label>Ending <input type="date" data-fp-end value="${dateToday()}" max="${dateToday()}"></label><button type="button" data-fp-refresh>Refresh</button></div></div>
    <p data-fp-status role="status">Loading first-party analytics…</p><div data-fp-content hidden></div>
  </section>`;
}
export function initializeFirstPartyAnalytics(tokenProvider) {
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
      const d=await response.json();if(current!==sequence||!root.isConnected||token!==tokenProvider())return;
      content.innerHTML=renderReport(d);content.hidden=false;status.hidden=true;
    }catch(error){if(current===sequence&&root.isConnected){content.hidden=true;status.textContent=error.message;}}
  }
  $('[data-fp-days]').addEventListener('change',load);$('[data-fp-end]').addEventListener('change',load);$('[data-fp-refresh]').addEventListener('click',load);
  void load();
}
function lineChart(rows) {
  if(!rows.length)return '<p>No reporting data yet.</p>';
  const width=660,height=156,max=Math.max(1,...rows.map(r=>Number(r.dau||0)),...rows.map(r=>Number(r.observed_dau||0)));
  const x=i=>32+i*(width-48)/Math.max(1,rows.length-1), y=v=>height-24-(height-40)*Number(v||0)/max;
  const points=key=>rows.map((r,i)=>x(i).toFixed(2)+','+y(r[key]).toFixed(2)).join(' ');
  return `<figure class="fp-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Daily active iOS accounts in the selected range">
   ${[0,.5,1].map(f=>`<line x1="32" x2="${width-16}" y1="${y(max*f)}" y2="${y(max*f)}" stroke="currentColor" opacity=".13"/><text x="27" y="${y(max*f)+4}" font-size="10" fill="currentColor" text-anchor="end">${Math.round(max*f)}</text>`).join('')}
   <polyline fill="none" stroke="#9da8b6" stroke-width="1.8" stroke-dasharray="5 4" points="${points('observed_dau')}"/>
   <polyline fill="none" stroke="#3788fa" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${points('dau')}"/>
   <text x="32" y="${height-5}" font-size="10" fill="currentColor">${esc(rows[0].day)}</text><text x="${width-16}" y="${height-5}" font-size="10" fill="currentColor" text-anchor="end">${esc(rows.at(-1).day)}</text>
   </svg><figcaption><span class="fp-blue">●</span> Direct app-open DAU <span class="fp-grey">╌</span> Confirmed activity including legacy daily indicators (deduplicated)</figcaption></figure>`;
}
export function renderReport(d) {
  const rows=d.daily||[],a=d.active||{},c=d.coverage||{};
  const sum=key=>rows.reduce((s,r)=>s+Number(r[key]||0),0);
  const box=(label,num,sub)=>`<div class="fp-kpi"><small>${esc(label)}</small><strong>${n(num)}</strong><span>${esc(sub)}</span></div>`;
  const pct=(v,total)=>v==null?'—':total>0?Math.round(100*Number(v)/total)+'% ('+n(v)+'/'+n(total)+')':'—';
  return `<p class="fp-period">${esc(d.start)} – ${esc(d.end)} · Atlantic time (America/Halifax)</p>
    <div class="fp-kpis">${box('DAU',a.dau,'Distinct app opens on end date')}${box('WAU',a.wau,'Unique accounts in final 7 days')}${box('MAU',a.mau,'Unique accounts in final 30 days')}${box('Reported active',rows.at(-1)?.observed_dau,'Direct + legacy, deduplicated')}</div>
    ${lineChart(rows)}
    <div class="fp-kpis">${box('New iOS signups',sum('signups'),'Selected dates')}${box('Workouts started',sum('workouts_started'),'Confirmed events')}${box('Workouts finished',sum('workouts_finished'),'Confirmed events')}${box('Meals logged',sum('meals_logged'),'Log actions')}</div>
    <h4>Paywall and conversion</h4><div class="fp-kpis">${box('Paywall views',sum('paywall_views'),'Non-preview paywalls')}${box('Trials started',sum('trial_starts'),'Verified production Apple trials')}${box('Paid subscriptions',sum('subscriptions_started'),'First paid transaction, including trial conversion')}</div>
    <p class="fp-note">Period counts, not a same-user attribution funnel. Renewals, Sandbox transactions and free promo codes are not paid starts.</p>
    <h4>Daily activity</h4><div class="fp-table-wrap"><table class="fp-table"><thead><tr>${['Date','DAU','Reported active','Signups','Started','Finished','Meals','Paywall','Trials','Paid'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${[...rows].reverse().map(r=>'<tr><td>'+esc(r.day)+'</td>'+['dau','observed_dau','signups','workouts_started','workouts_finished','meals_logged','paywall_views','trial_starts','subscriptions_started'].map(k=>'<td>'+n(r[k])+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
    <h4>Signup cohort retention</h4><p class="fp-note">Share of iOS signup accounts with a direct app-open event exactly 1, 7 or 30 Atlantic calendar days later. — = the cohort has not yet had the full day to return. Earlier cohorts may be incomplete until event reporting is rolled out.</p>
    <div class="fp-table-wrap"><table class="fp-table"><thead><tr><th>Signup cohort</th><th>Signups</th><th>Day 1</th><th>Day 7</th><th>Day 30</th></tr></thead><tbody>${(d.retention||[]).map(r=>'<tr><td>'+esc(r.day)+'</td><td>'+n(r.signups)+'</td><td>'+pct(r.d1,r.signups)+'</td><td>'+pct(r.d7,r.signups)+'</td><td>'+pct(r.d30,r.signups)+'</td></tr>').join('')||'<tr><td colspan="5">No signup cohorts in this range.</td></tr>'}</tbody></table></div>
    <p class="fp-note">Coverage: ${n(c.open_enabled)} of ${n(c.ios_accounts)} iOS signup accounts have the existing app-use time choice enabled; ${n(c.event_enabled)} have reviewed event counts; ${n(c.declined)} explicitly declined basic activity. Guest and non-reporting accounts are not measured by direct DAU.</p>`;
}
