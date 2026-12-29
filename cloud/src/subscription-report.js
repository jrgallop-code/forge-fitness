import {accountUUID} from "./apple-account.js";
import {campaignReport} from "./apple-offer-campaign.js";

export async function recordSale(db,t,account,reversed=false){
 const trial=t.offerDiscountType==="FREE_TRIAL";
 const amount=trial?0:Number.isSafeInteger(t.price)&&t.price>=0?t.price:null;
 const currency=/^[A-Z]{3}$/.test(t.currency)?t.currency:null;
 const revoked=t.revocationDate??null;
 const fraction=t.revocationPercentage??100000;
 const refund=revoked&&amount!==null?Math.round(amount*Math.min(100000,Math.max(0,fraction))/100000):null;
 await db.prepare(`INSERT INTO subscription_sales
 (environment,transaction_id,original_id,account_token,product_id,started_ms,purchased_ms,expires_ms,signed_ms,trial,price_milli,currency,revoked_ms,refund_milli)
 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
 ON CONFLICT(environment,transaction_id) DO UPDATE SET
 started_ms=MIN(started_ms,excluded.started_ms),expires_ms=excluded.expires_ms,
 signed_ms=excluded.signed_ms,trial=excluded.trial,price_milli=COALESCE(excluded.price_milli,price_milli),
 currency=COALESCE(excluded.currency,currency),revoked_ms=excluded.revoked_ms,refund_milli=excluded.refund_milli
 WHERE account_token=excluded.account_token AND excluded.signed_ms>=signed_ms
 AND (revoked_ms IS NULL OR excluded.revoked_ms IS NOT NULL OR ?=1)`)
 .bind(t.environment,t.transactionId,t.originalTransactionId,account,t.productId,t.originalPurchaseDate??t.purchaseDate,
 t.purchaseDate,t.expiresDate,t.signedDate,Number(trial),amount,currency,revoked,refund,Number(reversed)).run();
}

// Apple signs a notification snapshot before sending it. Keep the earliest confirmed
// cancellation during the trial and the newest status, including out-of-order delivery.
export async function recordTrialRenewal(db,t,renewal,notification,now=Date.now()){
 const status=renewal?.autoRenewStatus;
 const observed=notification?.signedDate;
 const changed=notification?.notificationType==="DID_CHANGE_RENEWAL_STATUS";
 if(t.offerDiscountType!=="FREE_TRIAL" || ![0,1].includes(status) ||
    renewal.originalTransactionId!==t.originalTransactionId || renewal.environment!==t.environment ||
    !Number.isSafeInteger(observed) || observed<t.purchaseDate || observed>t.expiresDate || observed>now+300000 ||
    (!changed && notification?.notificationType!=="SUBSCRIBED") ||
    (changed && notification.subtype!==(status===0?"AUTO_RENEW_DISABLED":"AUTO_RENEW_ENABLED")))return;
 const disabled=changed&&status===0?observed:null;
 return applyTrialRenewal(db,t,status,observed,disabled);
}
// A signed current snapshot establishes the observed renewal status, never the
// time the customer opted out. Preserve any separately verified cancellation.
export async function recordTrialRenewalSnapshot(db,t,renewal,now=Date.now()){
 const observed=renewal?.signedDate;
 if(t.offerDiscountType!=="FREE_TRIAL" || ![0,1].includes(renewal?.autoRenewStatus) ||
    renewal.originalTransactionId!==t.originalTransactionId || renewal.environment!==t.environment ||
    !Number.isSafeInteger(observed) || observed<t.purchaseDate || observed>t.expiresDate || observed>now+300000 ||
    t.expiresDate<=now || t.revocationDate!=null || t.isUpgraded===true)return false;
 return applyTrialRenewal(db,t,renewal.autoRenewStatus,observed,null);
}
async function applyTrialRenewal(db,t,status,observed,disabled){
 if(typeof t.appAccountToken!=="string"||!t.appAccountToken||!t.transactionId||!t.originalTransactionId)return false;
 const result=await db.prepare(`UPDATE subscription_sales SET
 auto_renew_status=CASE WHEN renewal_observed_ms IS NULL OR ?>renewal_observed_ms THEN ? ELSE auto_renew_status END,
 renewal_observed_ms=MAX(COALESCE(renewal_observed_ms,0),?),
 trial_first_disabled_ms=CASE WHEN ? IS NULL THEN trial_first_disabled_ms
 WHEN trial_first_disabled_ms IS NULL THEN ? ELSE MIN(trial_first_disabled_ms,?) END
 WHERE environment=? AND transaction_id=? AND original_id=? AND account_token=? AND trial=1`)
 .bind(observed,status,observed,disabled,disabled,disabled,t.environment,t.transactionId,t.originalTransactionId,t.appAccountToken.toLowerCase()).run();
 return Number(result?.meta?.changes??result?.changes??0)>0;
}
const trialRenewalFields=r=>({
 autoRenew:r.auto_renew_status==null?null:r.auto_renew_status===1,
 renewalObserved:r.renewal_observed_ms??null,
 firstDisabled:r.trial_first_disabled_ms??null,
 immediate:r.trial_first_disabled_ms!=null&&r.trial_first_disabled_ms-r.purchased_ms>=0&&r.trial_first_disabled_ms-r.purchased_ms<=86400000
});

