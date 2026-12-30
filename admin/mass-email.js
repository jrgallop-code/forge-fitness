const API="/v1/admin/email/mass/new_year_2027";
const fmt=n=>Number(n||0).toLocaleString();
export function renderMassEmail(root,api){
 root.innerHTML=`<section class="owner-campaign"><div class="campaign-head"><div><h2>Email Campaigns</h2><p>New Year 2027 · LEVELUP30</p></div><button class="owner-primary" data-refresh>Refresh</button></div>
 <div class="campaign-message" role="status" data-status>Loading campaign…</div><div class="campaign-metrics" data-metrics></div>
 <div class="campaign-controls"><h3>Campaign preview</h3><p>From: Level Up &lt;support@leveluphypertrophy.com&gt;</p><p data-subject></p><iframe title="New Year campaign email preview" sandbox="" data-preview style="width:100%;height:580px;border:1px solid #d8e2ef;border-radius:10px;background:#fff"></iframe><div class="campaign-actions"><button class="owner-primary" data-test>Send owner test</button></div></div>
 <div class="campaign-controls"><h3>Mailing list</h3><p>Active registered accounts with valid email addresses, excluding unsubscribed, suppressed and duplicate addresses. A registered account alone is not marketing consent.</p>
 <label><input type="checkbox" data-consent> I confirm all selected recipients have continuing permission to receive Level Up marketing emails.</label>
 <div class="campaign-actions"><button class="owner-primary" data-verify>Verify eligible recipients</button><button class="owner-primary" data-approve disabled>Approve and queue campaign</button></div>
 <p data-audience aria-live="polite"></p><p class="campaign-note">Once approved, up to 50 emails are sent per UTC day at 14:00 UTC. You may send today's batch immediately. Provider quota and other support messages can affect availability. Accepted is not guaranteed delivery.</p>
 <div class="campaign-actions"><button class="owner-primary" data-next disabled>Send today's batch</button><button class="owner-primary" data-pause disabled>Pause</button><button class="owner-primary" data-resume disabled>Resume</button></div></div>
 <div class="campaign-controls"><h3>Link performance</h3><p data-links></p><p class="campaign-note">Clicks can include security scanners. Verified Apple offer redemptions are reported in Subscriptions and Analytics.</p></div></section>`;
 const q=s=>root.querySelector(s),notice=q("[data-status]"),consent=q("[data-consent]"),approve=q("[data-approve]");
 let state="loading",busy=false,audience=null,canSend=false;
 const announce=message=>notice.textContent=message;
 function sync(){
  for(const name of ["refresh","test"])q("[data-"+name+"]").disabled=busy;
  consent.disabled=busy||state!=="draft";
  q("[data-verify]").disabled=busy||state!=="draft"||!consent.checked;
  approve.disabled=busy||state!=="draft"||!consent.checked||!audience?.eligibleCount;
  q("[data-next]").disabled=busy||state!=="queued"||!canSend;
  q("[data-pause]").disabled=busy||state!=="queued";
  q("[data-resume]").disabled=busy||state!=="paused";
 }
 function paint(d){
  state=d.state;canSend=d.canSendToday;
  q("[data-metrics]").replaceChildren(...[["Status",state],["Provider accepted",fmt(d.accepted)+" / "+fmt(d.expected)],["Pending",fmt(d.pending)],["Unconfirmed",fmt(d.unknown)]].map(([label,value])=>{const el=document.createElement("div"),span=document.createElement("span"),strong=document.createElement("strong");span.textContent=label;strong.textContent=value;el.append(span,strong);return el;}));
  q("[data-subject]").textContent="Subject: "+d.subject;
  q("[data-links]").textContent=["promo","app-store"].map(key=>{const link=d.links?.find(x=>x.link_key===key);return (key==="promo"?"Offer":"App Store")+": "+fmt(link?.unique_clickers)+" unique / "+fmt(link?.clicks)+" total";}).join(" · ");
  announce(d.message||("Campaign "+state+(d.configured?".":" · email service not configured.")));
  if(state!=="draft"){audience=null;q("[data-audience]").textContent="";}
  sync();
 }
 async function act(task){if(busy)return;busy=true;sync();try{await task();}catch(e){announce(e.message);}finally{busy=false;sync();}}
 async function refresh(){paint(await api(API));}
 q("[data-refresh]").onclick=()=>act(refresh);
 consent.onchange=()=>{audience=null;q("[data-audience]").textContent="";sync();};
 q("[data-verify]").onclick=()=>act(async()=>{
  audience=null;sync();
  const d=await api(API+"/preview",{method:"POST",body:{confirmed:true}});
  audience=d;
  q("[data-audience]").textContent=fmt(d.eligibleCount)+" eligible recipients · "+fmt(d.excludedCount)+" excluded.";
  announce("Audience verified. Review the creative before approving.");
 });
 approve.onclick=()=>{if(!audience||!consent.checked||!window.confirm("Approve this New Year email for "+audience.eligibleCount+" eligible recipients? Daily batches will send automatically until complete."))return;act(async()=>{const result=await api(API+"/approve",{method:"POST",body:{confirmed:true,expectedCount:audience.eligibleCount,audienceFingerprint:audience.audienceFingerprint}});paint(result);})};
 q("[data-test]").onclick=()=>act(async()=>{await api(API+"/test",{method:"POST",body:{}});announce("Owner test accepted by the provider. No mailing-list recipients were emailed.");});
 for(const action of ["send-next","pause","resume"]){
  const attr=action==="send-next"?"next":action;
  q("[data-"+attr+"]").onclick=()=>{if(!window.confirm(action==="send-next"?"Send today's approved batch (up to 50 recipients)?":action==="pause"?"Pause future daily batches?":"Resume future approved daily batches?"))return;act(async()=>paint(await api(API+"/"+action,{method:"POST",body:{confirmed:true}})));};
 }
 sync();
 act(async()=>{await refresh();const creative=await api(API+"/creative");q("[data-preview]").srcdoc=creative.html;});
}
export function renderEmailCampaignConsole(root,api,renderHistory){
 root.innerHTML=`<div class="campaign-actions" style="margin-bottom:16px"><button class="owner-primary" type="button" data-new>New Year 2027</button><button class="owner-primary" type="button" data-history>December campaign history</button></div><div data-campaign-panel></div>`;
 const panel=root.querySelector("[data-campaign-panel]");
 root.querySelector("[data-new]").onclick=()=>renderMassEmail(panel,api);
 root.querySelector("[data-history]").onclick=()=>renderHistory(panel,api);
 renderMassEmail(panel,api);
}
