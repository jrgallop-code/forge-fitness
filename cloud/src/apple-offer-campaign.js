// Called only after Apple's transaction signature has been verified.
export const CAMPAIGN_START=Date.UTC(2026,11,28);
const reference="New Year 2027 - LEVELUP30";
export const CAMPAIGN=Object.freeze({reference,code:"LEVELUP30",limit:500,expiration:"2027-01-31"});
const validId=value=>typeof value==="string"&&value.length>0&&value.length<=128;
export async function recordCampaignRedemption(db,t,now=Date.now()){
 if(t?.bundleId!=="com.leveluphypertrophy.app"||t.productId!=="levelup.pro.monthly"||
 !["Production","Sandbox"].includes(t.environment)||t.offerType!==3||
 ![reference,CAMPAIGN.code].includes(t.offerIdentifier)||t.offerDiscountType!=="FREE_TRIAL"||
 !validId(t.transactionId)||!validId(t.originalTransactionId)||t.transactionId!==t.originalTransactionId||
 !Number.isSafeInteger(t.purchaseDate)||!Number.isSafeInteger(t.signedDate)||
 t.purchaseDate<CAMPAIGN_START||t.purchaseDate>now+300000||t.signedDate>now+300000||
 t.signedDate<t.purchaseDate)return {matched:false,added:false};
 // No Apple account token is needed for a count; a new customer can redeem before app signup.
 const result=await db.prepare("INSERT OR IGNORE INTO apple_offer_redemptions(environment,original_id,transaction_id,offer_reference,redeemed_ms) VALUES(?,?,?,?,?)")
 .bind(t.environment,t.originalTransactionId,t.transactionId,reference,t.purchaseDate).run();
 return {matched:true,added:Number(result?.meta?.changes??result?.changes??0)>0};
}
export async function campaignReport(db,environment){
 const {results:rows}=await db.prepare("SELECT redeemed_ms FROM apple_offer_redemptions WHERE environment=? AND offer_reference=? ORDER BY redeemed_ms DESC").bind(environment,reference).all();
 const dayFormat=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Halifax",year:"numeric",month:"2-digit",day:"2-digit"});
 const days=new Map();
 for(const row of rows){const day=dayFormat.format(row.redeemed_ms);days.set(day,(days.get(day)||0)+1);}
 return {...CAMPAIGN,recorded:rows.length,latest:rows[0]?.redeemed_ms??null,daily:[...days].map(([day,count])=>({day,count}))};
}
