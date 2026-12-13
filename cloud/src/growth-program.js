// Server-only service. Caller must supply authenticated user IDs and verified events.
export function normalizeCode(value) {
 const code=String(value??"").trim().toUpperCase();
 if(!/^[A-Z0-9-]{6,32}$/.test(code)) throw new Error("Invalid referral code");
 return code;
}
export function commissionCents(netCents,bps) {
 if(!Number.isSafeInteger(netCents)||netCents<0||!Number.isInteger(bps)||bps<0||bps>10000) throw new Error("Invalid commission");
 return Number(BigInt(netCents)*BigInt(bps)/10000n);
}
export async function applyForPartner(db,userId,{kind,displayName,website}) {
 if(!userId||!["coach","affiliate"].includes(kind)||typeof displayName!=="string"||!displayName.trim()||displayName.length>100) throw new Error("Invalid application");
 if(website && (!/^https:\/\//i.test(website)||website.length>500)) throw new Error("Invalid website");
 return db.prepare("INSERT INTO growth_partners(user_id,kind,display_name,website) VALUES(?,?,?,?) ON CONFLICT(user_id) DO NOTHING").bind(userId,kind,displayName.trim(),website||null).run();
}
export async function claimCode(db,userId,value) {
 if(!userId) throw new Error("Authentication required");
 const code=normalizeCode(value);
 // Atomic first attribution, no self-referrals; disabled until launch.
 return db.prepare(`INSERT INTO growth_attributions(referred_user_id,code,owner_id,kind)
 SELECT ?,c.code,c.owner_id,c.kind FROM growth_codes c JOIN growth_settings s ON s.id=1
 WHERE c.code=? AND c.active=1 AND s.enabled=1 AND c.owner_id<>?
 AND EXISTS(SELECT 1 FROM users u WHERE u.id=? AND datetime(u.created_at)>=datetime('now','-24 hours') AND datetime(u.created_at)<=datetime('now'))
 AND (c.kind='referral' OR EXISTS(SELECT 1 FROM growth_partners p WHERE p.user_id=c.owner_id AND p.kind=c.kind AND p.status='approved'))
 ON CONFLICT(referred_user_id) DO NOTHING`).bind(userId,code,userId,userId).run();
}
export async function recordVerifiedWorkout(db,userId,workoutId) {
 if(!userId||!workoutId) throw new Error("Missing verified event identifiers");
 return db.prepare("INSERT OR IGNORE INTO growth_workout_events(user_id,workout_id) SELECT ?,? WHERE EXISTS(SELECT 1 FROM growth_settings WHERE id=1 AND enabled=1)").bind(userId,workoutId).run();
}
export const MILESTONES = Object.freeze([{count:3,days:90},{count:10,days:365},{count:25,days:null}].map(Object.freeze));
export function earnedMilestones(count) {
 if(!Number.isSafeInteger(count)||count<0) throw new Error("Invalid count");
 return MILESTONES.filter(m=>count>=m.count);
}
export async function getOrCreateReferralCode(db,userId) {
 if(!userId) throw new Error("Authentication required");
 for(let i=0;i<5;i++){
 const code="LU-"+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
 await db.prepare("INSERT OR IGNORE INTO growth_codes(code,owner_id,kind,active) SELECT ?,?,'referral',1 WHERE EXISTS(SELECT 1 FROM growth_settings WHERE id=1 AND enabled=1)").bind(code,userId).run();
 const row=await db.prepare("SELECT code FROM growth_codes WHERE owner_id=? AND kind='referral' AND active=1").bind(userId).first();
 if(row)return row.code;
 }
 return null;
}
export async function queueReferralRewards(db,userId) {
 // Qualification and pending ledger only; no membership mutation.
 await db.prepare(`INSERT OR IGNORE INTO growth_qualifications(referred_user_id,owner_id)
 SELECT a.referred_user_id,a.owner_id FROM growth_attributions a JOIN growth_settings s ON s.id=1
 WHERE a.referred_user_id=? AND a.kind='referral' AND s.enabled=1
 AND s.qualifying_workouts=0`).bind(userId).run();
 const row=await db.prepare("SELECT owner_id FROM growth_qualifications WHERE referred_user_id=?").bind(userId).first();
 if(!row)return;
 for(const m of MILESTONES){
 await db.prepare(`INSERT OR IGNORE INTO growth_milestone_rewards(owner_id,milestone,days)
 SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM growth_settings WHERE id=1 AND enabled=1)
 AND (SELECT COUNT(*) FROM growth_qualifications WHERE owner_id=?)>=?`).bind(row.owner_id,m.count,m.days,row.owner_id,m.count).run();
 }
}

export async function referralStatus(db,userId){
 if(!userId)throw Error("Authentication required");
 const code=await getOrCreateReferralCode(db,userId);
 const row=await db.prepare("SELECT COUNT(*) AS count FROM growth_qualifications WHERE owner_id=?").bind(userId).first();
 const count=Number(row?.count||0);
 return {code,qualifiedReferrals:count,earned:earnedMilestones(count),next:MILESTONES.find(m=>m.count>count)?.count??null};
}
// Only invoke from a trusted, verified subscription transaction handler.
export async function queueVerifiedCommission(db,{transactionId,referredUserId,currency,netCents}){
 if(!transactionId||!referredUserId||!/^[A-Z]{3}$/.test(currency)||!Number.isSafeInteger(netCents)||netCents<=0)throw Error("Invalid verified transaction");
 const row=await db.prepare(`SELECT a.owner_id,s.commission_bps FROM growth_attributions a JOIN growth_partners p ON p.user_id=a.owner_id AND p.kind=a.kind JOIN growth_settings s ON s.id=1 WHERE a.referred_user_id=? AND a.kind IN ('affiliate','coach') AND p.status='approved' AND s.enabled=1 AND datetime('now')<datetime(a.created_at,'+'||s.commission_months||' months')`).bind(referredUserId).first();
 if(!row)return false;
 const amount=commissionCents(netCents,row.commission_bps);
 if(!amount)return false;
 const result=await db.prepare("INSERT OR IGNORE INTO growth_commissions(id,transaction_id,partner_id,referred_user_id,currency,net_cents,commission_cents) VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(),transactionId,row.owner_id,referredUserId,currency,netCents,amount).run();
 return result.meta?.changes===1;
}

export async function grantReferralAccess(db,userId){
 const row=await db.prepare("SELECT owner_id FROM growth_qualifications WHERE referred_user_id=?").bind(userId).first();
 if(!row)return false;
 await db.batch([
 db.prepare("INSERT OR IGNORE INTO growth_pro_grants(grant_key,user_id,days) VALUES(?,?,30)").bind("invite:"+userId,userId),
 db.prepare("INSERT OR IGNORE INTO growth_pro_grants(grant_key,user_id,days) SELECT 'milestone:'||owner_id||':'||milestone,owner_id,CASE WHEN milestone=3 THEN 30 ELSE days END FROM growth_milestone_rewards WHERE owner_id=? AND status<>'void'").bind(row.owner_id),
 db.prepare("UPDATE growth_milestone_rewards SET status='granted' WHERE owner_id=? AND status='pending'").bind(row.owner_id)
 ]);
 return true;
}
