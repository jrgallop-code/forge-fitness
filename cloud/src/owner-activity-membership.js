import {accountUUID} from "./apple-account.js";
// Read-only current access classification. No membership grants are created by
// opening the analytics screen; verified production entitlements determine Pro.
export async function currentMembershipStatuses(db,ids,now=Date.now()){
 const result=new Map();
 const unique=[...new Set(ids)];
 if(!unique.length)return result;
 const time=new Date(now).toISOString();
 const [grants,policy]=await Promise.all([
  db.prepare(`SELECT u.id,u.created_at,e.tier,g.lifetime,g.expires_at
    FROM users u LEFT JOIN membership_entitlements e ON e.user_id=u.id
    LEFT JOIN growth_pro_access g ON g.user_id=u.id
    WHERE u.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(unique)).all(),
  db.prepare("SELECT founding_cutoff_utc FROM membership_policy WHERE id=1").first()
 ]);
 const cutoff=Date.parse(policy?.founding_cutoff_utc||"");
 const tokens=await Promise.all(unique.map(async id=>[await accountUUID(id),id]));
 const byToken=new Map(tokens);
 const apple=await db.prepare(`SELECT DISTINCT account_token FROM apple_memberships WHERE
    account_token IN (SELECT value FROM json_each(?)) AND environment='Production' AND revoked=0 AND expires_ms>?`).bind(JSON.stringify([...byToken.keys()]),now).all();
 const applePro=new Set((apple.results||[]).map(row=>byToken.get(row.account_token)));
 for(const row of grants.results||[]){
  const referralExpiry=Date.parse(row.expires_at?String(row.expires_at).replace(" ","T").replace(/Z?$/,"Z"):"");
  const pro=["founder","complimentary"].includes(row.tier)||Number(row.lifetime)===1||referralExpiry>now||applePro.has(row.id)||
    (Number.isFinite(cutoff)&&cutoff<=now&&Date.parse(row.created_at)<=cutoff&&!row.tier);
  result.set(row.id,pro?"pro":"free");
 }
 return result;
}
