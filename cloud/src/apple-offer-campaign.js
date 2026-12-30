import {reconcileOffers} from "./apple-offer-report.js";
import {accountUUID} from "./apple-account.js";

// Called only after Apple's transaction signature has been verified.
export const CAMPAIGN_START=Date.UTC(2026,11,28);
const reference="New Year 2027 - LEVELUP30";
export const CAMPAIGN=Object.freeze({reference,code:"LEVELUP30",limit:500,expiration:"2027-01-31"});
const identifiers=[reference,CAMPAIGN.code,"LEVELUPADS30"];
const validId=value=>typeof value==="string"&&value.length>0&&value.length<=128;
export async function recordCampaignRedemption(db,t,now=Date.now()){
 if(t?.bundleId!=="com.leveluphypertrophy.app"||t.productId!=="levelup.pro.monthly"||
 !["Production","Sandbox"].includes(t.environment)||t.offerType!==3||
 !identifiers.includes(t.offerIdentifier)||t.offerDiscountType!=="FREE_TRIAL"||
 !validId(t.transactionId)||!validId(t.originalTransactionId)||
 !Number.isSafeInteger(t.purchaseDate)||!Number.isSafeInteger(t.signedDate)||
 t.purchaseDate<CAMPAIGN_START||t.purchaseDate>now+300000||t.signedDate>now+300000||
 t.signedDate<t.purchaseDate)return {matched:false,added:false};
 return insertRedemption(db,t,t.purchaseDate);
}
// Capture a verified offer scheduled for the next renewal as well as immediate purchases.
export async function recordCampaignNotification(db,t,renewal,payload,now=Date.now()){
 const immediate=await recordCampaignRedemption(db,t,now);
 if(immediate.matched)return immediate;
 if(payload?.notificationType!=="OFFER_REDEEMED"||payload.data?.environment!==t?.environment||t?.bundleId!=="com.leveluphypertrophy.app"||t.productId!=="levelup.pro.monthly"||!["Production","Sandbox"].includes(t.environment)||!validId(t.transactionId)||!validId(t.originalTransactionId)||renewal?.originalTransactionId!==t.originalTransactionId||renewal.environment!==t.environment||renewal.autoRenewProductId!=="levelup.pro.monthly"||renewal.offerType!==3||!identifiers.includes(renewal.offerIdentifier)||renewal.offerDiscountType!=="FREE_TRIAL"||!Number.isSafeInteger(payload.signedDate)||payload.signedDate<CAMPAIGN_START||payload.signedDate>now+300000)return {matched:false,added:false};
 return insertRedemption(db,t,payload.signedDate);
}
async function insertRedemption(db,t,when){
 // No Apple account token is needed for a count; a new customer can redeem before app signup.
 const result=await db.prepare("INSERT OR IGNORE INTO apple_offer_redemptions(environment,original_id,transaction_id,offer_reference,redeemed_ms) VALUES(?,?,?,?,?)")
 .bind(t.environment,t.originalTransactionId,t.transactionId,reference,when).run();
 const added=Number(result?.meta?.changes??result?.changes??0)>0;
 if(!added)await db.prepare("UPDATE apple_offer_redemptions SET redeemed_ms=?,transaction_id=? WHERE environment=? AND original_id=? AND offer_reference=? AND redeemed_ms>?").bind(when,t.transactionId,t.environment,t.originalTransactionId,reference,when).run();
 return {matched:true,added};
}
export async function campaignReport(db,environment,{users,accountDirectory}={}){
 // The verified subscription's environment + original transaction identifies the
 // account, including after expiration. Never attribute by signup date or trial timing.
 const {results:rows}=await db.prepare(`SELECT r.redeemed_ms,m.account_token
 FROM apple_offer_redemptions r LEFT JOIN apple_memberships m
 ON m.environment=r.environment AND m.original_id=r.original_id
 WHERE r.environment=? AND r.offer_reference=? ORDER BY r.redeemed_ms DESC,r.original_id`).bind(environment,reference).all();
 const tokens=new Set(rows.map(r=>r.account_token).filter(Boolean));
 if(!accountDirectory){
  accountDirectory=new Map();
  if(tokens.size){
   // Reuse the owner's complete account directory when available. Otherwise read
   // only the three identity columns, and only when a verified linked token exists.
   if(!users)({results:users}=await db.prepare("SELECT id,email,display_name FROM users").all());
   for(let i=0;i<users.length;i+=50)await Promise.all(users.slice(i,i+50).map(async u=>{
    const token=await accountUUID(u.id);
    if(tokens.has(token))accountDirectory.set(token,{id:u.id,name:u.display_name||"Level Up member",email:u.email||""});
   }));
  }
 }
 const matched=new Set();
 let linkedRedemptions=0;
 const redemptions=rows.map(row=>{
  const person=accountDirectory.get(row.account_token);
  if(person){matched.add(person.id);linkedRedemptions++;}
  return {redeemedAt:row.redeemed_ms,user:person?{id:person.id,name:person.name,email:person.email}:null};
 });
 const dayFormat=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Halifax",year:"numeric",month:"2-digit",day:"2-digit"});
 const days=new Map();
 for(const row of rows){const day=dayFormat.format(row.redeemed_ms);days.set(day,(days.get(day)||0)+1);}
 const reconciliation=environment==="Production"?await reconcileOffers(db,rows).catch(()=>null):null;
 return {...CAMPAIGN,reconciliation,recorded:rows.length,latest:rows[0]?.redeemed_ms??null,daily:[...days].map(([day,count])=>({day,count})),linkedUsers:matched.size,linkedRedemptions,unlinkedRedemptions:rows.length-linkedRedemptions,redemptions};
}
