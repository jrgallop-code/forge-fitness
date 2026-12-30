import { renderPromoRedemptions,renderOfferReconciliation } from "./promo-redemptions.js?v=offer-report-1";
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const timeZone="America/Halifax";
const date=(n,full=false)=>n?new Date(typeof n==="string"&&/^\d{4}-\d{2}-\d{2} \d/.test(n)?n.replace(" ","T")+"Z":n).toLocaleString("en-CA",{timeZone,dateStyle:"medium",...(full?{timeStyle:"short"}:{})}):"—";
const money=(n,c)=>n==null||!c?"Unpriced":new Intl.NumberFormat("en-CA",{style:"currency",currency:c,currencyDisplay:"code"}).format(n/1000);
const key=n=>new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit"}).format(n);
const month=s=>s==="All time"?s:new Date(s+"-15T12:00:00Z").toLocaleDateString("en-CA",{year:"numeric",month:"long",timeZone});
const stat=(label,value)=>`<div><small>${label}</small><b>${value}</b></div>`;
const early=p=>p.history.some(x=>x.trialRenewal?.immediate);
const nonrenewing=p=>p.status==="Trial"&&p.trialRenewal?.autoRenew===false;
const trialTag=p=>p.status!=="Trial"?"":p.trialRenewal?.autoRenew===false
 ?'<span class="sub-tag sub-cancel">Trial · renewal off</span>'
 :p.trialRenewal?.autoRenew===true?'<span class="sub-tag sub-active">Renewal on</span>':'<span class="sub-tag">Renewal unknown</span>';
const elapsed=(from,to)=>{const minutes=Math.max(0,Math.round((to-from)/60000));return minutes<60?minutes+" min":minutes<1440?Math.floor(minutes/60)+" h "+minutes%60+" min":(minutes/1440).toFixed(1)+" days";};
function trialDetail(x){
 const r=x.trialRenewal;if(!r)return "";
 return (r.firstDisabled!=null?' · Renewal disabled '+elapsed(x.date,r.firstDisabled)+' after start ('+date(r.firstDisabled,true)+')':"")
  +(r.immediate?' · Within 24 hours':"")+(r.autoRenew===true&&r.firstDisabled!=null?' · Renewal later re-enabled':"")
  +(r.autoRenew===false&&r.firstDisabled==null?' · Renewal off; cancellation time unknown':"");
}
function person(p){
 const rows=p.history.map(x=>`<li><span>${date(x.date,true)} · ${esc(x.plan)}</span><b>${x.trial?"Free trial":money(x.amount,x.currency)}</b>${x.trial&&trialDetail(x)?`<small>${trialDetail(x)}</small>`:""}</li>`+
  (x.refundDate?`<li><span>${date(x.refundDate,true)} · Refund</span><b>−${money(x.refund,x.currency)}</b></li>`:"")).join("");
 return `<details><summary><div><strong>${esc(p.name)}</strong><small>${esc(p.email)}</small></div>
 <div><span class="sub-tag ${p.active?"sub-active":""}">${esc(p.status)}</span> ${esc(p.plan)} ${trialTag(p)} ${early(p)?'<span class="sub-tag sub-cancel">Canceled within 24h</span>':""}</div>
 <div><small>Started</small>${date(p.start)}</div><div><small>Latest period</small>${date(p.latest)}</div>
 <div><small>Period end</small>${date(p.expires)}</div></summary>
 <div class="sub-history">First paid · ${date(p.firstPaid,true)}<ul>${rows}</ul></div></details>`;
}
function referralSection(data){
 const r=data.referrals;if(!r)return "";
 const people=r.people.map(p=>`<details><summary><div><strong>${esc(p.name)}</strong><small>${esc(p.email)}</small></div><div><span class="sub-tag ${p.active?"sub-active":""}">${p.lifetime?"Lifetime":p.active?"Active":"Expired"}</span></div><div><small>Started</small>${date(p.start)}</div><div><small>Expires</small>${p.lifetime?"Never":date(p.expires)}</div></summary><div class="sub-history">Own code: ${esc(p.code||"—")} · Redeemed: ${esc(p.redeemedCode||"—")} · Qualified referrals: ${p.qualified}<ul>${p.history.map(g=>`<li><span>${date(g.date,true)} · ${esc(g.kind)}</span><b>${g.days===null?"Lifetime":g.days+" days"}</b></li>`).join("")}</ul></div></details>`).join("");
 return `<section><header><h3>Pro access &amp; referrals</h3></header><div class="sub-stats">${stat("Unique active Pro",data.activePro)}${stat("Active referral Pro",r.active)}${stat("Lifetime referral Pro",r.lifetime)}${stat("Complimentary Pro",data.complimentary)}${stat("Referral sign-ups",r.signups)}${stat("Qualified referrals",r.qualified)}${stat("Rewards granted",r.grants)}${stat("Expired referral Pro",r.expired)}</div><p>Referral access includes lifetime rewards; membership categories may overlap. Unique active Pro is deduplicated. Referral rewards generate no sales.</p><h3>Referral members</h3>${people||"<p>No referral grants recorded.</p>"}</section>`;
}

