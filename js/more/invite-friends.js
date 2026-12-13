const rewards=[[3,"3 months of Pro"],[10,"1 year of Pro"],[25,"Lifetime Pro"]];
export function renderInviteFriends(){
return `<section class="invite-friends-page" style="max-width:560px;margin:auto;color:var(--text);text-align:center;padding:12px 0 28px">
<header style="display:flex;justify-content:space-between"><button class="secondary-btn" data-invite-back type="button" aria-label="Back" style="border-radius:50%;width:46px;height:46px">‹</button><button class="secondary-btn" data-invite-info type="button" aria-label="Referral information" style="border-radius:50%;width:46px;height:46px">ⓘ</button></header>
<div style="margin:36px auto 24px;width:72%;aspect-ratio:1.6;border-radius:18px;background:linear-gradient(115deg,#b98a35,#ffe2a0 40%,#a77730);border:2px solid #d5aa55;box-shadow:inset 0 0 0 4px #ffffff22;color:#291d0d;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font-size:clamp(24px,7vw,42px);font-weight:900;font-style:italic">LEVEL UP</span><span style="letter-spacing:8px;font-weight:800">PRO</span></div>
<h2 style="font-size:clamp(24px,6vw,34px);line-height:1.2;margin:16px 0">Give one month of Pro for free</h2>
<p style="color:var(--muted);line-height:1.6;margin:16px 8px 24px">Friends you invite will get 30 days of Level Up Pro. Keep inviting to work toward Lifetime Pro.</p>
<button type="button" disabled style="width:100%;border:0;border-radius:999px;padding:16px;background:var(--text);color:var(--bg);font-size:18px;font-weight:700;opacity:.65">↗ Share invite</button>
<p role="status" style="font-size:13px;color:var(--muted)">Coming soon · Invitations and rewards are not active yet.</p>
<section style="background:var(--card);border-radius:20px;padding:22px 12px;margin-top:32px">
<h3 style="margin:0 0 20px">Qualified referrals</h3><p style="color:var(--muted)">Tracking not yet available</p>
<div style="display:flex;justify-content:space-around;background:var(--surface);border-radius:999px;padding:12px;color:#d5aa55"><span>◯</span><span>🔒</span><span>🔒</span></div>
<div style="display:flex;justify-content:space-around;color:var(--muted);padding:8px 0 18px"><span>3</span><span>10</span><span>25</span></div>
<div aria-label="Reward milestones" style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 12px">${rewards.map(([n,label],i)=>`<article style="box-sizing:border-box;flex:0 0 88%;scroll-snap-align:center;border:2px solid ${i===0?"#d5aa55":"var(--line)"};border-radius:18px;padding:28px 10px"><p style="color:#c59b42">${i===0?"First reward":"Future reward"}</p><h3>${label}</h3><p style="color:var(--muted)">After ${n} qualified referrals</p></article>`).join("")}</div></section>
<button type="button" disabled class="secondary-btn" style="margin-top:18px">Redeem invitation code · Coming soon</button>
<details data-invite-terms style="text-align:left;margin:20px 8px;color:var(--muted)"><summary>Referral information</summary><p>Planned eligibility: new accounts only, one referrer per account, no self-referrals, and three distinct completed workouts. Rewards and subscription handling are subject to final launch terms. No rewards are currently granted.</p></details></section>`;
}
export function initializeInviteFriends({onBack}={}){
 document.querySelector("[data-invite-back]")?.addEventListener("click",()=>onBack?.());
 document.querySelector("[data-invite-info]")?.addEventListener("click",()=>{const terms=document.querySelector("[data-invite-terms]");if(terms){terms.open=true;terms.scrollIntoView({block:"nearest"});}});
}