export async function referralReport(db, now=Date.now()){
 const {results:rows}=await db.prepare(`SELECT u.id,u.email,u.display_name,a.expires_at,a.lifetime,
 (SELECT MIN(granted_at) FROM growth_pro_grants g WHERE g.user_id=u.id) AS started,
 (SELECT COUNT(*) FROM growth_qualifications q WHERE q.owner_id=u.id) AS qualified,
 (SELECT code FROM growth_codes c WHERE c.owner_id=u.id AND c.kind='referral') AS code,
 (SELECT code FROM growth_attributions t WHERE t.referred_user_id=u.id AND t.kind='referral') AS redeemed_code
 FROM growth_pro_access a JOIN users u ON u.id=a.user_id`).all();
 const {results:grants}=await db.prepare("SELECT user_id,grant_key,days,granted_at FROM growth_pro_grants ORDER BY granted_at DESC").all();
 const history=new Map();
 for(const g of grants){if(!history.has(g.user_id))history.set(g.user_id,[]);history.get(g.user_id).push({kind:g.grant_key.startsWith("invite:")?"Invite":"Milestone",days:g.days,date:g.granted_at});}
 const people=rows.map(r=>{const expires=r.expires_at?Date.parse(r.expires_at.replace(" ","T")+"Z"):null;
 return {id:r.id,name:r.display_name||"Level Up member",email:r.email,active:Boolean(r.lifetime||expires>now),lifetime:Boolean(r.lifetime),expires,start:r.started,qualified:r.qualified,code:r.code,redeemedCode:r.redeemed_code,history:history.get(r.id)||[]};});
 const counts=await db.prepare(`SELECT
 (SELECT COUNT(*) FROM growth_attributions WHERE kind='referral') AS signups,
 (SELECT COUNT(*) FROM growth_qualifications) AS qualified,
 (SELECT COUNT(*) FROM growth_pro_grants) AS grants`).first();
 return {people,...counts,active:people.filter(p=>p.active).length,lifetime:people.filter(p=>p.lifetime).length,expired:people.filter(p=>!p.active).length};
}

