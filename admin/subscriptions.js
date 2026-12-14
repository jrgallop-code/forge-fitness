const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const timeZone="America/Halifax";
const date=(n,full=false)=>n?new Date(n).toLocaleString("en-CA",{timeZone,dateStyle:"medium",...(full?{timeStyle:"short"}:{})}):"—";
const money=(n,c)=>n==null||!c?"Unpriced":new Intl.NumberFormat("en-CA",{style:"currency",currency:c,currencyDisplay:"code"}).format(n/1000);
const key=n=>new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit"}).format(n);
const month=s=>s==="All time"?s:new Date(s+"-15T12:00:00Z").toLocaleDateString("en-CA",{year:"numeric",month:"long",timeZone});
const stat=(label,value)=>`<div><small>${label}</small><b>${value}</b></div>`;
function person(p){
 const rows=p.history.map(x=>`<li><span>${date(x.date,true)} · ${esc(x.plan)}</span><b>${x.trial?"Free trial":money(x.amount,x.currency)}</b></li>`+
  (x.refundDate?`<li><span>${date(x.refundDate,true)} · Refund</span><b>−${money(x.refund,x.currency)}</b></li>`:"")).join("");
 return `<details><summary><div><strong>${esc(p.name)}</strong><small>${esc(p.email)}</small></div>
 <div><span class="sub-tag ${p.active?"sub-active":""}">${esc(p.status)}</span> ${esc(p.plan)}</div>
 <div><small>Started</small>${date(p.start)}</div><div><small>Latest period</small>${date(p.latest)}</div>
 <div><small>Period end</small>${date(p.expires)}</div></summary>
 <div class="sub-history">First paid · ${date(p.firstPaid,true)}<ul>${rows}</ul></div></details>`;
}
export function renderSubscriptions(root,api){
 root.innerHTML=`<section class="subs">
 <header><div><small>LEVEL UP PRO · APPLE</small><h2>Subscriptions</h2></div>
 <button data-sync>Refresh</button></header>
 <label class="sub-switch"><input type="checkbox" data-sandbox> Show TestFlight sandbox only</label>
 <p role="status"></p><div data-results></div></section>`;
 const q=s=>root.querySelector(s),box=q("[data-results]"),notice=q("[role=status]");
 let ticket=0;
 async function load(){
  const id=++ticket, sandbox=q("[data-sandbox]").checked;
  box.replaceChildren();notice.textContent="Loading subscriptions…";
  try{
   const data=await api("/v1/admin/subscriptions"+(sandbox?"?sandbox=1":""));
   if(ticket!==id||!box.isConnected)return;
   const {people,amounts,asOf}=data;
   const paid=people.filter(p=>p.status==="Paid");
   notice.textContent=(sandbox?"Test purchases only. No revenue recorded. ":"Live App Store · ")+date(asOf,true)+" Atlantic";
   const current=key(asOf);
   const periods=["All time",...new Set([current,...amounts.map(a=>a.period).filter(s=>s!=="All time").sort().reverse()])];
   box.innerHTML=`<div class="sub-stats">${stat(sandbox?"Active test plans":"Active paid",paid.length)}${stat("Active trials",people.filter(p=>p.status==="Trial").length)}${stat("Monthly paid",paid.filter(p=>p.plan==="monthly").length)}${stat("Annual paid",paid.filter(p=>p.plan==="annual").length)}</div>
   ${sandbox?"":`<section class="sub-money"><header><h3>Gross sales</h3><select aria-label="Revenue period" data-period>${periods.map(s=>`<option value="${s}">${month(s)}</option>`).join("")}</select></header>
   <div data-amounts></div><p>Estimated from verified Apple charges before fees or taxes. Refunds are shown separately in the month issued. Each currency is counted separately.</p>
   ${data.missing?`<p>${data.missing} unpriced transactions excluded.</p>`:""}</section>
   <p>${data.founders} founding members · Cutoff ${date(data.cutoff,true)} Atlantic. Complimentary access and trials generate no sales.</p>`}
   <header><h3>Subscribers</h3><span data-count></span></header>
   <div class="sub-filter"><input type="search" aria-label="Search subscribers" placeholder="Search name or email">
   <select aria-label="Filter subscriptions" data-status><option>All statuses</option>${["Paid","Trial","Expired","Revoked","Free offer","Unconfirmed"].map(s=>"<option>"+s+"</option>").join("")}</select></div>
   <p>Open a subscriber for payment history. Period end shows when access is due to expire. All dates are Atlantic time.</p>
   <div data-people></div><button data-more hidden>Show more</button>`;
   if(!sandbox){
    const period=q("[data-period]");
    period.onchange=()=>{
     const rows=amounts.filter(a=>a.period===period.value);
     q("[data-amounts]").innerHTML=rows.length?rows.map(a=>`<div class="sub-total"><strong>${money(a.gross,a.currency)}</strong><span>Refunds ${money(a.refunds,a.currency)}</span></div>`).join(""):'<div class="sub-total"><strong>CAD 0.00</strong><span>No sales recorded</span></div>';
    };period.onchange();
   }
   let limit=30;
   const search=q("input[type=search]"),status=q("[data-status]");
   function draw(){
    const rows=people.filter(p=>(status.selectedIndex===0||p.status===status.value)&&(p.name+" "+p.email).toLowerCase().includes(search.value.trim().toLowerCase()));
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
