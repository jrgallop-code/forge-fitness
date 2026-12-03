// Server-owned account entitlements. A null cutoff leaves the beta unchanged.
export async function readMembership(user, env) {
    const policy = await env.DB.prepare("SELECT founding_cutoff_utc FROM membership_policy WHERE id = 1").first();
    const grant = await env.DB.prepare("SELECT tier, granted_at, source FROM membership_entitlements WHERE user_id = ?").bind(user.id).first();
    const cutoff = policy?.founding_cutoff_utc ?? null;
    return {
        tier: grant?.tier ?? "unassigned",
        permanentPro: grant?.tier === "founder" || grant?.tier === "complimentary",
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
        COALESCE(SUM(CASE WHEN e.user_id IS NULL THEN 1 ELSE 0 END),0) AS unassigned
        FROM users u LEFT JOIN membership_entitlements e ON e.user_id=u.id`).first();
    return { ...totals, foundingCutoffUtc: policy?.founding_cutoff_utc ?? null, billingActive:false };
}
