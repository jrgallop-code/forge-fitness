import safeWorker from "./safe-backup-worker.js";

const BACKUP_HISTORY_LIMIT = 20;
const DAY_MS = 86400000;

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        if (url.pathname === "/v1/backup/history" && request.method === "GET") {
            const user = await authenticatedUser(request, env, ctx);
            if (!user) return safeWorker.fetch(request, env, ctx);

            // Read metadata first. Fetching twenty multi-megabyte snapshots in
            // a single D1 response can exceed database/Worker resource limits.
            const rows = await env.DB.prepare(`
                SELECT version, byte_size, client_exported_at, created_at
                FROM backup_history
                WHERE user_id = ?
                ORDER BY version DESC
                LIMIT ?
            `).bind(user.id, BACKUP_HISTORY_LIMIT).all();

            const backups = [];
            for (const row of rows.results || []) {
                try {
                    const item = await env.DB.prepare(`
                        SELECT payload FROM backup_history
                        WHERE user_id = ? AND version = ?
                    `).bind(user.id, row.version).first();
                    if (!item?.payload) throw new Error("Backup payload unavailable");
                    const parsed = JSON.parse(item.payload);
                    if (!parsed?.data || typeof parsed.data !== "object" || Array.isArray(parsed.data)) throw new Error("Invalid backup payload");
                    backups.push(historyEntry(row, parsed));
                } catch {
                    // Keep the version selectable even if its summary cannot
                    // be computed. The selected restore still verifies data.
                    console.warn(JSON.stringify({ event: "backup_history_summary_unavailable", version: Number(row.version) }));
                    backups.push({ version: Number(row.version), byte_size: Number(row.byte_size) || 0,
                        client_exported_at: row.client_exported_at || null, created_at: row.created_at,
                        summary: null, health: "unknown", healthReasons: [] });
                }
            }
            const assessed = backups.filter(entry => entry.summary !== null);
            const recommendedVersion = assessed.length === backups.length ? recommendVersion(assessed) : null;
            const enriched = backups.map(entry => ({
                ...entry,
                recommended: recommendedVersion !== null && Number(entry.version) === Number(recommendedVersion)
            }));

            return jsonResponse({
                backups: enriched,
                recommendedVersion,
                recommendationBasis: recommendedVersion
                    ? "Newest saved version that retains the user's established Level Up history."
                    : "No saved version could be recommended automatically."
            }, 200, request, env);
        }

        if (url.pathname === "/v1/admin/analytics" && request.method === "GET") {
            const response = await safeWorker.fetch(request, env, ctx);
            if (!response.ok) return response;
            try {
                const payload = await response.clone().json();
                const requestedDays = Number(url.searchParams.get("days") || payload?.days || 30);
                const days = Number.isFinite(requestedDays) ? Math.min(365, Math.max(7, Math.round(requestedDays))) : 30;
                const activityStart = new Date(Date.now() - ((days - 1) * DAY_MS)).toISOString();
                const activeSince = new Date(Date.now() - (7 * DAY_MS)).toISOString();

                // Use the same consent-gated, deduplicated daily presence source as the daily dashboard.
                const weightDays = await env.DB.prepare(`
                    WITH source AS (
                        SELECT b.user_id, CASE WHEN json_valid(b.payload) THEN json_extract(b.payload,'$.data.forge_weight_entries') ELSE NULL END AS entries
                        FROM backups b JOIN engagement_preferences p ON p.user_id=b.user_id AND p.allowed=1
                    ), normalized AS (
                        SELECT user_id, CASE WHEN json_valid(entries) THEN CASE WHEN json_type(entries)='array' THEN entries ELSE '[]' END ELSE '[]' END AS entries FROM source
                    ), dates AS (
                        SELECT n.user_id, CASE WHEN e.type='object' THEN substr(COALESCE(json_extract(e.value,'$.date'),json_extract(e.value,'$.occurredAt'),json_extract(e.value,'$.createdAt')),1,10) END AS day
                        FROM normalized n, json_each(n.entries) e WHERE e.type='object'
                        UNION SELECT w.user_id,w.day FROM daily_weight_engagement w JOIN engagement_preferences p ON p.user_id=w.user_id AND p.allowed=1
                    )
                    SELECT d.user_id,d.day,u.display_name,u.email FROM dates d JOIN users u ON u.id=d.user_id
                    WHERE d.day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' ORDER BY d.day DESC
                `).all();
                const weightPresence = weightDays.results || [];
                const counts = new Map();
                for (const row of weightPresence) {
                    const prior = counts.get(row.user_id) || {user_id:row.user_id,display_name:row.display_name,email:row.email,weigh_ins:0};
                    prior.weigh_ins++;
                    counts.set(row.user_id,prior);
                }
                const allWeightLoggers = [...counts.values()].sort((a,b)=>b.weigh_ins-a.weigh_ins);
                const [activeUsers, activityRows] = await Promise.all([
                    env.DB.prepare(`
                        SELECT id AS user_id, display_name, email, last_active_at
                        FROM users
                        WHERE last_active_at >= ?
                        ORDER BY last_active_at DESC, lower(COALESCE(display_name, email)) ASC
                        LIMIT 500
                    `).bind(activeSince).all(),
                    env.DB.prepare(`
                        SELECT activity.user_id, activity.activity_type, activity.occurred_at, activity.metadata_json,
                               u.display_name, u.email
                        FROM (
                            SELECT user_id, 'food' AS activity_type, occurred_at, metadata_json
                            FROM usage_events
                            WHERE event_name = 'food_logged' AND occurred_at >= ?
                            UNION ALL
                            SELECT user_id, 'workout' AS activity_type, occurred_at, metadata_json
                            FROM product_events
                            WHERE event_name = 'workout_completed' AND occurred_at >= ?
                        ) activity
                        JOIN users u ON u.id = activity.user_id
                        ORDER BY activity.occurred_at DESC
                        LIMIT 5000
                    `).bind(activityStart, activityStart).all()
                ]);
                const repeatWeightRows = allWeightLoggers.filter(row=>row.weigh_ins>1);
                const dateStart = activityStart.slice(0,10);
                const weightEvents = weightPresence.filter(row=>row.day>=dateStart).map(row=>({user_id:row.user_id,display_name:row.display_name,email:row.email,activity_type:"weight",occurred_at:row.day+"T12:00:00.000Z",date_only:true}));
                payload.totals = {
                    ...(payload.totals || {}),
                    weight_log_users: allWeightLoggers.length,
                    repeat_weight_log_users: repeatWeightRows.length
                };
                payload.weightLoggers = allWeightLoggers;
                payload.activeUsers = activeUsers?.results || [];
                payload.userActivity = [...(activityRows?.results || []),...weightEvents].sort((a,b)=>String(b.occurred_at).localeCompare(String(a.occurred_at)));
                payload.userActivityDays = days;
                const selectedUserId = String(url.searchParams.get("user") || "").trim().slice(0, 160);
                if (selectedUserId) payload.selectedUserHistory = await selectedUserHistory(env, selectedUserId, weightPresence);
                return jsonResponse(payload, response.status, request, env);
            }
            catch (error) {
                console.error(JSON.stringify({ event: "admin_weight_logger_count_failed", reason: String(error?.message || error) }));
                return response;
            }
        }

        return safeWorker.fetch(request, env, ctx);
    }
};

