const rewards=[[3,"30 days of Pro"],[10,"1 year of Pro"],[25,"Lifetime Pro"]];
export function renderInviteFriends(){
return `<section class="invite-friends-page" style="max-width:560px;margin:auto;color:var(--text);text-align:center;padding:12px 0 28px">
<header style="display:flex;justify-content:space-between"><button class="secondary-btn" data-invite-back type="button" aria-label="Back" style="border-radius:50%;width:46px;height:46px">‹</button><button class="secondary-btn" data-invite-info type="button" aria-label="Referral information" style="border-radius:50%;width:46px;height:46px">ⓘ</button></header>
<div style="margin:36px auto 24px;width:72%;aspect-ratio:1.6;border-radius:18px;background:linear-gradient(115deg,#b98a35,#ffe2a0 40%,#a77730);border:2px solid #d5aa55;box-shadow:inset 0 0 0 4px #ffffff22;color:#291d0d;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font-size:clamp(24px,7vw,42px);font-weight:900;font-style:italic">LEVEL UP</span><span style="letter-spacing:8px;font-weight:800">PRO</span></div>
<h2 style="font-size:clamp(24px,6vw,34px);line-height:1.2;margin:16px 0">Give one month of Pro for free</h2>
<p style="color:var(--muted);line-height:1.6;margin:16px 8px 24px">Friends you invite will be eligible for 30 days of Level Up Pro when rewards launch. Keep inviting to work toward Lifetime Pro.</p>
<button type="button" data-invite-share disabled style="width:100%;border:0;border-radius:999px;padding:16px;background:var(--text);color:var(--bg);font-size:18px;font-weight:700;opacity:.65">↗ Share invite</button>
<button type="button" data-invite-copy disabled class="secondary-btn" style="margin-top:10px">Copy my referral code</button><p data-invite-live-status role="status" style="font-size:13px;color:var(--muted)">Checking referral availability…</p>
<section style="background:var(--card);border-radius:20px;padding:22px 12px;margin-top:32px">
<h3 style="margin:0 0 20px">Qualified referrals</h3><p style="color:var(--muted)">Tracking not yet available</p>
<div style="display:flex;justify-content:space-around;background:var(--surface);border-radius:999px;padding:12px;color:#d5aa55"><span data-milestone-lock="3" aria-label="Locked">🔒</span><span data-milestone-lock="10" aria-label="Locked">🔒</span><span data-milestone-lock="25" aria-label="Locked">🔒</span></div>
<div style="display:flex;justify-content:space-around;color:var(--muted);padding:8px 0 18px"><span>3</span><span>10</span><span>25</span></div>
<div aria-label="Reward milestones" style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 12px">${rewards.map(([n,label],i)=>`<article style="box-sizing:border-box;flex:0 0 88%;scroll-snap-align:center;border:2px solid ${i===0?"#d5aa55":"var(--line)"};border-radius:18px;padding:28px 10px"><p style="color:#c59b42">${i===0?"First reward":"Future reward"}</p><h3>${label}</h3><p style="color:var(--muted)">After ${n} qualified referrals</p></article>`).join("")}</div></section>
<form data-invite-redeem style="margin-top:18px"><label>Referral code <input name="code" maxlength="32" required autocomplete="off" autocapitalize="characters" style="width:100%"></label><button type="submit" disabled class="secondary-btn">Redeem invitation code</button></form><p data-invite-redeem-status role="status"></p>
<details data-invite-simulator style="margin:20px 8px;text-align:left"><summary>Referral simulator (test only)</summary><p>No real referrals or rewards are created.</p><label for="invite-test-count">Simulated qualified referrals</label><input id="invite-test-count" type="range" min="0" max="25" value="0" style="width:100%"><output id="invite-test-value">0</output><div style="display:flex;gap:8px;margin:12px 0"><button type="button" class="secondary-btn" data-invite-add>+1 referral</button><button type="button" class="secondary-btn" data-invite-reset>Reset</button></div><p data-invite-test-result role="status">Select a count to test staging.</p></details><details data-invite-terms style="text-align:left;margin:20px 8px;color:var(--muted)"><summary>Referral information</summary><p>Planned eligibility: new accounts only, one referrer per account, no self-referrals, and successful referral redemption; no workouts required. Rewards and subscription handling are subject to final launch terms. No rewards are currently granted.</p></details></section>`;
}
export function initializeInviteFriends({onBack}={}){
 const root=document.querySelector(".invite-friends-page");
 const slider=root?.querySelector("#invite-test-count"), output=root?.querySelector("#invite-test-value"), result=root?.querySelector("[data-invite-test-result]");
 const live=root?.querySelector("[data-invite-live-status]"), share=root?.querySelector("[data-invite-share]"), form=root?.querySelector("[data-invite-redeem]"), redeem=form?.querySelector("button"), redeemStatus=root?.querySelector("[data-invite-redeem-status]");
 let personalCode=null;
 async function referralApi(path,body){
 const session=JSON.parse(localStorage.getItem("level_up_cloud_session")||"null");
 if(!session?.token)throw Error("Sign in to use referrals.");
 const url="https://api.leveluphypertrophy.com/v1/growth/"+path;
 const headers={"Authorization":"Bearer "+session.token,"Content-Type":"application/json"};
 let status,data;
 if(window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.CapacitorHttp){
 const response=await window.Capacitor.Plugins.CapacitorHttp.request({url,method:body?"POST":"GET",headers,data:body,connectTimeout:8000,readTimeout:8000});status=response.status;data=typeof response.data==="string"?JSON.parse(response.data):response.data;
 }else{const response=await fetch(url,{method:body?"POST":"GET",headers,body:body?JSON.stringify(body):undefined,cache:"no-store",redirect:"error"});status=response.status;data=await response.json().catch(()=>({}));}
 if(status<200||status>=300)throw Error(status===409?"Code unavailable or account ineligible.":status===401?"Sign in again to use referrals.":"Referral service unavailable (HTTP "+status+").");
 return data;
 }
 async function loadLive(){
 try{
 const data=await referralApi("referral");
 if(!root.isConnected)return;
 if(!/^[A-Z0-9-]{6,32}$/.test(data.code||""))throw Error("Referral service not available yet.");
 const count=Number(data.qualifiedReferrals);
 if(Number.isSafeInteger(count)&&count>=0){
 root.querySelector("section h3").textContent=count+" qualified referrals";
 root.querySelector("section h3 + p").textContent="Complete "+Math.max(0,25-count)+" more qualified referrals for Lifetime Pro.";
 root.querySelectorAll("[data-milestone-lock]").forEach(icon=>{const unlocked=count>=Number(icon.dataset.milestoneLock);icon.textContent=unlocked?"🔓":"🔒";icon.setAttribute("aria-label",unlocked?"Milestone reached; reward pending":"Locked");});
 }
 personalCode=data.code;root.querySelector("[data-invite-copy]").disabled=false;live.textContent="Your referral code: "+personalCode;share.disabled=false;share.style.opacity="1";redeem.disabled=false;
 }catch(e){if(root.isConnected)live.textContent=e.message;}
 }
 root?.querySelector("[data-invite-copy]")?.addEventListener("click",async()=>{if(!personalCode)return;try{await navigator.clipboard.writeText(personalCode);live.textContent="Code copied: "+personalCode;}catch{live.textContent="Your referral code: "+personalCode;}});
 share?.addEventListener("click",async()=>{if(!personalCode)return;const text="Join me on Level Up: https://leveluphypertrophy.com/invite.html?code="+encodeURIComponent(personalCode);try{if(navigator.share)await navigator.share({text});else await navigator.clipboard.writeText(text);}catch{live.textContent="Your referral code: "+personalCode;}});
 form?.addEventListener("submit",async e=>{e.preventDefault();redeem.disabled=true;try{const data=await referralApi("referral/redeem",{code:form.elements.code.value.trim()});redeemStatus.textContent=data.accepted?(data.proGranted?"Code accepted. 30 days of Pro granted.":"Code accepted. Pro activation pending."):"Code not accepted.";}catch(e){redeemStatus.textContent=e.message;}finally{redeem.disabled=false;}});
 if(root)loadLive();
 let requestId=0;
 async function simulate(){
 if(!slider||!output||!result)return;
 const count=Number(slider.value), id=++requestId;
 output.textContent=String(count);result.textContent="Checking staging…";
 try{
 const url="https://level-up-growth-pilot.jrgallop.workers.dev/simulate?count="+count;
 let data;
 if(window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.CapacitorHttp){
 const response=await window.Capacitor.Plugins.CapacitorHttp.get({url,connectTimeout:8000,readTimeout:8000});
 if(response.status!==200)throw Error("HTTP error");data=typeof response.data==="string"?JSON.parse(response.data):response.data;
 }else{
 const response=await fetch(url,{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error("HTTP error");data=await response.json();
 }
 if(id!==requestId||!root.isConnected)return;
 if(data.simulation!==true||data.realRewardsGranted!==false||data.qualifiedReferrals!==count||!Array.isArray(data.earned))throw Error("Invalid staging response");
 const earned=data.earned.map(m=>m.count);
 root.querySelectorAll("[data-milestone-lock]").forEach(icon=>{const unlocked=earned.includes(Number(icon.dataset.milestoneLock));icon.textContent=unlocked?"🔓":"🔒";icon.setAttribute("aria-label",unlocked?"Unlocked (test)":"Locked");icon.style.opacity=unlocked?"1":".65";});
 result.textContent="Staging verified: "+(earned.includes(25)?"Lifetime Pro":earned.includes(10)?"1 year of Pro":earned.includes(3)?"3 months of Pro":"No reward yet")+". No real rewards granted.";
 root.querySelector("section h3").textContent=count+" simulated qualified referrals";
 root.querySelectorAll("[aria-label='Reward milestones'] article").forEach((card,i)=>{const unlocked=earned.includes(rewards[i][0]);card.querySelector("p").textContent=unlocked?"Unlocked (test)":data.next===rewards[i][0]?"Next reward":"Future reward";card.style.borderColor=unlocked||data.next===rewards[i][0]?"#d5aa55":"var(--line)";});
 }catch(e){if(id===requestId&&root.isConnected)result.textContent="Staging unavailable. No rewards granted. Try again.";}
 }
 slider?.addEventListener("change",simulate);
 slider?.addEventListener("input",()=>{output.textContent=slider.value;requestId++;result.textContent="Release slider to check staging.";});
 root?.querySelector("[data-invite-add]")?.addEventListener("click",()=>{slider.value=String(Math.min(25,Number(slider.value)+1));simulate();});
 root?.querySelector("[data-invite-reset]")?.addEventListener("click",()=>{slider.value="0";simulate();});
 document.querySelector("[data-invite-back]")?.addEventListener("click",()=>onBack?.());
 document.querySelector("[data-invite-info]")?.addEventListener("click",()=>{const terms=document.querySelector("[data-invite-terms]");if(terms){terms.open=true;terms.scrollIntoView({block:"nearest"});}});
}
