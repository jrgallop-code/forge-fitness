const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=n=>new Date(n).toLocaleString("en-CA",{timeZone:"America/Halifax",dateStyle:"medium",timeStyle:"short"});
const count=n=>Number(n).toLocaleString("en-CA");
const stat=(label,n)=>`<div><span>${label}</span><strong>${count(n)}</strong></div>`;
export function renderPromoRedemptions(c){
 if(!Array.isArray(c?.redemptions))return '<p>Account attribution is not available yet. Refresh after the server update.</p>';
 const rows=c.redemptions.map(r=>`<li><div><strong>${esc(r.user?.name||"Not linked to a Level Up account")}</strong><small>${r.user?esc(r.user.email||"Account ID: "+r.user.id):"Apple-verified redemption · account not matched"}</small></div><time datetime="${new Date(r.redeemedAt).toISOString()}">${esc(date(r.redeemedAt))}</time></li>`).join("");
 return `<div class="promo-redemptions"><div class="promo-redemption-stats">${stat("Identified users",c.linkedUsers)}${stat("Linked redemptions",c.linkedRedemptions)}${stat("Unlinked redemptions",c.unlinkedRedemptions)}</div>
 <p>Only Apple-verified LEVELUP30 offer redemptions appear here. The list includes the entire campaign, regardless of the selected analytics date range. Atlantic time.</p>
 <h4>Who redeemed the offer</h4>${rows?`<ul class="promo-redemption-list" tabindex="0" aria-label="Verified promo redemptions">${rows}</ul>`:'<p>No verified redemptions recorded yet.</p>'}
 ${c.unlinkedRedemptions?'<p>Unlinked redemptions are counted; names appear when the subscription is matched to a Level Up account.</p>':""}</div>`;
}
export function renderPromoCampaign(c){
 return `<section class="admin-analytics-card admin-analytics-wide"><div class="admin-analytics-card-head"><div><h3>30-day promo · LEVELUP30</h3><p>${c?.recorded==null?"Awaiting verified campaign data":count(c.recorded)+" verified redemptions · "+count(c.limit)+" code limit"}</p></div><a href="?subscriptions">Subscriptions &amp; Apple recovery</a></div>${renderPromoRedemptions(c)}</section>`;
}
