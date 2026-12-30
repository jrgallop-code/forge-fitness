const API="/v1/admin/email/mass/new_year_2027";
const BROADCAST=API+"/broadcast";
const fmt=n=>Number(n||0).toLocaleString();
const count=n=>Number.isInteger(n)?fmt(n):"—";
export function renderMassEmail(root,api){
 root.innerHTML=`<section class="owner-campaign"><div class="campaign-head"><div><h2>Level Up Mail</h2><p>New Year 2027 · LEVELUP30</p></div><button class="owner-primary" data-refresh>Refresh</button></div>
 <div class="campaign-message" role="status" data-status>Loading campaign…</div><div class="campaign-metrics" data-metrics></div>
 <div class="campaign-controls"><h3>Campaign preview</h3><p>From: Level Up &lt;support@leveluphypertrophy.com&gt;</p><p data-subject></p><iframe title="New Year campaign email preview" sandbox="" data-preview style="width:100%;height:580px;border:1px solid #d8e2ef;border-radius:10px;background:#fff"></iframe><div class="campaign-actions"><button class="owner-primary" data-test>Send owner test</button></div></div>
 <div class="campaign-controls"><h3>Send to all eligible recipients</h3><p>Level Up Mail uses a single marketing broadcast, not the daily transactional-email allowance. It imports only approved contacts and excludes unsubscribed, suppressed, duplicate and previously emailed addresses.</p>
 <p data-plan role="status">Checking provider contact allowance…</p>
 <label><input type="checkbox" data-consent> I confirm the selected recipients have continuing permission to receive Level Up marketing emails and may be synchronized to Resend for delivery.</label>
 <div class="campaign-actions"><button class="owner-primary" data-verify>Verify audience</button><button class="owner-primary" data-prepare disabled>Prepare recipient list</button></div>
 <p data-audience aria-live="polite"></p><div class="campaign-actions"><button class="owner-primary" data-check disabled>Check synchronization</button><button class="owner-primary" data-send disabled>Send to All</button><button class="owner-primary" data-reset disabled>Reset unsent preparation</button></div>
 <p class="campaign-note">The full approved audience is submitted together after you confirm Send to All. The free plan supports up to 1,000 contacts. Delivery occurs at the provider's pace; submission is not guaranteed inbox delivery.</p></div>
 <div class="campaign-controls"><h3>Delivery &amp; engagement</h3><div class="campaign-actions"><button class="owner-primary" data-performance disabled>Refresh delivery analytics</button></div><p data-delivery aria-live="polite"></p><p data-report-note></p><h4>Engagement</h4><div class="campaign-metrics" data-engagement></div><p data-tracking-note></p><p data-links></p><p><a data-provider-report hidden target="_blank" rel="noopener noreferrer">View verified report in Resend</a></p><p class="campaign-note">Click counts depend on provider domain tracking and may include security scanners. Verified Apple offer redemptions are reported in Subscriptions and Analytics.</p></div></section>`;
 const q=s=>root.querySelector(s),notice=q("[data-status]"),consent=q("[data-consent]");
 let state="loading",busy=false,audience=null,job=null,polls=0,timer=null;
 const announce=message=>notice.textContent=message;
 function sync(){
  for(const name of ["refresh","test"])q("[data-"+name+"]").disabled=busy;
  consent.disabled=busy||!["draft","ready"].includes(state);
  q("[data-verify]").disabled=busy||state!=="draft"||!consent.checked;
  q("[data-prepare]").disabled=busy||state!=="draft"||!consent.checked||!audience?.eligibleCount||!audience?.plan?.withinQuota||!audience?.plan?.segmentAvailable;
  q("[data-check]").disabled=busy||state!=="importing";
  q("[data-send]").disabled=busy||state!=="ready"||!consent.checked;
  q("[data-reset]").disabled=busy||!job?.canReset;
  q("[data-performance]").disabled=busy||!job?.broadcastId;
 }
 function paint(d){
  job=d;state=d.state;
  q("[data-metrics]").replaceChildren(...[["Status",state],["Approved recipients",fmt(d.recipientCount)],["Previously sent via old system",fmt(d.legacyAccepted)],["Unconfirmed legacy",fmt(d.legacyUnknown)]].map(([label,value])=>{const el=document.createElement("div"),span=document.createElement("span"),strong=document.createElement("strong");span.textContent=label;strong.textContent=value;el.append(span,strong);return el;}));
  q("[data-subject]").textContent="Subject: "+d.subject;
  const report=q("[data-provider-report]");report.hidden=!d.broadcastId;
  if(d.broadcastId)report.href="https://resend.com/broadcasts/"+encodeURIComponent(d.broadcastId);
  if(d.broadcastId)q("[data-delivery]").textContent=fmt(d.recipientCount)+" recipients submitted in one broadcast. Refresh delivery analytics for the latest delivery status.";
  announce(d.message||("Campaign "+state+"."));
  if(state!=="draft"){audience=null;q("[data-audience]").textContent=state==="ready"?fmt(d.recipientCount)+" approved contacts synchronized. Review the email and confirm before sending.":state==="importing"?"Syncing approved contacts. No campaign emails have been sent.":"";}
  sync();
 }
 async function act(task){if(busy||!notice.isConnected)return;busy=true;sync();try{await task();}catch(e){announce(e.message);}finally{busy=false;sync();}}
 async function refresh(){paint(await api(BROADCAST));}
 async function quota(){
  try{const d=await api(BROADCAST+"/usage");q("[data-plan]").textContent="Marketing contact allowance: "+count(d.contactsUsed)+" / "+count(d.contactsLimit)+" stored contacts. "+(d.segmentsLimit!=null?"Campaign segments: "+count(d.segmentsUsed)+" / "+count(d.segmentsLimit)+".":"");}
  catch(e){q("[data-plan]").textContent="Unable to verify provider allowance: "+e.message;}
 }
 async function check(){paint(await api(BROADCAST+"/check",{method:"POST",body:{confirmed:true}}));}
 function startPoll(){
  if(timer)clearTimeout(timer);
  if(state!=="importing"||!notice.isConnected||polls>=4)return;
  timer=setTimeout(()=>{if(!notice.isConnected||state!=="importing")return;polls++;act(check).then(startPoll);},5000);
 }
 q("[data-refresh]").onclick=()=>act(async()=>{await refresh();await quota();if(job?.broadcastId)await delivery();});
 consent.onchange=()=>{if(state==="draft"){audience=null;q("[data-audience]").textContent="";}sync();};
 q("[data-verify]").onclick=()=>act(async()=>{
  audience=null;sync();
  const d=await api(BROADCAST+"/preview",{method:"POST",body:{confirmed:true}});audience=d;
  q("[data-audience]").textContent=fmt(d.eligibleCount)+" eligible · "+fmt(d.excludedCount)+" excluded (including "+fmt(d.previouslyAccepted)+" already accepted). "+fmt(d.plan.newContacts)+" new provider contacts; "+fmt(d.plan.used)+" / "+fmt(d.plan.limit)+" currently stored.";
  announce(!d.plan.withinQuota?"Free contact allowance exceeded; no paid upgrade will be made.":!d.plan.segmentAvailable?"No free campaign segment is available.":"Audience verified. Prepare the recipient list before sending.");
 });
 q("[data-prepare]").onclick=()=>{if(!audience||!consent.checked||!window.confirm("Synchronize "+audience.eligibleCount+" approved email addresses into a dedicated Resend campaign segment? This will not send any emails."))return;
  act(async()=>{paint(await api(BROADCAST+"/prepare",{method:"POST",body:{confirmed:true,expectedCount:audience.eligibleCount,audienceFingerprint:audience.audienceFingerprint}}));polls=0;}).then(startPoll);};
 q("[data-check]").onclick=()=>act(check);
 q("[data-send]").onclick=()=>{if(!consent.checked||state!=="ready"||!window.confirm("Submit this New Year email to all "+job.recipientCount+" approved recipients in one marketing broadcast?"))return;
  act(async()=>paint(await api(BROADCAST+"/send",{method:"POST",body:{confirmed:true}})));};
 q("[data-reset]").onclick=()=>{if(!window.confirm("Reset the unsent campaign preparation and remove its dedicated recipient segment? Contacts and opt-outs are preserved."))return;act(async()=>{paint(await api(BROADCAST+"/reset",{method:"POST",body:{confirmed:true}}));consent.checked=false;await quota();});};
 q("[data-test]").onclick=()=>act(async()=>{await api(API+"/test",{method:"POST",body:{}});announce("Owner test accepted by the provider. No mailing-list recipients were emailed.");});
 async function delivery(){
  q("[data-delivery]").textContent="Checking provider delivery records…";
  const d=await api(BROADCAST+"/performance");
  q("[data-delivery]").textContent="Provider: "+d.providerStatus+" · Submitted "+fmt(d.recipientCount)+" · Delivered "+count(d.counts?.delivered)+" · Bounced "+count(d.counts?.bounced)+" · Suppressed "+count(d.counts?.suppressed)+" · Unsubscribed "+count(d.counts?.unsubscribed);
  q("[data-report-note]").textContent=d.source==="unavailable"?"Recipient analytics are unavailable through the provider API. This does not mean zero emails were delivered. Open the Resend report for verified counts.":d.source==="email_history"?(d.complete?"Counts reconciled against the approved recipient list and provider email history.":"Observed delivery records for "+fmt(d.matched)+" approved recipients; counts may be incomplete. Open the Resend report for full details."):"Delivery totals from the provider's broadcast-specific metrics.";
  const e=d.engagement||{},rate=n=>typeof n==="number"&&Number.isFinite(n)?n.toFixed(1)+"%":"—";
  q("[data-engagement]").replaceChildren(...[["Unique opens",count(e.uniqueOpened)],["Open rate",rate(e.openRate)],["Unique clickers",count(e.uniqueClicked)],["Click rate",rate(e.clickRate)],["Total opens",count(e.totalOpens)],["Total clicks",count(e.totalClicks)]].map(([label,val])=>{const el=document.createElement("div"),span=document.createElement("span"),strong=document.createElement("strong");span.textContent=label;strong.textContent=val;el.append(span,strong);return el;}));
  const ts=d.trackingAtSend||{};
  q("[data-tracking-note]").textContent=ts.open==="disabled"&&ts.click==="disabled"?"Open and click tracking was disabled when this email went out. Historical data was not recorded; changing tracking settings now only affects future sends.":ts.open==="unknown"||ts.click==="unknown"?"Tracking at send time is not verified; missing events are not counted as zero.": "Open tracking: "+ts.open+" · Click tracking: "+ts.click+". Rates use delivered recipients; mail privacy features and security scanners can inflate counts.";
  q("[data-links]").textContent=d.trackingAvailable?["promo","app-store"].map(key=>{const link=d.links?.find(x=>x.link_key===key);return (key==="promo"?"Offer":"App Store")+": "+fmt(link?.unique_clickers)+" unique / "+fmt(link?.clicks)+" total";}).join(" · "):"Individual link metrics are not available for this broadcast.";
 }
 q("[data-performance]").onclick=()=>act(delivery);
 sync();
 act(async()=>{await refresh();const creative=await api(API+"/creative");q("[data-preview]").srcdoc=creative.html;await quota();if(job?.broadcastId)await delivery();}).then(startPoll);
}
export function renderEmailCampaignConsole(root,api,renderHistory){
 root.innerHTML=`<div class="campaign-actions" style="margin-bottom:16px"><button class="owner-primary" type="button" data-new>New Year 2027</button><button class="owner-primary" type="button" data-history>December campaign history</button></div><div data-campaign-panel></div>`;
 const panel=root.querySelector("[data-campaign-panel]");
 root.querySelector("[data-new]").onclick=()=>renderMassEmail(panel,api);
 root.querySelector("[data-history]").onclick=()=>renderHistory(panel,api);
 renderMassEmail(panel,api);
}