async function selectedUserHistory(env, userId, weightPresence) {
    const [user, activity] = await Promise.all([
        env.DB.prepare("SELECT id, display_name, email, created_at, last_active_at FROM users WHERE id = ? LIMIT 1").bind(userId).first(),
        env.DB.prepare(`
            SELECT activity_type, occurred_at, metadata_json FROM (
                SELECT 'food' AS activity_type, occurred_at, metadata_json FROM usage_events
                WHERE user_id = ? AND event_name = 'food_logged'
                UNION ALL
                SELECT 'workout' AS activity_type, occurred_at, metadata_json FROM product_events
                WHERE user_id = ? AND event_name = 'workout_completed'
            ) ORDER BY occurred_at DESC LIMIT 10000
        `).bind(userId, userId).all()
    ]);
    if (!user) return null;

    const weightEntries = weightPresence.filter(row=>row.user_id===userId).map(row=>({activity_type:"weight",occurred_at:row.day+"T12:00:00.000Z",date_only:true}));
    return { user, events: [...(activity?.results || []), ...weightEntries].sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at))) };
}

function weightOccurredAt(row) {
    const value = row?.date || row?.occurredAt || row?.createdAt || row?.timestamp;
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return `${value}T12:00:00.000Z`;
    const time = Date.parse(value);
    return Number.isFinite(time) ? new Date(time).toISOString() : "";
}

async function authenticatedUser(request, env, ctx) {
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    headers.delete("content-type");
    const authRequest = new Request(new URL("/v1/me", request.url), {
        method: "GET",
        headers
    });
    const response = await safeWorker.fetch(authRequest, env, ctx);
    if (!response.ok) return null;
    try { return (await response.json())?.user || null; }
    catch { return null; }
}

function historyEntry(row, backup) {
    const summary = backupSummary(backup);
    return {
        version: Number(row.version),
        byte_size: Number(row.byte_size) || 0,
        client_exported_at: row.client_exported_at || null,
        created_at: row.created_at,
        summary,
        health: "unknown",
        healthReasons: []
    };
}