function campaignSection(data,sandbox){
 const c=data.campaign;
 if(!c)return '<section><header><h3>Offer code analytics</h3></header><p>Campaign tracking is not available yet.</p></section>';
 return `<section class="sub-money"><header><h3>Offer code analytics · ${esc(c.code)}</h3></header>
 <p>${sandbox?"Sandbox redemptions only.":"New Year 2027 · one free month · Apple offer code"}</p>
 <div class="sub-stats">${stat("Verified redemptions",c.recorded)}${sandbox?"":stat("Original code cap",c.limit)}${stat("Latest redemption",date(c.latest,true))}</div>
 <p>Recorded unique Apple subscription redemptions, not ad clicks or app sign-ups. Live Apple transactions identify the offer, not necessarily the custom code. Earlier events may need history recovery.</p>
 ${renderOfferReconciliation(c)}${renderPromoRedemptions(c)}
 <h4>Redemptions by day · Atlantic time</h4>
 <div class="sub-history">${c.daily.length?'<ul>'+c.daily.map(d=>'<li><span>'+esc(d.day)+'</span><b>'+Number(d.count)+'</b></li>').join("")+'</ul>':"<p>No verified redemptions recorded yet.</p>"}</div>
 <div class="sub-filter"><button type="button" data-campaign-sync ${data.appleSyncConfigured?"":"disabled"}>Recover offer redemptions from Apple</button></div>
 <p data-campaign-result role="status"></p>${data.appleSyncConfigured?"":"<p>App Store Server API key setup required for history recovery. Verified live notifications still count.</p>"}</section>`;
}
export function renderSubscriptions(root,api){
 root.innerHTML=`<section class="subs">
 <header><div><small>LEVEL UP PRO · APPLE</small><h2>Subscriptions</h2></div>
 <button data-sync>Refresh</button></header>
 <label class="sub-switch"><input type="checkbox" data-sandbox> Show TestFlight sandbox only</label>
 <p role="status"></p><div data-results></div></section>`;
 const q=s=>root.querySelector(s),box=q("[data-results]"),notice=q("[role=status]");
 let ticket=0;
 const syncState={false:{},true:{}};
 async function load(){
  const id=++ticket, sandbox=q("[data-sandbox]").checked;
  box.replaceChildren();notice.textContent="Loading subscriptions…";
  try{
   const data=await api("/v1/admin/subscriptions"+(sandbox?"?sandbox=1":""));
   if(ticket!==id||!box.isConnected)return;
   const {people,amounts,asOf}=data;
   const paid=people.filter(p=>p.status==="Paid");
   const trials=people.filter(p=>p.status==="Trial");
   notice.textContent=(sandbox?"Test purchases only. No revenue recorded. ":"Live App Store · ")+date(asOf,true)+" Atlantic";
   const current=key(asOf);
   const periods=["All time",...new Set([current,...amounts.map(a=>a.period).filter(s=>s!=="All time").sort().reverse()])];
   box.innerHTML=`<div class="sub-stats">${stat(sandbox?"Active test plans":"Active paid",paid.length)}${stat("Active trials",people.filter(p=>p.status==="Trial").length)}${stat("Monthly paid",paid.filter(p=>p.plan==="monthly").length)}${stat("Annual paid",paid.filter(p=>p.plan==="annual").length)}</div>
   ${campaignSection(data,sandbox)}
   <section class="sub-trial"><header><h3>Trial renewal &amp; early cancellations</h3></header>
   ${data.trialRenewalTracking?'<div class="sub-stats">'+stat("Active trials · renewal off",trials.filter(nonrenewing).length)+stat("Recorded cancellations within 24h",people.filter(early).length)+stat("Active trials · renewal on",trials.filter(p=>p.trialRenewal?.autoRenew===true).length)+stat("Active trials · renewal unknown",trials.filter(p=>p.trialRenewal?.autoRenew==null).length)+'</div>':'<p>Trial renewal tracking not available yet.</p>'}
   <p>Early cancellation means Apple reported auto-renewal disabled within 24 hours of trial start. Trial access remains active until expiry. Earlier events may be unavailable, and unknown renewal status is not counted as a cancellation. A later re-enable is shown in payment history. Counts reflect recorded Apple notifications, not a complete historical backfill.</p>
   <div class="sub-filter"><button type="button" data-apple-current ${data.appleSyncConfigured?"":"disabled"}>Check renewal status with Apple</button><button type="button" data-apple-history ${data.appleSyncConfigured?"":"disabled"}>Recover cancellation history</button></div>
   <p data-apple-result role="status"></p>${data.appleSyncConfigured?"<p>On-demand sync only. Current statuses do not establish the cancellation date; history recovers signed cancellation events where available.</p>":"<p>Apple Server API key setup required. Live notifications remain active.</p>"}</section>
   ${sandbox?"":`<section class="sub-money"><header><h3>Gross sales</h3><select aria-label="Revenue period" data-period>${periods.map(s=>`<option value="${s}">${month(s)}</option>`).join("")}</select></header>
   <div data-amounts></div><p>Estimated from verified Apple charges before fees or taxes. Refunds are shown separately in the month issued. Each currency is counted separately.</p>
   ${data.missing?`<p>${data.missing} unpriced transactions excluded.</p>`:""}</section>
   <p>${data.founders} founding members · Cutoff ${date(data.cutoff,true)} Atlantic. Complimentary access and trials generate no sales.</p>`}
   ${sandbox?"":`<section class="sub-money"><header><h3>Grant lifetime Pro</h3></header><p>Grant an existing account or reserve lifetime access before signup. Pending grants activate on verified Google or Apple sign-in with the same email. For email/password or Apple Hide My Email, verify the recipient and grant their actual account manually. No Apple billing changes.</p><form data-lifetime><div class="sub-filter"><input type="email" name="email" placeholder="Recipient email" aria-label="Account email" required maxlength="254"><button type="submit">Grant lifetime Pro</button></div><label><input type="checkbox" name="sendInvitation" checked> Send branded invitation email</label><p data-grant-result role="status"></p></form><button type="button" data-test-invite>Send test email to myself</button><p data-test-result role="status"></p><h3>Reserved lifetime access</h3><div data-reservations></div></section>`}
   ${sandbox?"":referralSection(data)}
   <header><h3>Subscribers</h3><span data-count></span></header>
   <div class="sub-filter"><input type="search" aria-label="Search subscribers" placeholder="Search name or email">
   <select aria-label="Filter subscriptions" data-status><option>All statuses</option>${["Paid","Trial","Canceled within 24h","Trial · renewal off","Trial · renewal unknown","Expired","Revoked","Free offer","Unconfirmed"].map(s=>"<option>"+s+"</option>").join("")}</select></div>
   <p>Open a subscriber for payment history. Period end shows when access is due to expire. All dates are Atlantic time.</p>
   <div data-people></div><button data-more hidden>Show more</button>`;
   const sync=syncState[sandbox],currentButton=q("[data-apple-current]"),historyButton=q("[data-apple-history]"),syncNotice=q("[data-apple-result]");
   if(sync.after)currentButton.textContent="Continue checking renewal status";
   if(sync.history?.paginationToken)historyButton.textContent="Continue recovering history";
   syncNotice.textContent=sync.message||"";
   async function appleSync(kind){
    if(sync.busy)return;
    sync.busy=true;currentButton.disabled=historyButton.disabled=true;
    q("[data-sync]").disabled=true;q("[data-sandbox]").disabled=true;
    syncNotice.textContent=kind==="current"?"Checking active trials with Apple…":"Recovering verified Apple cancellation events…";
    try{
     const body={kind,sandbox,...(kind==="current"?{after:sync.after||""}:sync.history||{})};
     const result=await api("/v1/admin/subscriptions/apple-sync",{method:"POST",body});
     if(kind==="current"){
      sync.after=result.nextAfter||null;
      sync.message="Current status: "+result.checked+" checked, "+result.updated+" verified updates, "+result.unavailable+" unavailable."+ (sync.after?" Continue to check the next batch.":"");
     }else{
      sync.history=result.nextToken?{startDate:result.startDate,endDate:result.endDate,paginationToken:result.nextToken}:null;
      sync.message="Cancellation history: "+result.checked+" verified trial events, "+result.updated+" matched records, "+result.unavailable+" unavailable or unmatched."+ (sync.history?" Continue to recover the next page.":" History sync complete.");
     }
     if(ticket===id)await load();
    }catch(e){
     sync.message=e.message||"Apple sync failed.";
     if(ticket===id)syncNotice.textContent=sync.message;
    }finally{
     sync.busy=false;
     if(box.isConnected){q("[data-sync]").disabled=false;q("[data-sandbox]").disabled=false;const a=q("[data-apple-current]"),b=q("[data-apple-history]");if(a&&b&&data.appleSyncConfigured){a.disabled=b.disabled=false;}}
    }
   }
   currentButton.onclick=()=>appleSync("current");historyButton.onclick=()=>appleSync("history");
   const campaignButton=q("[data-campaign-sync]"),campaignNotice=q("[data-campaign-result]");
   if(campaignButton){
    if(sync.campaign)campaignButton.textContent="Continue recovering offer redemptions";
    campaignNotice.textContent=sync.campaignMessage||"";
    campaignButton.onclick=async()=>{
     if(sync.busy)return;
     sync.busy=true;campaignButton.disabled=currentButton.disabled=historyButton.disabled=true;
     q("[data-sync]").disabled=q("[data-sandbox]").disabled=true;
     campaignNotice.textContent="Recovering verified Apple offer redemptions…";
     try{
      const result=await api("/v1/admin/subscriptions/apple-sync",{method:"POST",body:{kind:"campaign",sandbox,...(sync.campaign||{})}});
      sync.campaign=result.nextPhase?{startDate:result.startDate,endDate:result.endDate,paginationToken:result.nextToken||"",campaignPhase:result.nextPhase}:null;
      sync.campaignMessage=result.updated+" newly recorded · "+result.checked+" matching verified events · "+result.unavailable+" unavailable."+ (sync.campaign?" Continue for the next page.":" History page complete.");
      if(ticket===id)await load();
     }catch(e){sync.campaignMessage=e.message||"Offer history recovery failed.";if(ticket===id)campaignNotice.textContent=sync.campaignMessage;}
     finally{sync.busy=false;if(box.isConnected){q("[data-sync]").disabled=q("[data-sandbox]").disabled=false;for(const selector of ["[data-campaign-sync]","[data-apple-current]","[data-apple-history]"]){const btn=q(selector);if(btn&&data.appleSyncConfigured)btn.disabled=false;}}}
    };
   }
   if(!sandbox){
    const form=q("[data-lifetime]");
    async function reservations(){
     const target=q("[data-reservations]");
     try{
      const data=await api("/v1/admin/membership/lifetime/pending");
      target.replaceChildren();
      for(const r of data.reservations){
       const row=document.createElement("p");
       row.textContent=r.email+" · "+(r.claimed_at?"Activated":r.revoked_at?"Revoked":"Pending signup")+" · "+date(r.reserved_at,true);
       if(!r.claimed_at&&!r.revoked_at){
        const button=document.createElement("button");button.textContent="Cancel reservation";
        button.onclick=async()=>{if(!window.confirm("Cancel reserved access for "+r.email+"?"))return;try{await api("/v1/admin/membership/lifetime/pending",{method:"DELETE",body:{email:r.email}});await reservations()}catch(e){notice.textContent=e.message||"Cancellation failed."}};
        row.append(" ",button);
       }
       target.append(row);
      }
      if(!data.reservations.length)target.textContent="No reserved grants.";
     }catch(e){target.textContent="Unable to load reserved grants."}
    }
    reservations();
    q("[data-test-invite]").onclick=async()=>{
     const btn=q("[data-test-invite]"),result=q("[data-test-result]");
     btn.disabled=true;result.textContent="Sending private test…";
     try{const data=await api("/v1/admin/membership/lifetime/email-test",{method:"POST",body:{}});result.textContent="Email accepted by provider for "+data.to+". Check your inbox."}
     catch(e){result.textContent=e.message||"Test email failed."}
     finally{btn.disabled=false}
    };
    form.onsubmit=async event=>{
     event.preventDefault();
     const email=form.elements.email.value.trim();
     if(!window.confirm("Grant permanent complimentary Pro to "+email+"?"))return;
     const button=form.querySelector("button"),result=q("[data-grant-result]");
     button.disabled=true;result.textContent="Granting…";
     try{
      const grant=await api("/v1/admin/membership/lifetime",{method:"POST",body:{email,sendInvitation:form.elements.sendInvitation.checked}});
      if(!grant.permanentPro&&!grant.pending)throw Error("Grant not verified.");
      result.textContent=grant.pending?"Lifetime Pro reserved for "+grant.email+". Awaiting verified sign-in.":"Lifetime Pro confirmed for "+grant.email+" ("+grant.tier+"). Refresh to update totals.";
      if(grant.delivery)result.textContent+=" "+(grant.delivery.status==="accepted"?"Invitation accepted by email provider.":"Invitation failed: "+grant.delivery.error);
      await reservations();
      form.reset();
     }catch(error){result.textContent=error.message||"Grant failed. No confirmation received."}
     finally{button.disabled=false}
    };
    const period=q("[data-period]");
    period.onchange=()=>{
     const rows=amounts.filter(a=>a.period===period.value);
     q("[data-amounts]").innerHTML=rows.length?rows.map(a=>`<div class="sub-total"><strong>${money(a.gross,a.currency)}</strong><span>Refunds ${money(a.refunds,a.currency)}</span></div>`).join(""):'<div class="sub-total"><strong>CAD 0.00</strong><span>No sales recorded</span></div>';
    };period.onchange();
   }
   let limit=30;
   const search=q("input[type=search]"),status=q("[data-status]");
   function draw(){
    const rows=people.filter(p=>(status.selectedIndex===0||p.status===status.value||(status.value==="Canceled within 24h"&&early(p))||(status.value==="Trial · renewal off"&&nonrenewing(p))||(status.value==="Trial · renewal unknown"&&p.status==="Trial"&&p.trialRenewal?.autoRenew==null))&&(p.name+" "+p.email).toLowerCase().includes(search.value.trim().toLowerCase()));
    q("[data-people]").innerHTML=rows.slice(0,limit).map(person).join("")||"<p>No matching subscriptions.</p>";
    q("[data-count]").textContent=rows.length+(rows.length===1?" account":" accounts");
    q("[data-more]").hidden=rows.length<=limit;
   }
   search.oninput=status.onchange=()=>{limit=30;draw()};
   q("[data-more]").onclick=()=>{limit+=30;draw()};draw();
  }catch{if(id===ticket)notice.textContent="Unable to load subscriptions. Refresh or sign in again."}
 }
 q("[data-sync]").onclick=q("[data-sandbox]").onchange=load;load();
}

