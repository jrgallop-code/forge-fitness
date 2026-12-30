const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=n=>new Date(n).toLocaleString("en-CA",{timeZone:"America/Halifax",dateStyle:"medium",timeStyle:"short"});
const count=n=>Number(n).toLocaleString("en-CA");
const stat=(label,n)=>`<div><span>${label}</span><strong>${count(n)}</strong></div>`;
export function renderPromoRedemptions(c){
 if(!Array.isArray(c?.redemptions))return '<p>Account attribution is not available yet. Refresh after the server update.</p>';
 const rows=c.redemptions.map(r=>`<li><div><strong>${esc(r.user?.name||"Not linked to a Level Up account")}</strong><small>${r.user?esc(r.user.email||"Account ID: "+r.user.id):"Apple-verified redemption · account not matched"}</small></div><time datetime="${new Date(r.redeemedAt).toISOString()}">${esc(date(r.redeemedAt))}</time></li>`).join("");
 return `<div class="promo-redemptions"><div class="promo-redemption-stats">${stat("Identified users",c.linkedUsers)}${stat("Linked redemptions",c.linkedRedemptions)}${stat("Unlinked redemptions",c.unlinkedRedemptions)}</div>
 <p>Only Apple-verified campaign redemptions appear here. The list includes the entire campaign, regardless of the selected analytics date range. Atlantic time.</p>
 <h4>Who redeemed the offer</h4>${rows?`<ul class="promo-redemption-list" tabindex="0" aria-label="Verified promo redemptions">${rows}</ul>`:'<p>No verified redemptions recorded yet.</p>'}
 ${c.unlinkedRedemptions?'<p>Unlinked redemptions are counted; names appear when the subscription is matched to a Level Up account.</p>':""}</div>`;
}
export function renderPromoCampaign(c){
 return `<section class="admin-analytics-card admin-analytics-wide"><div class="admin-analytics-card-head"><div><h3>30-day promo · LEVELUP30</h3><p>${c?.recorded==null?"Awaiting verified campaign data":count(c.reconciliation?.confirmedMinimum??c.recorded)+" confirmed minimum redemptions"}</p></div><a href="?subscriptions">Subscriptions &amp; Apple recovery</a></div>${renderOfferReconciliation(c)}${renderOfferConfig(c)}${renderPromoRedemptions(c)}</section>`;
}


export function renderOfferReconciliation(c){
 const r=c?.reconciliation;
 if(!r)return "";
 const display=n=>n==null?"Not available":count(n);
 const labels={missing_vendor:"Apple vendor number required",missing_credentials:"Apple reporting credentials missing",permission_required:"Apple reporting permission required",awaiting_reports:"Waiting for Apple reports",sync_error:"Report sync failed; retry scheduled",ready:"Apple reports synced"};
 const days=r.days.filter(d=>d.live>0||d.official!==null);
 return `<div class="promo-redemptions">
 <h4>Campaign redemption reconciliation</h4>
 <div class="promo-redemption-stats"><div><span>Confirmed minimum</span><strong>${display(r.confirmedMinimum)}</strong></div><div><span>Verified live events</span><strong>${display(r.live)}</strong></div><div><span>Apple daily reports</span><strong>${display(r.official)}</strong></div></div>
 <p>Live events and Apple's aggregate reports overlap; they are not added together. Apple can report a redemption before an account is linked. Daily reports can lag and do not identify people.</p>
 <h4>Redemptions by code · Apple reports</h4>
 <div class="promo-redemption-stats"><div><span>LEVELUP30 · shared / legacy</span><strong>${display(r.codes?.LEVELUP30)}</strong></div><div><span>LEVELUPADS30 · Meta-only</span><strong>${display(r.codes?.LEVELUPADS30)}</strong></div>${r.codes?.OTHER?stat("Other codes",r.codes.OTHER):""}</div>
 <p>${esc(labels[r.state]||"Awaiting Apple report setup")} · ${count(r.availableDays)} report days received · ${count(r.unavailableDays)} past days without a report. ${r.latestReport?"Latest: "+esc(r.latestReport)+". ":""}No report does not mean zero redemptions.</p>
 ${r.checkedAt?"<p>Last checked: "+esc(date(Date.parse(r.checkedAt)))+"</p>":""}
 ${days.length?`<details><summary>Daily reconciliation · Pacific time</summary><ul class="promo-redemption-list">${days.map(d=>`<li><div><strong>${esc(d.day)}</strong><small>Live: ${count(d.live)} · Apple: ${display(d.official)}</small></div></li>`).join("")}</ul></details>`:""}
 </div>`;
}
export function renderOfferConfig(c){
 const r=c?.reconciliation;if(!r)return "";
 if(r.vendorConfigured&&r.state!=="missing_vendor")return "";
 return `<form data-offer-report-config class="promo-redemptions"><h4>Connect Apple Sales and Trends</h4><p>Enter the vendor number from <a href="https://appstoreconnect.apple.com/sales" target="_blank" rel="noopener">App Store Connect · Sales and Trends</a>. The number stays on the server; automatic report sync runs twice daily.</p><label>Vendor number <input name="vendorNumber" inputmode="numeric" autocomplete="off" pattern="[0-9]{5,20}" required></label> <button type="submit" class="owner-primary">Save</button><p data-offer-config-status role="status"></p></form>`;
}
