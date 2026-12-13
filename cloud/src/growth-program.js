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
 AND (c.kind='referral' OR EXISTS(SELECT 1 FROM growth_partners p WHERE p.user_id=c.owner_id AND p.kind=c.kind AND p.status='approved'))
 ON CONFLICT(referred_user_id) DO NOTHING`).bind(userId,code,userId).run();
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
 AND (SELECT COUNT(*) FROM growth_workout_events w WHERE w.user_id=a.referred_user_id AND w.created_at>=a.created_at)>=s.qualifying_workouts`).bind(userId).run();
 const row=await db.prepare("SELECT owner_id FROM growth_qualifications WHERE referred_user_id=?").bind(userId).first();
 if(!row)return;
 for(const m of MILESTONES){
 await db.prepare(`INSERT OR IGNORE INTO growth_milestone_rewards(owner_id,milestone,days)
 SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM growth_settings WHERE id=1 AND enabled=1)
 AND (SELECT COUNT(*) FROM growth_qualifications WHERE owner_id=?)>=?`).bind(row.owner_id,m.count,m.days,row.owner_id,m.count).run();
 }
}
