import {accountUUID} from "./apple-account.js";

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

export async function subscriptionReport(db,sandbox=false){
 const env=sandbox?"Sandbox":"Production";
 const {results:rows}=await db.prepare(`SELECT m.account_token,m.product_id,m.purchased_ms,m.expires_ms,m.revoked,
 s.trial,s.price_milli,s.currency
 FROM apple_memberships m LEFT JOIN subscription_sales s ON s.environment=m.environment AND s.transaction_id=m.transaction_id
 WHERE m.environment=? ORDER BY m.purchased_ms DESC`).bind(env).all();
 const {results:sales}=await db.prepare(`SELECT account_token,product_id,started_ms,purchased_ms,expires_ms,trial,price_milli,currency,refund_milli,revoked_ms
 FROM subscription_sales WHERE environment=? ORDER BY purchased_ms DESC`).bind(env).all();
 const policy=await db.prepare("SELECT founding_cutoff_utc,(SELECT COUNT(*) FROM membership_entitlements WHERE tier='founder') AS founders FROM membership_policy WHERE id=1").first();
 const people=new Map();
 const now=Date.now();
 for(const r of rows){
  const current=people.get(r.account_token);
  const active=!r.revoked&&r.expires_ms>now;
  if(current&&(!active||current.active))continue;
  const status=r.revoked?"Revoked":!active?"Expired":r.trial?"Trial":r.price_milli>0?"Paid":r.price_milli===0?"Free offer":"Unconfirmed";
  people.set(r.account_token,{name:"Unlinked account",email:"",status,active,plan:r.product_id.split(".").pop(),latest:r.purchased_ms,expires:r.expires_ms,history:[]});
 }
 if(people.size){
  const {results:users}=await db.prepare("SELECT id,email,display_name FROM users").all();
  for(let i=0;i<users.length;i+=50)await Promise.all(users.slice(i,i+50).map(async u=>{
   const person=people.get(await accountUUID(u.id));
   if(person){person.name=u.display_name||"Level Up member";person.email=u.email;}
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
   p.history.push({date:s.purchased_ms,plan:s.product_id.split(".").pop(),trial:!!s.trial,amount:s.price_milli,currency:s.currency,refund:s.refund_milli,refundDate:s.revoked_ms});
  }
  if(!sandbox&&(s.price_milli===null||(s.price_milli>0&&!s.currency)))missing++;
  add(s.purchased_ms,s.currency,s.price_milli,"gross");
  add(s.revoked_ms,s.currency,s.refund_milli,"refunds");
 }
 return {sandbox,asOf:now,founders:policy?.founders??0,cutoff:policy?.founding_cutoff_utc,
  people:[...people.values()],amounts:[...amounts.values()],missing};
}