export async function subscriptionReport(db,sandbox=false){
 const env=sandbox?"Sandbox":"Production";
 const {results:rows}=await db.prepare(`SELECT m.account_token,m.product_id,m.purchased_ms,m.expires_ms,m.revoked,
 s.trial,s.price_milli,s.currency,s.auto_renew_status,s.renewal_observed_ms,s.trial_first_disabled_ms
 FROM apple_memberships m LEFT JOIN subscription_sales s ON s.environment=m.environment AND s.transaction_id=m.transaction_id
 WHERE m.environment=? ORDER BY m.purchased_ms DESC`).bind(env).all();
 const {results:sales}=await db.prepare(`SELECT account_token,product_id,started_ms,purchased_ms,expires_ms,trial,price_milli,currency,refund_milli,revoked_ms,auto_renew_status,renewal_observed_ms,trial_first_disabled_ms
 FROM subscription_sales WHERE environment=? ORDER BY purchased_ms DESC`).bind(env).all();
 const policy=await db.prepare("SELECT founding_cutoff_utc,(SELECT COUNT(*) FROM membership_entitlements WHERE tier='founder') AS founders FROM membership_policy WHERE id=1").first();
 const people=new Map();
 const accountDirectory=new Map();
 const now=Date.now();
 for(const r of rows){
  const current=people.get(r.account_token);
  const active=!r.revoked&&r.expires_ms>now;
  if(current&&(!active||current.active))continue;
  const status=r.revoked?"Revoked":!active?"Expired":r.trial?"Trial":r.price_milli>0?"Paid":r.price_milli===0?"Free offer":"Unconfirmed";
  people.set(r.account_token,{name:"Unlinked account",email:"",status,active,plan:r.product_id.split(".").pop(),latest:r.purchased_ms,expires:r.expires_ms,trialRenewal:r.trial?trialRenewalFields(r):null,history:[]});
 }
 if(people.size){
  const {results:users}=await db.prepare("SELECT id,email,display_name FROM users").all();
  for(let i=0;i<users.length;i+=50)await Promise.all(users.slice(i,i+50).map(async u=>{
   const token=await accountUUID(u.id);
   const person=people.get(token);
   if(person){person.name=u.display_name||"Level Up member";person.email=u.email;accountDirectory.set(token,{id:u.id,name:person.name,email:u.email||""});}
  }));
 }
 const amounts=new Map();
 const monthKey=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Halifax",year:"numeric",month:"2-digit"});
 let missing=0;
 function add(date,currency,amount,kind){
  if(!amount||!currency||sandbox)return;
  const month=monthKey.format(date);
  for(const period of ["All time",month]){
   const key=period+currency;
   if(!amounts.has(key))amounts.set(key,{period,currency,gross:0,refunds:0});
   amounts.get(key)[kind]+=amount;
  }
 }
 for(const s of sales){
  const p=people.get(s.account_token);
  if(p){
   p.start=Math.min(p.start??Infinity,s.started_ms);
   if(s.price_milli>0)p.firstPaid=s.purchased_ms;
   p.history.push({date:s.purchased_ms,plan:s.product_id.split(".").pop(),trial:!!s.trial,amount:s.price_milli,currency:s.currency,refund:s.refund_milli,refundDate:s.revoked_ms,trialRenewal:s.trial?trialRenewalFields(s):null});
  }
  if(!sandbox&&(s.price_milli===null||(s.price_milli>0&&!s.currency)))missing++;
  add(s.purchased_ms,s.currency,s.price_milli,"gross");
  add(s.revoked_ms,s.currency,s.refund_milli,"refunds");
 }
 const referrals=sandbox?null:await referralReport(db,now);
 let activePro=null, complimentary=0;
 if(!sandbox){
  const {results:entitlements}=await db.prepare("SELECT user_id,tier FROM membership_entitlements WHERE tier IN ('founder','complimentary')").all();
  complimentary=entitlements.filter(e=>e.tier==="complimentary").length;
  const tokens=new Set([...people.entries()].filter(([,p])=>p.active).map(([token])=>token));
  const ids=new Set([...entitlements.map(e=>e.user_id),...referrals.people.filter(p=>p.active).map(p=>p.id)]);
  for(const id of ids)tokens.add(await accountUUID(id));
  activePro=tokens.size;
 }
 const campaign=await campaignReport(db,env,{accountDirectory});
 return {campaign,trialRenewalTracking:true,referrals,activePro,complimentary,sandbox,asOf:now,founders:policy?.founders??0,cutoff:policy?.founding_cutoff_utc,
  people:[...people.values()],amounts:[...amounts.values()],missing};
}