function recommendVersion(entries) {
    if (!entries.length) return null;

    const maxima = entries.reduce((result, entry) => {
        const summary = entry.summary || {};
        Object.keys(result).forEach(key => {
            result[key] = Math.max(result[key], Number(summary[key]) || 0);
        });
        return result;
    }, {
        savedSections: 0,
        completedWorkouts: 0,
        weighIns: 0,
        workoutPlans: 0,
        foodLogDays: 0,
        measurements: 0,
        sleepEntries: 0,
        nutritionPhases: 0,
        majorHistory: 0
    });

    for (const entry of entries) {
        const assessment = assessHealth(entry.summary, maxima);
        entry.health = assessment.healthy ? "healthy" : "reduced";
        entry.healthReasons = assessment.reasons;
    }

    const healthy = entries.find(entry => entry.health === "healthy");
    return healthy?.version ?? entries[0]?.version ?? null;
}

function assessHealth(summary, maxima) {
    const reasons = [];
    const categoryDrops = [];

    compare(categoryDrops, "completed workouts", maxima.completedWorkouts, summary.completedWorkouts, 3, 0.70);
    compare(categoryDrops, "weigh-ins", maxima.weighIns, summary.weighIns, 5, 0.70);
    compare(categoryDrops, "food-log days", maxima.foodLogDays, summary.foodLogDays, 5, 0.70);
    compare(categoryDrops, "measurements", maxima.measurements, summary.measurements, 3, 0.70);
    compare(categoryDrops, "sleep entries", maxima.sleepEntries, summary.sleepEntries, 5, 0.70);

    if (maxima.workoutPlans >= 1 && summary.workoutPlans === 0) {
        categoryDrops.push("workout plans dropped to zero");
    }

    const severeHistoryCollapse = maxima.majorHistory >= 10 &&
        summary.majorHistory <= Math.max(2, Math.floor(maxima.majorHistory * 0.25));
    if (severeHistoryCollapse) reasons.push("major history is 25% or less of the strongest saved version");

    const sectionCollapse = maxima.savedSections >= 20 &&
        summary.savedSections < Math.ceil(maxima.savedSections * 0.65);
    if (sectionCollapse) reasons.push("saved app sections are more than 35% below the strongest saved version");

    reasons.push(...categoryDrops);

    const healthy = !severeHistoryCollapse &&
        categoryDrops.length < 2 &&
        !(categoryDrops.length >= 1 && sectionCollapse);

    return { healthy, reasons };
}

function compare(reasons, label, maximum, current, minimumMaximum, retainedFraction) {
    if (Number(maximum) < minimumMaximum) return;
    if (Number(current) < Math.ceil(Number(maximum) * retainedFraction)) {
        reasons.push(`${label} are substantially below another saved version`);
    }
}

function backupSummary(backup) {
    const data = backup?.data && typeof backup.data === "object" ? backup.data : {};
    const summary = {
        savedSections: Object.keys(data).filter(key => ![
            "level_up_cloud_session",
            "level_up_cloud_auto_backup_state"
        ].includes(key)).length,
        completedWorkouts: arrayLength(data.forge_workout_sessions),
        weighIns: arrayLength(data.forge_weight_entries),
        workoutPlans: arrayLength(data.forge_workout_plans),
        foodLogDays: countFoodLogDays(data.level_up_food_log_v1),
        measurements: arrayLength(data.level_up_body_measurements),
        sleepEntries: arrayLength(data.level_up_sleep_entries),
        nutritionPhases: arrayLength(data.level_up_nutrition_phases)
    };
    summary.majorHistory = summary.completedWorkouts +
        summary.weighIns +
        summary.foodLogDays +
        summary.measurements +
        summary.sleepEntries;
    return summary;
}

function arrayLength(value) {
    return Array.isArray(value) ? value.length : 0;
}

function countFoodLogDays(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
    return Object.values(value).filter(day => hasLoggedFood(day)).length;
}

function hasLoggedFood(day) {
    if (Array.isArray(day)) return day.length > 0;
    if (!day || typeof day !== "object") return false;
    return Object.values(day).some(value => {
        if (Array.isArray(value)) return value.length > 0;
        if (value && typeof value === "object") return Object.keys(value).length > 0;
        return Boolean(value);
    });
}

function jsonResponse(payload, status, request, env) {
    const headers = new Headers({
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Vary": "Origin"
    });
    const origin = request.headers.get("Origin");
    const allowed = new Set(String(env.ALLOWED_ORIGINS || "")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean));
    if (origin && allowed.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
    return new Response(JSON.stringify(payload), { status, headers });
}
