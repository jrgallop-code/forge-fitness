// Server-owned account entitlements. A null cutoff leaves the beta unchanged.
export async function readMembership(user, env) {
    const policy = await env.DB.prepare("SELECT founding_cutoff_utc FROM membership_policy WHERE id = 1").first();
    const cutoff = policy?.founding_cutoff_utc ?? null;
    // Future explicit cutoff activation enables idempotent grants. Never accept client eligibility.
    if (cutoff && Number.isFinite(Date.parse(cutoff)) && Date.parse(cutoff) <= Date.now()) {
        await env.DB.prepare("INSERT OR IGNORE INTO membership_entitlements (user_id,tier,granted_at,source,cutoff_utc) SELECT id,'founder',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'founding_cutoff',? FROM users WHERE id = ? AND julianday(created_at) <= julianday(?)").bind(cutoff,user.id,cutoff).run();
    }
    const grant = await env.DB.prepare("SELECT tier, granted_at, source FROM membership_entitlements WHERE user_id = ?").bind(user.id).first();
    const referral = await env.DB.prepare("SELECT expires_at,lifetime FROM growth_pro_access WHERE user_id=?").bind(user.id).first();
    const referralActive=Boolean(referral?.lifetime || (referral?.expires_at && Date.parse(referral.expires_at.replace(" ","T")+"Z")>Date.now()));
    return {
        referralPro: referralActive,
        referralExpiresAt: referral?.expires_at ? referral.expires_at.replace(" ","T")+"Z" : null,
        tier: grant?.tier ?? "unassigned",
        permanentPro: grant?.tier === "founder" || grant?.tier === "complimentary" || Boolean(referral?.lifetime),
        grantedAt: grant?.granted_at ?? null,
        foundingCutoffUtc: cutoff,
        launchConfigured: cutoff !== null,
        accountCreatedAt: user.created_at ?? null,
        billingActive: false
    };
}

export async function membershipOverview(env) {
    const policy = await env.DB.prepare("SELECT founding_cutoff_utc FROM membership_policy WHERE id = 1").first();
    const totals = await env.DB.prepare(`SELECT COUNT(*) AS accounts,
        COALESCE(SUM(CASE WHEN u.beta_status = 'active' THEN 1 ELSE 0 END),0) AS active_accounts,
        COALESCE(SUM(CASE WHEN e.tier = 'founder' THEN 1 ELSE 0 END),0) AS founders,
        COALESCE(SUM(CASE WHEN e.tier = 'complimentary' THEN 1 ELSE 0 END),0) AS complimentary,
        COALESCE(SUM(CASE WHEN g.lifetime=1 OR julianday(g.expires_at)>julianday('now') THEN 1 ELSE 0 END),0) AS referral_pro,
        COALESCE(SUM(CASE WHEN g.lifetime=1 THEN 1 ELSE 0 END),0) AS lifetime_referral_pro,
        COALESCE(SUM(CASE WHEN e.user_id IS NULL AND COALESCE(g.lifetime,0)=0 AND COALESCE(julianday(g.expires_at)>julianday('now'),0)=0 THEN 1 ELSE 0 END),0) AS unassigned
        FROM users u LEFT JOIN membership_entitlements e ON e.user_id=u.id LEFT JOIN growth_pro_access g ON g.user_id=u.id`).first();
    return { ...totals, foundingCutoffUtc: policy?.founding_cutoff_utc ?? null, billingActive:false };
}

 // Administrator-only caller. Exact existing account, never creates users or overwrites founder status.
export async function grantLifetimePro(db,email){
 if(typeof email!=="string"||email.length>254||!/^\S+@\S+\.\S+$/.test(email.trim()))return {status:400,error:"Enter a valid account email."};
 const {results}=await db.prepare("SELECT id,email FROM users WHERE lower(email)=lower(?) LIMIT 2").bind(email.trim()).all();
 if(results.length!==1)return {status:results.length?409:404,error:results.length?"Multiple matching accounts; no change made.":"No existing account found."};
 const user=results[0];
 await db.prepare("INSERT OR IGNORE INTO membership_entitlements(user_id,tier,granted_at,source,cutoff_utc) VALUES (?,'complimentary',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'admin',NULL)").bind(user.id).run();
 const grant=await db.prepare("SELECT tier,granted_at FROM membership_entitlements WHERE user_id=?").bind(user.id).first();
 if(!["founder","complimentary"].includes(grant?.tier))return {status:409,error:"Grant could not be verified."};
 return {status:200,email:user.email,tier:grant.tier,grantedAt:grant.granted_at,permanentPro:true};
}
