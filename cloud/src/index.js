import {ingestFirstPartyEvents,firstPartyReport,observedActive,observedSignalsOnDay} from "./first-party-analytics.js";
import {currentMembershipStatuses} from "./owner-activity-membership.js";
import {massEmailRoute, publicMassEmailRoute} from "./mass-email.js";
import { summarizeOnboarding } from "./onboarding-metrics.js";
import { readAiCoachSnapshot } from "./ai-coach-snapshot.js";
import {reactivationCampaignRoute, publicReactivationRoute} from "./reactivation-campaign.js";
import {sendLifetimeInvitation} from "./lifetime-invitation-email.js";
import {subscriptionReport} from "./subscription-report.js";
import {saveOfferReportConfig} from "./apple-offer-report.js";
import {campaignReport} from "./apple-offer-campaign.js";
import {appleSubscriptionSync,appleSyncConfigured} from "./apple-subscription-sync.js";
import {acceptApple,appleAccess} from "./apple-memberships.js";
import { communityRoute } from "./community-programs.js";
import { programReviewRoute } from "./program-reviews.js";
import { readMembership, membershipOverview, grantLifetimePro, claimReservedLifetimePro, listReservedLifetimePro, revokeReservedLifetimePro } from "./membership-foundation.js";
import { instagramAdmin, instagramWebhook, instagramCallback } from './instagram/automation.js';
import { coachAssignmentRoute } from "./coach-assignments.js";
import { coachCalendarRoute } from "./coach-calendar.js";
import { coachClientDataRoute } from "./coach-client-data.js";
import { coachDraftRoute } from "./coach-client-drafts.js";
import { coachInviteRoute } from "./coach-invitations.js";
import {extraUsdaNutrition,extraUsdaLabelNutrition,extraOpenFoodFactsNutrition,extraOpenFoodFactsSetNutrition} from './food-extra-nutrients.js';
import { featureBoard } from "./feature-board.js";
import { SWISS_CHALET_FOODS } from "./data/swiss-chalet-foods.js";
import { PUR_SIMPLE_FOODS } from "./data/pur-simple-foods.js";
import { NORTH_AMERICAN_CHAIN_FOODS } from "./data/north-american-chain-foods.js";
import { CANADIAN_CHAIN_EXPANSION } from "./data/canadian-chain-expansion.js";
import { MEZZA_FOODS } from "./data/mezza-foods.js";
import { BOSTON_PIZZA_FOODS } from "./data/boston-pizza-foods.js";
import {
    CANADIAN_RESTAURANT_CATALOGUES,
    COMPLETE_CANADIAN_RESTAURANT_CATALOGUE_COUNTS
} from "./data/canadian-restaurant-catalogues.js";
import {
    PRIORITY_RESTAURANT_CATALOGUES,
    COMPLETE_PRIORITY_RESTAURANT_CATALOGUE_COUNTS
} from "./data/priority-restaurant-catalogues.js";
import { assessBarcodeFood, barcodeFoodResponse, isPlausibleZeroCalorieFood } from "./barcode-food-quality.js";
import { restaurantBrandIdentity as directoryBrandIdentity, restaurantBrandMatches, restaurantForId, restaurantMarket } from "../../js/nutrition/restaurant-directory.js";

const MAX_BACKUP_BYTES = 8 * 1024 * 1024;
// User and owner sessions stay valid until they are explicitly revoked. Keep a
// concrete timestamp because the existing D1 schema requires expires_at and
// the authentication query uses it to reject revoked/legacy expired sessions.
const SESSION_EXPIRES_AT = "9999-12-31T23:59:59.999Z";
const PASSWORD_ITERATIONS = 100000;
const PASSWORD_MIN_LENGTH = 10;
const PASSWORD_MAX_LENGTH = 128;
const AUTH_RATE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_MAX_FAILURES = 10;
const TRANSFER_CODE_LIFETIME_MS = 10 * 60 * 1000;
const TRANSFER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const WORKOUT_SHARE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const WORKOUT_SHARE_CODE_LENGTH = 7;
const WORKOUT_SHARE_MAX_BYTES = 64 * 1024;
const WORKOUT_SHARE_LIFETIME_MS = 180 * 24 * 60 * 60 * 1000;
const WORKOUT_SHARE_PUBLIC_ORIGIN = "https://api.leveluphypertrophy.com";
const RESEND_EMAIL_API = "https://api.resend.com/emails";
const RESEND_BATCH_API = "https://api.resend.com/emails/batch";
const SUPPORT_EMAIL = "support@leveluphypertrophy.com";
const SUPPORT_FROM = `Level Up <${SUPPORT_EMAIL}>`;
const IOS_APP_STORE_URL = "https://apps.apple.com/ca/app/level-up-workout-nutrition/id6810024008";
const IOS_LAUNCH_TRACK_URL = "https://api.leveluphypertrophy.com/r/ios-launch";
const IOS_LAUNCH_CAMPAIGN_KEY = "ios_launch_2026_09";
const IOS_LAUNCH_EMAIL_SUBJECT = "Level Up is now on iPhone — how to move your data safely";
const EMAIL_MAILING_ADDRESS = "942 Tacoma Drive, Dartmouth, NS, Canada";
const WORKOUT_SHARE_PRIVATE_KEYS = new Set([
    "userId", "ownerId", "accountId", "lastWorkout", "lastWorkoutAt",
    "workoutHistory", "history", "sessions", "completedWorkouts", "prs",
    "personalRecords", "progressHistory", "progressionHistory",
    "previousWeight", "previousReps", "lastWeight", "lastReps",
    "loggedWeight", "weightHistory", "weight", "weightLb", "weightKg", "equipmentProfileId", "originalText", "sourceVideo", "smartBuild", "notes", "personalNotes"
]);
const WORKOUT_SHARE_DANGEROUS_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const APPLE_TOKEN_ISSUER = "https://appleid.apple.com";
let appleKeyCache = { expiresAt: 0, keys: [] };
const ACQUISITION_SOURCES = new Set(["instagram", "tiktok", "reddit", "youtube", "google_search", "friend_family", "app_recommendation", "other", "prefer_not_to_say"]);
const CLIENT_EVENT_NAMES = new Set(["onboarding_completed", "workout_completed", "onboarding_started", "onboarding_step_viewed", "onboarding_skipped", "onboarding_plan_created", "onboarding_first_action", "onboarding_paywall_viewed", "onboarding_membership_choice"]);
const USAGE_EVENT_NAMES = new Set(["food_logged"]);

export default {
    async fetch(request, env, ctx) {
        try {
            return await handleRequest(request, env, ctx);
        }
        catch (error) {
            console.error(JSON.stringify({ event: "unhandled_request_error", message: String(error?.message || error) }));
            const status = error instanceof HttpError ? error.status : 500;
            const message = error instanceof HttpError ? error.message : "The cloud service could not complete this request.";
            return json({ error: message }, status, request, env);
        }
    }
};

async function handleRequest(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    if (request.method === "OPTIONS") return preflight(request, env);
    if (origin && !allowedOrigins(env).has(origin)) return json({ error: "Origin not allowed." }, 403, request, env);
    if (url.pathname === "/health" && request.method === "GET") return json({ ok: true }, 200, request, env);
    if (url.pathname === "/v1/community-programs" || url.pathname.startsWith("/v1/community-programs/")) {
        const user = request.headers.get("Authorization") ? await requireUser(request, env) : null;
        return communityRoute({request,env,url,user,json,readJson,isAdmin:!!user && isAdminUser(user,env)});
    }
    if (url.pathname === "/v1/website-traffic" && request.method === "POST") return recordWebsiteTraffic(request, env);
    if (url.pathname === "/v1/program-reviews" || url.pathname.startsWith("/v1/program-reviews/")) {
        const user = await requireUser(request, env);
        return programReviewRoute({request,env,url,user,json,readJson,isAdmin:!!user && isAdminUser(user,env)});
    }
    // Public, read-only catalogue. Incomplete recipes remain flagged and cannot be scheduled.
    if (url.pathname === "/v1/meal-recipes" && request.method === "GET") {
        const requestedLimit = Number(url.searchParams.get("limit"));
        const requestedOffset = Number(url.searchParams.get("offset"));
        const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(100, Math.floor(requestedLimit)) : 50;
        const offset = Number.isFinite(requestedOffset) && requestedOffset >= 0 ? Math.min(10000, Math.floor(requestedOffset)) : 0;
        const statement = env.DB.prepare("SELECT recipe_id, name, meal_slot, source_name, source_url, servings, ingredients_json, instructions_json, publisher_nutrition_json, image_asset, image_tile, image_columns, image_rows, image_status, content_status, can_schedule FROM meal_recipe_catalogue ORDER BY name LIMIT ? OFFSET ?");
        const result = await statement.bind(limit, offset).all();
        const recipes = (result.results || []).map(row => ({
            id: row.recipe_id, name: row.name, slot: row.meal_slot, sourceName: row.source_name,
            sourceUrl: row.source_url, servings: row.servings,
            ingredients: JSON.parse(row.ingredients_json || "[]"),
            instructions: JSON.parse(row.instructions_json || "[]"),
            publishedNutrition: row.publisher_nutrition_json ? JSON.parse(row.publisher_nutrition_json) : null,
            image: {asset: row.image_asset, tile: row.image_tile, columns: row.image_columns, rows: row.image_rows, status: row.image_status},
            status: row.content_status, canSchedule: row.can_schedule === 1
        }));
        return json({ recipes, limit, offset, hasMore: recipes.length === limit }, 200, request, env);
    }

    if (url.pathname.startsWith("/r/mass-email/")) return publicMassEmailRoute(request,env);
    if (url.pathname.startsWith("/r/reactivation/") || url.pathname.startsWith("/email/reactivation-unsubscribe/")) {
        const response = await publicReactivationRoute(request,env);
        return response || json({error:"Unknown campaign link."},404,request,env);
    }
    if (url.pathname === "/r/ios-launch" && request.method === "GET") {
        return recordIosLaunchClick(request, env);
    }
    const emailUnsubscribeMatch = url.pathname.match(/^\/email\/unsubscribe\/([0-9a-f-]{36})$/i);
    if (emailUnsubscribeMatch && request.method === "GET") {
        return unsubscribeEmailRecipient(emailUnsubscribeMatch[1], request, env);
    }

    if (url.pathname === "/v1/session/google" && request.method === "POST") {
        const body = await readJson(request, 64 * 1024);
        return createGoogleSession(body, request, env);
    }
    if (url.pathname === "/v1/coach/apple-web/config" && request.method === "GET") {
        const clientId = String(env.APPLE_WEB_CLIENT_ID || "").trim();
        const redirectURI = String(env.APPLE_WEB_REDIRECT_URI || "").trim();
        const enabled = !!clientId && redirectURI === "https://leveluphypertrophy.com/coach-join.html";
        return json({ enabled, ...(enabled ? { clientId, redirectURI } : {}) }, 200, request, env);
    }
    if (url.pathname === "/v1/session/apple/existing" && request.method === "POST") {
        const body = await readJson(request, 32 * 1024);
        return createExistingAppleWebSession(body, request, env);
    }
    if (url.pathname === "/v1/session/apple" && request.method === "POST") {
        const body = await readJson(request, 64 * 1024);
        return createAppleSession(body, request, env);
    }
    if (url.pathname === "/v1/account/email" && request.method === "POST") {
        const body = await readJson(request, 16 * 1024);
        return createEmailAccount(body, request, env);
    }
    if (url.pathname === "/v1/session/email" && request.method === "POST") {
        const body = await readJson(request, 16 * 1024);
        return createEmailSession(body, request, env);
    }
    if (url.pathname === "/v1/session/transfer" && request.method === "POST") {
        const body = await readJson(request, 8 * 1024);
        return redeemAccountTransferCode(body, request, env);
    }

    if (url.pathname === "/v1/workout-shares" && request.method === "POST") {
        const body = await readJson(request, WORKOUT_SHARE_MAX_BYTES + 16 * 1024);
        return createWorkoutShare(body, request, env);
    }
    const workoutShareMatch = url.pathname.match(/^\/v1\/workout-shares\/([A-Z2-9]{7})$/i);
    if (workoutShareMatch && request.method === "GET") {
        return getWorkoutShare(workoutShareMatch[1], request, env);
    }
    const workoutShareLandingMatch = url.pathname.match(/^\/w\/([A-Z2-9]{7})$/i);
    if (workoutShareLandingMatch && request.method === "GET") {
        return workoutShareLanding(workoutShareLandingMatch[1]);
    }

    if (url.pathname === '/v1/features' || url.pathname.startsWith('/v1/features/')) {
        const user = request.headers.get('Authorization') ? await requireUser(request, env) : null;
        const result = await featureBoard(request, env, user, user ? isAdminUser(user, env) : false, readJson);
        return json(result.data, result.status, request, env);
    }
    if (url.pathname === '/v1/instagram/webhook') return instagramWebhook(request, env, ctx);
    if (url.pathname === '/v1/instagram/callback' && request.method === 'GET') return instagramCallback(request, env);
    if (url.pathname === "/v1/apple/notifications" && request.method === "POST") {
        const accepted = await acceptApple(env.DB, await readJson(request, 65536), null);
        return json({accepted}, accepted ? 200 : 400, request, env);
    }
    if (url.pathname === "/v1/ai-coach/snapshot" && request.method === "GET") {
        const token = bearerToken(request);
        const result = await readAiCoachSnapshot(env.DB, token ? await sha256(token) : null, new Date().toISOString(), url.searchParams.get("scope") || "combined");
        return json(result.body, result.status, request, env);
    }
    const user = await requireUser(request, env);
    if (!user) return json({ error: "Sign in required." }, 401, request, env);

    if (url.pathname.startsWith("/v1/admin/email/mass/")) {
        return massEmailRoute({request,env,user,isAdmin:isAdminUser(user,env),json,readJson});
    }
    if (url.pathname === "/v1/admin/email/reactivation" || url.pathname.startsWith("/v1/admin/email/reactivation/")) {
        if (!isAdminUser(user, env)) return json({error:"Admin access required."},403,request,env);
        const response = await reactivationCampaignRoute({request,env,user,isAdmin:true,json,readJson});
        return response || json({error:"Unknown campaign route."},404,request,env);
    }
    if (url.pathname.startsWith('/v1/admin/instagram/')) {
        if (!isAdminUser(user, env)) return json({error:'Admin access required.'},403,request,env);
        const response = await instagramAdmin(request,env,readJson);
        return json(response.data,response.status,request,env);
    }
    if (/^\/v1\/coach\/assignments\/[0-9a-f-]{36}\/calendar$/i.test(url.pathname) || url.pathname === "/v1/client/coach-calendars") {
        return coachCalendarRoute({request,env,user,url});
    }
    if (url.pathname === "/v1/coach/clients" || url.pathname === "/v1/coach/assignments" || url.pathname.startsWith("/v1/coach/assignments/") || url.pathname === "/v1/client/coach-assignments") {
        return coachAssignmentRoute({request, env, user, url});
    }
    if (url.pathname === "/v1/coach/roster" || url.pathname === "/v1/coach/invitations" || url.pathname.startsWith("/v1/coach/invitations/") || url.pathname === "/v1/coach/invitation/preview" || url.pathname === "/v1/client/coach-invitation/accept" || url.pathname === "/v1/client/coach-links" || url.pathname.startsWith("/v1/client/coach-links/")) {
        return coachInviteRoute({request,env,user,url});
    }
    if (/^\/v1\/coach\/clients\/[^/]+\/summary$/.test(url.pathname)) {
        return coachClientDataRoute({request,env,user,url});
    }
    if (/^\/v1\/coach\/clients\/[^/]+\/drafts(?:\/[^/]+)?$/.test(url.pathname)) {
        return coachDraftRoute({request,env,user,url});
    }
    if (url.pathname === "/v1/membership" && request.method === "GET") {
        const membership = await readMembership(user, env);
        return json({ membership: {...membership, ...await appleAccess(env.DB, user.id)} }, 200, request, env);
    }
    if (url.pathname === "/v1/membership/apple" && request.method === "POST") {
        const accepted = await acceptApple(env.DB, await readJson(request, 32768), user.id);
        return json({accepted}, accepted ? 200 : 400, request, env);
    }
    if (url.pathname === "/v1/admin/apple-offer-reports/config" && request.method === "PUT") {
        if (!isAdminUser(user, env)) return json({error:"Administrator access required."},403,request,env);
        const body=await readJson(request,1024);
        const ok=await saveOfferReportConfig(env.DB,body?.vendorNumber);
        return json(ok?{configured:true}:{error:"Enter a valid Apple vendor number."},ok?200:400,request,env);
    }
    if (url.pathname === "/v1/admin/subscriptions" && request.method === "GET") {
        if (!isAdminUser(user, env)) return json({error:"Administrator access required."},403,request,env);
        return json({...await subscriptionReport(env.DB,url.searchParams.get("sandbox")==="1"),appleSyncConfigured:appleSyncConfigured(env)},200,request,env);
    }
    if (url.pathname === "/v1/admin/subscriptions/apple-sync" && request.method === "POST") {
        if (!isAdminUser(user, env)) return json({error:"Administrator access required."},403,request,env);
        const result=await appleSubscriptionSync(env,await readJson(request,8192));
        return json(result,result.status,request,env);
    }
    if (url.pathname === "/v1/admin/membership/lifetime/pending" && ["GET","DELETE"].includes(request.method)) {
        if (!isAdminUser(user, env)) return json({error:"Administrator access required."},403,request,env);
        if(request.method==="GET")return json({reservations:await listReservedLifetimePro(env.DB)},200,request,env);
        const body=await readJson(request,2048);
        const result=await revokeReservedLifetimePro(env.DB,body?.email);
        return json(result,result.status,request,env);
    }
    if (url.pathname === "/v1/admin/membership/lifetime/email-test" && request.method === "POST") {
        if (!isAdminUser(user,env)) return json({error:"Administrator access required."},403,request,env);
        const email=normalizeEmail(user.email);
        if(!email)return json({error:"No administrator email."},400,request,env);
        const delivery=await sendLifetimeInvitation(env,email,{test:true});
        return json({delivery,to:email},delivery.status==="accepted"?200:502,request,env);
    }
    if (url.pathname === "/v1/admin/membership/lifetime" && request.method === "POST") {
        if (!isAdminUser(user, env)) return json({error:"Administrator access required."},403,request,env);
        const body=await readJson(request,2048);
        const result=await grantLifetimePro(env.DB,body?.email);
        if(result.status===200 && body?.sendInvitation===true){
            const key=await sha256("lifetime-invite:"+result.email.toLowerCase());
            result.delivery=await sendLifetimeInvitation(env,result.email,{pending:!!result.pending,idempotencyKey:key});
        }
        return json(result,result.status,request,env);
    }
    if (url.pathname === "/v1/admin/membership" && request.method === "GET") {
        if (!isAdminUser(user, env)) return json({ error: "Administrator access required." }, 403, request, env);
        return json({ membership: await membershipOverview(env) }, 200, request, env);
    }
    if (url.pathname === "/v1/me" && request.method === "GET") {
        return json({ user: { ...publicUser(user), isAdmin: isAdminUser(user, env) } }, 200, request, env);
    }
    if (url.pathname === "/v1/support/threads" && request.method === "GET") return listSupportThreads(user, request, env);
    if (url.pathname === "/v1/support/threads" && request.method === "POST") return createSupportThread(user, await readJson(request, 8 * 1024), request, env);
    const supportThreadMatch = url.pathname.match(/^\/v1\/support\/threads\/([0-9a-f-]{36})$/i);
    if (supportThreadMatch && request.method === "GET") return readSupportThread(user, supportThreadMatch[1], request, env);
    const supportReplyMatch = url.pathname.match(/^\/v1\/support\/threads\/([0-9a-f-]{36})\/messages$/i);
    if (supportReplyMatch && request.method === "POST") return replySupportThread(user, supportReplyMatch[1], await readJson(request, 8 * 1024), request, env);
    if (url.pathname === "/v1/account/password" && request.method === "PUT") {
        const body = await readJson(request, 16 * 1024);
        return createPasswordCredential(user, body, request, env);
    }
    if (url.pathname === "/v1/account/transfer-code" && request.method === "POST") {
        return createAccountTransferCode(user, request, env);
    }
    if (url.pathname === "/v1/admin/website-traffic" && request.method === "GET") {
        if (!isAdminUser(user, env)) return json({error:"Admin access required."},403,request,env);
        return websiteTrafficSummary(url,request,env);
    }
    if (url.pathname === "/v1/engagement/consent" && request.method === "GET") {
        const preference = await env.DB.prepare("SELECT allowed,action_flags,events_v1,detailed_allowed FROM engagement_preferences WHERE user_id=?").bind(user.id).first();
        return json({allowed:preference ? Number(preference.allowed)===1 : null,actionFlags:Number(preference?.allowed)===1&&Number(preference?.action_flags)===1,eventsV1:Number(preference?.allowed)===1&&Number(preference?.events_v1)===1,detailedAllowed:Number(preference?.allowed)===1&&Number(preference?.detailed_allowed)===1},200,request,env);
    }
    if (url.pathname === "/v1/engagement/consent" && request.method === "PUT") {
        const body = await readJson(request, 1024);
        if (typeof body?.allowed !== "boolean") return json({error:"Explicit choice required."},400,request,env);
        if (body.actionFlags !== undefined && typeof body.actionFlags !== "boolean") return json({error:"Explicit action choice required."},400,request,env);
        if (body.eventsV1 !== undefined && typeof body.eventsV1 !== "boolean") return json({error:"Explicit event choice required."},400,request,env);
        // Legacy consent is not expanded: only the new explicit action choice grants the richer scope.
        const flags=body.allowed&&body.actionFlags===true;
        await env.DB.prepare("INSERT INTO engagement_preferences(user_id,allowed,updated_at,action_flags,events_v1) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET allowed=excluded.allowed,updated_at=excluded.updated_at,action_flags=CASE WHEN excluded.allowed=0 THEN 0 WHEN ?=1 THEN excluded.action_flags ELSE engagement_preferences.action_flags END,events_v1=CASE WHEN excluded.allowed=0 THEN 0 WHEN ?=1 THEN excluded.events_v1 ELSE engagement_preferences.events_v1 END,detailed_allowed=CASE WHEN excluded.allowed=0 THEN 0 ELSE engagement_preferences.detailed_allowed END").bind(user.id,Number(body.allowed),new Date().toISOString(),Number(flags),Number(flags&&body.eventsV1===true),Number(body.actionFlags!==undefined),Number(body.eventsV1!==undefined)).run();
        const saved=await env.DB.prepare("SELECT allowed,action_flags,events_v1 FROM engagement_preferences WHERE user_id=?").bind(user.id).first();
        return json({ok:true,actionFlags:Number(saved?.allowed)===1&&Number(saved?.action_flags)===1,eventsV1:Number(saved?.allowed)===1&&Number(saved?.events_v1)===1},200,request,env);
    }
    if (url.pathname === "/v1/engagement/detailed-consent" && request.method === "PUT") {
        const body=await readJson(request,1024);
        if(typeof body?.allowed!=="boolean")return json({error:"Explicit choice required."},400,request,env);
        await env.DB.prepare("UPDATE engagement_preferences SET detailed_allowed=CASE WHEN allowed=1 THEN ? ELSE 0 END WHERE user_id=?").bind(Number(body.allowed),user.id).run();
        const saved=await env.DB.prepare("SELECT allowed,detailed_allowed FROM engagement_preferences WHERE user_id=?").bind(user.id).first();
        return json({ok:true,detailedAllowed:Number(saved?.allowed)===1&&Number(saved?.detailed_allowed)===1},200,request,env);
    }
    if (url.pathname === "/v1/first-party/events" && request.method === "POST") {
        const result=await ingestFirstPartyEvents(env.DB,user.id,await readJson(request,24*1024));
        return json(result.body,result.status,request,env);
    }
    if (url.pathname === "/v1/admin/first-party-analytics" && request.method === "GET") {
        if (!isAdminUser(user,env)) return json({error:"Admin access required."},403,request,env);
        const end=url.searchParams.get("end")||undefined;
        if(end&&(!/^\d{4}-\d{2}-\d{2}$/.test(end)||!Number.isFinite(Date.parse(end+"T12:00Z"))||new Date(end+"T12:00Z").toISOString().slice(0,10)!==end))return json({error:"Invalid date."},400,request,env);
        return json(await firstPartyReport(env.DB,{days:url.searchParams.get("days")||30,end}),200,request,env);
    }
    if (url.pathname === "/v1/engagement" && request.method === "POST") {
        const preference = await env.DB.prepare("SELECT allowed,action_flags FROM engagement_preferences WHERE user_id=?").bind(user.id).first();
        if (Number(preference?.allowed)!==1) return json({error:"Engagement permission required."},403,request,env);
        const body = await readJson(request,1024);
        const kind = body?.kind;
        const isFunnel=["onboarding_started","onboarding_completed","onboarding_paywall_viewed","onboarding_membership_choice"].includes(kind);
        if (!isFunnel&&!["active","workout","food","weight"].includes(kind)) return json({error:"Invalid engagement kind."},400,request,env);
        if ((isFunnel||kind==="workout"||kind==="food")&&Number(preference?.action_flags)!==1) return json({error:"Basic action permission required."},403,request,env);
        const now = new Date().toISOString();
        const day = localDateKey(now,analyticsTimeZone(env));
        if (isFunnel) {
            const stage=body?.stage||"";
            if (kind==="onboarding_membership_choice"?!["trial_selected","paid_selected","free","pro_confirmed"].includes(stage):stage!=="") return json({error:"Invalid engagement stage."},400,request,env);
            await insertProductEvent(env,user.id,kind,"onboarding-v3"+(stage?"-"+stage:""),now,stage?{stage}:{});
        } else if (kind === "weight") await env.DB.prepare("INSERT INTO daily_weight_engagement(user_id,day) VALUES(?,?) ON CONFLICT(user_id,day) DO NOTHING").bind(user.id,day).run();
        else {
            // Earlier app-date consent does not authorize exact times.
            const timestamp=Number(preference.action_flags)===1?now:null;
            await env.DB.prepare(`INSERT INTO daily_engagement(user_id,day,kind,first_seen_at,last_seen_at) VALUES(?,?,?,?,?)
            ON CONFLICT(user_id,day,kind) DO UPDATE SET first_seen_at=COALESCE(daily_engagement.first_seen_at,excluded.first_seen_at),last_seen_at=excluded.last_seen_at
            WHERE excluded.last_seen_at IS NOT NULL AND daily_engagement.last_seen_at IS NULL`).bind(user.id,day,kind,timestamp,timestamp).run();
        }
        return json({ok:true},200,request,env);
    }
    if (url.pathname === "/v1/admin/daily-activity" && request.method === "GET") {
        if (!isAdminUser(user, env)) return json({error:"Admin access required."},403,request,env);
        const date = url.searchParams.get("date") || "";
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date+"T12:00:00Z")) || new Date(date+"T12:00:00Z").toISOString().slice(0,10)!==date) return json({error:"Invalid date."},400,request,env);
        const timeZone = analyticsTimeZone(env);
        const selectedDay = localDayBounds(date+"T12:00:00Z", timeZone);
        const result = await env.DB.prepare(`WITH bounds AS (SELECT ? AS start, ? AS end),
            usage AS (
                SELECT user_id, MAX(occurred_at) AS latest,
                    SUM(CASE WHEN event_name = 'food_logged' THEN 1 ELSE 0 END) AS food_logs
                FROM usage_events, bounds
                WHERE event_name IN ('app_active','food_logged') AND occurred_at >= start AND occurred_at < end
                GROUP BY user_id
            ), workouts AS (
                SELECT user_id, MAX(occurred_at) AS latest, COUNT(*) AS workout_logs
                FROM product_events, bounds
                WHERE event_name = 'workout_completed' AND occurred_at >= start AND occurred_at < end
                GROUP BY user_id
            ), basic AS (
                SELECT user_id, MAX(CASE WHEN kind='workout' THEN 1 ELSE 0 END) AS workout_flag,
                MAX(CASE WHEN kind='food' THEN 1 ELSE 0 END) AS food_flag,
                MIN(first_seen_at) AS first_seen_at, MAX(last_seen_at) AS last_seen_at
                FROM daily_engagement WHERE day=? GROUP BY user_id
            ), signins AS (
                SELECT user_id, MAX(created_at) AS latest
                FROM sessions, bounds
                WHERE created_at >= start AND created_at < end
                GROUP BY user_id
            )
            SELECT u.id AS user_id, u.display_name, u.email, u.created_at,
                u.signup_platform, u.signup_app_version, u.signup_app_build,
                CASE WHEN u.created_at >= bounds.start AND u.created_at < bounds.end THEN 1 ELSE 0 END AS is_new,
                CASE WHEN usage.user_id IS NOT NULL OR workouts.user_id IS NOT NULL OR signins.user_id IS NOT NULL OR basic.user_id IS NOT NULL
                    OR (u.last_active_at >= bounds.start AND u.last_active_at < bounds.end) THEN 1 ELSE 0 END AS is_active,
                CASE WHEN signins.user_id IS NOT NULL THEN 1 ELSE 0 END AS signed_in,
                CASE WHEN u.last_active_at >= bounds.start AND u.last_active_at < bounds.end THEN 1 ELSE 0 END AS account_activity,
                CASE WHEN usage.user_id IS NOT NULL OR workouts.user_id IS NOT NULL THEN 1 ELSE 0 END AS analytics_activity,
                basic.first_seen_at AS first_basic_activity_at,basic.last_seen_at AS last_basic_activity_at,
                NULLIF(MAX(COALESCE(basic.last_seen_at,''),COALESCE(usage.latest,''),COALESCE(workouts.latest,''),COALESCE(signins.latest,''),CASE WHEN u.last_active_at>=bounds.start AND u.last_active_at<bounds.end THEN u.last_active_at ELSE '' END),'') AS last_observed_at,
                MAX(COALESCE(usage.food_logs,0),COALESCE(basic.food_flag,0)) AS food_logs, MAX(COALESCE(workouts.workout_logs,0),COALESCE(basic.workout_flag,0)) AS workout_logs, CASE WHEN basic.user_id IS NOT NULL THEN 1 ELSE 0 END AS basic_activity
            FROM users u CROSS JOIN bounds
            LEFT JOIN usage ON usage.user_id = u.id LEFT JOIN workouts ON workouts.user_id = u.id
            LEFT JOIN signins ON signins.user_id = u.id LEFT JOIN basic ON basic.user_id=u.id
            WHERE usage.user_id IS NOT NULL OR workouts.user_id IS NOT NULL OR signins.user_id IS NOT NULL OR basic.user_id IS NOT NULL
                OR (u.last_active_at >= bounds.start AND u.last_active_at < bounds.end)
                OR (u.created_at >= bounds.start AND u.created_at < bounds.end)
            ORDER BY is_active DESC, workout_logs DESC, food_logs DESC, u.created_at DESC
            `).bind(selectedDay.start, selectedDay.end,selectedDay.date).all();
        const users = result.results || [];
        const confirmedSignals=await observedSignalsOnDay(env.DB,selectedDay.date);
        const confirmedIds=new Set(confirmedSignals.keys());
        const listedIds=new Set(users.map(row=>row.user_id));
        const missingIds=[...confirmedIds].filter(id=>!listedIds.has(id));
        // Pick up accounts that have only a new event or a weight-day indicator.
        for(let i=0;i<missingIds.length;i+=50){
            const ids=missingIds.slice(i,i+50);
            const missing=await env.DB.prepare(`SELECT id AS user_id,display_name,email,created_at,signup_platform,signup_app_version,signup_app_build FROM users WHERE id IN (${ids.map(()=>'?').join(',')})`).bind(...ids).all();
            for(const row of missing.results||[])users.push({...row,is_new:Number(row.created_at>=selectedDay.start&&row.created_at<selectedDay.end),food_logs:0,workout_logs:0});
        }
        for(const row of users)row.is_active=Number(confirmedIds.has(row.user_id));
        // Historical weigh-in presence only, restricted to accounts allowing engagement reporting.
        // Normalize both native arrays and legacy JSON-encoded arrays without returning weights.
        const weightRows = await env.DB.prepare(`WITH source AS (
            SELECT b.user_id, CASE WHEN json_valid(b.payload) THEN json_extract(b.payload,'$.data.forge_weight_entries') ELSE NULL END AS entries
            FROM backups b JOIN engagement_preferences p ON p.user_id=b.user_id AND p.allowed=1
        ), normalized AS (
            SELECT user_id, CASE WHEN json_valid(entries) THEN CASE WHEN json_type(entries)='array' THEN entries ELSE '[]' END ELSE '[]' END AS entries FROM source
        ), weight_users AS (
            SELECT DISTINCT n.user_id FROM normalized n, json_each(n.entries) e
            WHERE e.type='object' AND CASE WHEN e.type='object' THEN substr(COALESCE(json_extract(e.value,'$.date'),json_extract(e.value,'$.occurredAt'),json_extract(e.value,'$.createdAt')),1,10) END=?
            UNION SELECT w.user_id FROM daily_weight_engagement w JOIN engagement_preferences p ON p.user_id=w.user_id AND p.allowed=1 WHERE w.day=?
        )
        SELECT u.id AS user_id,u.display_name,u.email,u.created_at,u.signup_platform,u.signup_app_version,u.signup_app_build
        FROM weight_users w JOIN users u ON u.id=w.user_id`).bind(selectedDay.date,selectedDay.date).all();
        const byId = new Map(users.map(row=>[row.user_id,row]));
        for (const row of weightRows.results || []) {
            const existing=byId.get(row.user_id);
            if(existing){existing.weight_logs=1;}
            else {const entry={...row,is_active:Number(confirmedIds.has(row.user_id)),is_new:Number(row.created_at>=selectedDay.start&&row.created_at<selectedDay.end),food_logs:0,workout_logs:0,weight_logs:1};users.push(entry);byId.set(row.user_id,entry);}
        }
        for(const row of users){
            const signal=confirmedSignals.get(row.user_id);
            row.open_reported=signal?.opened||0;
            row.log_reported=signal?.logged||0;
        }
        // Latest direct event time is authoritative; date-only legacy reports
        // retain their lack of a time. Current Pro status is queried read-only.
        const directLatest=await env.DB.prepare("SELECT user_id,MAX(ts) AS latest FROM first_party_events WHERE ts>=? AND ts<? GROUP BY user_id").bind(selectedDay.start,selectedDay.end).all();
        for(const row of directLatest.results||[]){
            const found=byId.get(row.user_id);
            if(found&&(!found.last_observed_at||row.latest>found.last_observed_at))found.last_observed_at=row.latest;
        }
        let memberships=new Map();
        try{memberships=await currentMembershipStatuses(env.DB,[...confirmedIds]);}catch(error){console.warn("Owner membership status unavailable");}
        for(const row of users)if(row.is_active===1)row.membership_tier=memberships.get(row.user_id)||"unknown";
        const coverage = await env.DB.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN p.allowed=1 THEN 1 ELSE 0 END) AS basic_enabled, SUM(CASE WHEN p.allowed=1 AND p.action_flags=1 THEN 1 ELSE 0 END) AS basic_actions_enabled, SUM(CASE WHEN p.allowed=0 THEN 1 ELSE 0 END) AS basic_declined, SUM(CASE WHEN p.allowed IS NULL THEN 1 ELSE 0 END) AS basic_unset FROM users u LEFT JOIN engagement_preferences p ON p.user_id=u.id').first();
        const selfPreference = await env.DB.prepare('SELECT allowed,action_flags FROM engagement_preferences WHERE user_id=?').bind(user.id).first();
        const selfBackup = await env.DB.prepare('SELECT updated_at FROM backups WHERE user_id=?').bind(user.id).first();
        coverage.no_confirmed_record=Math.max(0,Number(coverage.total||0)-users.filter(row=>Number(row.is_active)===1).length);
        coverage.owner_permission = selfPreference ? Number(selfPreference.allowed)===1 : null;
        coverage.owner_backup_updated_at = selfBackup?.updated_at || null;
        return json({selectedDay:{date:selectedDay.date,coverage,openedUsers:users.filter(row=>row.open_reported===1).length,openedWithoutReportedLog:users.filter(row=>row.open_reported===1&&row.log_reported!==1).length,activeUsers:users.filter(row=>Number(row.is_active)===1).length,newUsers:users.filter(row=>Number(row.is_new)===1).length,workoutUsers:users.filter(row=>Number(row.workout_logs)>0).length,foodUsers:users.filter(row=>Number(row.food_logs)>0).length,weightUsers:users.filter(row=>Number(row.weight_logs)>0).length,users}},200,request,env);
    }
    if (url.pathname === "/v1/admin/analytics" && request.method === "GET") {
        return getAdminAnalytics(user, url, request, env);
    }
    if (url.pathname === "/v1/admin/email/test" && request.method === "POST") {
        return sendAdminTestEmail(user, request, env);
    }
    if (url.pathname === "/v1/admin/email/ios-launch/test" && request.method === "POST") {
        return sendAdminIosLaunchTestEmail(user, request, env);
    }
    if (url.pathname === "/v1/admin/email/ios-launch/send" && request.method === "POST") {
        return sendAdminIosLaunchServiceNotice(user, request, env);
    }
    if (url.pathname === "/v1/admin/restaurants/staging" && request.method === "POST") {
        const body = await readJson(request, 32 * 1024);
        return stageRestaurantFood(user, body, request, env);
    }
    const restaurantReviewMatch = url.pathname.match(/^\/v1\/admin\/restaurants\/staging\/([^/]+)\/review$/);
    if (restaurantReviewMatch && request.method === "POST") {
        const body = await readJson(request, 8 * 1024);
        return reviewRestaurantFood(user, restaurantReviewMatch[1], body, request, env);
    }
    if (url.pathname === "/v1/feedback/status" && request.method === "GET") {
        return getSatisfactionFeedbackStatus(user.id, request, env);
    }
    if (url.pathname === "/v1/feedback" && request.method === "POST") {
        const body = await readJson(request, 8 * 1024);
        return recordSatisfactionFeedback(user.id, body, request, env);
    }
    if (url.pathname === "/v1/foods/search" && request.method === "GET") {
        return searchUsdaFoods(user.id, url, request, env, ctx);
    }
    const foodBarcodeMatch = url.pathname.match(/^\/v1\/foods\/barcode\/(\d+)$/);
    if (foodBarcodeMatch && request.method === "GET") {
        return getFoodByBarcode(foodBarcodeMatch[1], request, env, ctx);
    }
    const foodDetailMatch = url.pathname.match(/^\/v1\/foods\/(\d+)$/);
    if (foodDetailMatch && request.method === "GET") {
        return getUsdaFoodDetails(Number(foodDetailMatch[1]), request, env);
    }
    if (url.pathname === "/v1/import/reddit" && request.method === "POST") {
        const body = await readJson(request, 8 * 1024);
        return importRedditSource(body, request, env);
    }
    if (url.pathname === "/v1/activity" && request.method === "POST") {
        const analyticsPreference=await env.DB.prepare("SELECT allowed,action_flags FROM engagement_preferences WHERE user_id=?").bind(user.id).first();
        if(Number(analyticsPreference?.allowed)!==1)return json({ok:true,analyticsRecorded:false},200,request,env);
        const body = await readOptionalJson(request, 8 * 1024);
        return recordActivity(user.id, body, request, env);
    }
    if (url.pathname === "/v1/acquisition" && request.method === "PUT") {
        const analyticsPreference=await env.DB.prepare("SELECT allowed,detailed_allowed FROM engagement_preferences WHERE user_id=?").bind(user.id).first();
        if(Number(analyticsPreference?.allowed)!==1||Number(analyticsPreference?.detailed_allowed)!==1)return json({ok:true,analyticsRecorded:false},200,request,env);
        const body = await readJson(request, 8 * 1024);
        return putAcquisition(user.id, body, request, env);
    }
    if (url.pathname === "/v1/events" && request.method === "POST") {
        const analyticsPreference=await env.DB.prepare("SELECT allowed,detailed_allowed FROM engagement_preferences WHERE user_id=?").bind(user.id).first();
        if(Number(analyticsPreference?.allowed)!==1||Number(analyticsPreference?.detailed_allowed)!==1)return json({ok:true,analyticsRecorded:false},200,request,env);
        const body = await readJson(request, 8 * 1024);
        return recordProductEvent(user.id, body, request, env);
    }
    if (url.pathname === "/v1/session" && request.method === "DELETE") {
        await deleteSession(request, env);
        return json({ ok: true }, 200, request, env);
    }
    if (url.pathname === "/v1/backup/meta" && request.method === "GET") {
        return getBackupMeta(user.id, request, env);
    }
    if (url.pathname === "/v1/backup" && request.method === "GET") {
        return getBackup(user.id, request, env);
    }
    if (url.pathname === "/v1/backup" && request.method === "PUT") {
        // Record only aggregate service reliability outcomes. No account, content,
        // device, or analytics identifiers are stored in this counter.
        let status = 500;
        try {
            const body = await readJson(request, MAX_BACKUP_BYTES + 64 * 1024);
            const response = await putBackup(user.id, body, request, env);
            status = response.status;
            return response;
        } catch(error) {
            status = error instanceof HttpError ? error.status : 500;
            throw error;
        } finally {
            const record = recordBackupOutcome(env.DB, localDateKey(Date.now(),analyticsTimeZone(env)),status).catch(()=>{});
            if(ctx?.waitUntil) ctx.waitUntil(record); else await record;
        }
    }
    if (url.pathname === "/v1/account" && request.method === "DELETE") {
        try {
            await revokeStoredAppleCredential(user.id, env);
        } catch (error) {
            console.error(JSON.stringify({ event: "apple_revocation_failed", userId: user.id, message: String(error?.message || error) }));
            return json({ error: "Apple authorization could not be revoked. Please try deleting the account again." }, 503, request, env);
        }
        await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id).run();
        return json({ ok: true }, 200, request, env);
    }
    return json({ error: "Not found." }, 404, request, env);
}


function sanitizeWorkoutShareValue(value, depth = 0) {
    if (depth > 40) return null;
    if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
    if (Array.isArray(value)) return value.map(item => sanitizeWorkoutShareValue(item, depth + 1));
    if (!value || typeof value !== "object") return null;

    const output = {};
    for (const [key, child] of Object.entries(value)) {
        if (WORKOUT_SHARE_DANGEROUS_KEYS.has(key) || WORKOUT_SHARE_PRIVATE_KEYS.has(key)) continue;
        output[key] = sanitizeWorkoutShareValue(child, depth + 1);
    }
    return output;
}

function normalizeWorkoutSharePackage(input) {
    if (!input || typeof input !== "object" || input.kind !== "levelup-workout" || Number(input.version) !== 1) return null;
    const clean = sanitizeWorkoutShareValue(input);
    const plan = clean && clean.plan;
    if (!plan || typeof plan !== "object" || Array.isArray(plan)) return null;

    plan.name = limitedText(plan.name, 120) || "Shared Workout";
    if (!Array.isArray(plan.days) || plan.days.length < 1 || plan.days.length > 14) return null;

    for (const day of plan.days) {
        if (!day || typeof day !== "object" || Array.isArray(day) || !Array.isArray(day.exercises) || day.exercises.length > 60) return null;
        day.name = limitedText(day.name, 120) || "Workout Day";
        for (const exercise of day.exercises) {
            if (!exercise || typeof exercise !== "object" || Array.isArray(exercise)) return null;
            exercise.id = limitedText(exercise.id, 160);
            if (!exercise.id) return null;
            if (exercise.reps != null) exercise.reps = limitedText(exercise.reps, 80);
            if (exercise.sets != null) exercise.sets = Math.max(0, Math.min(30, Number(exercise.sets) || 0));
        }
    }

    clean.customExercises = Array.isArray(clean.customExercises)
        ? clean.customExercises
            .filter(exercise => exercise && typeof exercise === "object" && !Array.isArray(exercise))
            .filter(exercise => String(exercise.id || "").startsWith("custom-"))
            .slice(0, 100)
        : [];

    const payloadJson = JSON.stringify(clean);
    if (new TextEncoder().encode(payloadJson).byteLength > WORKOUT_SHARE_MAX_BYTES) return null;
    return { clean, payloadJson };
}

function createWorkoutShareCode() {
    const bytes = new Uint8Array(WORKOUT_SHARE_CODE_LENGTH);
    crypto.getRandomValues(bytes);
    return [...bytes].map(byte => WORKOUT_SHARE_ALPHABET[byte % WORKOUT_SHARE_ALPHABET.length]).join("");
}

async function createWorkoutShare(body, request, env) {
    const normalized = normalizeWorkoutSharePackage(body && body.workout ? body.workout : body);
    if (!normalized) return json({ error: "Workout share data is not valid." }, 400, request, env);

    const rateKey = await authRateKey("workout-share", "device", request);
    if (await isRateLimited(rateKey, request, env)) {
        return json({ error: "Too many workout shares were created from this device. Try again shortly." }, 429, request, env);
    }

    const creator = await requireUser(request, env);
    const now = new Date();
    const createdAt = now.toISOString();
    const expiresAt = new Date(now.getTime() + WORKOUT_SHARE_LIFETIME_MS).toISOString();
    await env.DB.prepare("DELETE FROM workout_shares WHERE expires_at <= ?").bind(createdAt).run();

    let code = "";
    let inserted = false;
    for (let attempt = 0; attempt < 8 && !inserted; attempt += 1) {
        code = createWorkoutShareCode();
        try {
            await env.DB.prepare(
                "INSERT INTO workout_shares (code, payload_json, creator_user_id, created_at, expires_at, open_count) VALUES (?, ?, ?, ?, ?, 0)"
            ).bind(code, normalized.payloadJson, creator && creator.id ? creator.id : null, createdAt, expiresAt).run();
            inserted = true;
        }
        catch (error) {
            const message = String(error && error.message ? error.message : error);
            if (!/unique|constraint/i.test(message)) throw error;
        }
    }

    if (!inserted) return json({ error: "A share link could not be created. Try again." }, 503, request, env);
    await recordRateFailure(rateKey, env);

    return json({
        code,
        url: WORKOUT_SHARE_PUBLIC_ORIGIN + "/w/" + code,
        expiresAt
    }, 201, request, env);
}

async function getWorkoutShare(rawCode, request, env) {
    const code = String(rawCode || "").toUpperCase();
    if (!/^[A-Z2-9]{7}$/.test(code)) {
        return json({ error: "Workout share not found." }, 404, request, env);
    }

    const now = new Date().toISOString();
    const row = await env.DB.prepare(
        "SELECT payload_json, expires_at FROM workout_shares WHERE code = ? AND expires_at > ?"
    ).bind(code, now).first();
    if (!row) return json({ error: "This workout share has expired or does not exist." }, 404, request, env);

    let workout;
    try { workout = JSON.parse(row.payload_json); }
    catch { return json({ error: "This workout share could not be read." }, 500, request, env); }

    await env.DB.prepare("UPDATE workout_shares SET open_count = open_count + 1 WHERE code = ?").bind(code).run();
    return json({ code, workout, expiresAt: row.expires_at }, 200, request, env);
}

function workoutShareLanding(rawCode) {
    const code = String(rawCode || "").toUpperCase();
    const deepLink = "leveluphypertrophy://workout/import?id=" + encodeURIComponent(code);
    const appStore = "https://apps.apple.com/ca/app/level-up-workout-nutrition/id6810024008";
    const webApp = "https://app.leveluphypertrophy.com/?workoutShare=" + encodeURIComponent(code);
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
        <meta name="theme-color" content="#f7f8fa" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#0d0d0f" media="(prefers-color-scheme:dark)">
        <meta name="description" content="Review a shared Level Up workout, including its training plan, muscle focus and exercise breakdown.">
        <meta property="og:title" content="Shared workout · Level Up"><meta property="og:description" content="Explore the workout and add your own copy to Level Up."><meta property="og:image" content="https://leveluphypertrophy.com/favicon.png">
        <link rel="icon" href="https://leveluphypertrophy.com/favicon.png"><title>Shared workout | Level Up</title>
        <style>:root{color-scheme:light dark;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Arial,sans-serif;--bg:#f7f8fa;--card:#fff;--line:#dce1e8;--ink:#111318;--muted:#5e6878;--accent:#2466cf;--soft:#e8f0fc}*{box-sizing:border-box}body{margin:0;min-height:100dvh;background:var(--bg);color:var(--ink);padding:max(24px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom));display:grid;place-items:center}main{width:min(100%,460px);background:var(--card);border:1px solid var(--line);border-radius:24px;padding:28px 22px;box-shadow:0 12px 36px #1829470d}.brand{display:flex;align-items:center;gap:12px;font-weight:850;font-size:22px;letter-spacing:-.045em}.brand img{width:52px;height:52px;border-radius:14px;display:block}h1{font-size:30px;line-height:1.13;letter-spacing:-.045em;margin:28px 0 10px}p{font-size:16px;line-height:1.55;color:var(--muted);margin:0 0 24px}.actions{display:grid;gap:10px}a,button{display:flex;justify-content:center;align-items:center;min-height:52px;padding:12px 16px;border:1px solid var(--line);border-radius:12px;font:inherit;font-weight:750;color:var(--ink);background:var(--card);text-decoration:none;text-align:center;cursor:pointer}.open{background:#347ff1;border-color:#347ff1;color:#071426}.preview{background:var(--soft);color:var(--accent);border-color:transparent}small{display:block;color:var(--muted);font-size:13px;margin-top:20px;text-align:center}a:focus-visible,button:focus-visible{outline:3px solid #75abff;outline-offset:3px}[hidden]{display:none!important}@media(prefers-color-scheme:dark){:root{--bg:#0d0d0f;--card:#16171a;--line:#303138;--ink:#f4f5f8;--muted:#a5a8b2;--accent:#80b4ff;--soft:#192a40}}</style></head>
        <body><main><div class="brand"><img src="https://leveluphypertrophy.com/assets/level-up-site-logo.svg?v=elevate-109" alt="" width="52" height="52"><span>Level Up</span></div><h1>Your next workout starts here.</h1>
        <p>Review the complete shared workout and add your own copy to My Workouts.</p>
        <div class="actions"><a class="open" href="${deepLink}">View workout in Level Up</a>
        <a class="preview" href="${webApp}">View workout in browser</a>
        <a href="${appStore}">Download Level Up on the App Store</a></div>
        <small>Share code: ${code}</small></main></body></html>`;
    return new Response(html, {
        status: 200, headers: {
            "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"
        }
    });
}

async function createGoogleSession(body, request, env) {
    const credential = typeof body?.credential === "string" ? body.credential : "";
    if (!credential || credential.length > 10000) return json({ error: "Google sign-in credential is required." }, 400, request, env);

    const verification = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!verification.ok) return json({ error: "Google sign-in could not be verified." }, 401, request, env);
    const profile = await verification.json();
    if (profile.aud !== env.GOOGLE_CLIENT_ID || String(profile.email_verified) !== "true" || !profile.sub || !profile.email) {
        return json({ error: "Google sign-in is not valid for Level Up." }, 401, request, env);
    }

    const email = normalizeEmail(profile.email);
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
    const userId = existing?.id || profile.sub;
    const now = new Date().toISOString();
    const metadata = authClientMetadata(body, request);
    await env.DB.prepare(`
        INSERT INTO users (
            id, email, display_name, avatar_url, created_at, updated_at,
            signup_platform, signup_app_version, signup_app_build, first_ios_at, first_pwa_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            email = excluded.email,
            display_name = excluded.display_name,
            avatar_url = excluded.avatar_url,
            updated_at = excluded.updated_at
    `).bind(
        userId, email, profile.name || null, profile.picture || null, now, now,
        metadata.platform,
        metadata.appVersion || null,
        metadata.appBuild || null,
        metadata.platform === "ios" ? now : null,
        metadata.platform === "pwa" ? now : null
    ).run();
    await claimReservedLifetimePro(env.DB,userId,email);
    return issueSession(
        userId,
        { id: userId, email, display_name: profile.name, avatar_url: profile.picture, beta_status: "active" },
        request,
        env,
        body
    );
}

// Web coaching login intentionally never creates a user or matches users by email.
// Only a verified Apple identifier already used by the native Level Up app can sign in.
async function createExistingAppleWebSession(body, request, env) {
    const clientId = String(env.APPLE_WEB_CLIENT_ID || "").trim();
    const redirectURI = String(env.APPLE_WEB_REDIRECT_URI || "").trim();
    if (!clientId || redirectURI !== "https://leveluphypertrophy.com/coach-join.html") {
        return json({ error: "Sign in with Apple for the website is not configured." }, 503, request, env);
    }
    const identityToken = typeof body?.identityToken === "string" ? body.identityToken : "";
    const authorizationCode = typeof body?.authorizationCode === "string" ? body.authorizationCode : "";
    const nonce = typeof body?.nonce === "string" ? body.nonce : "";
    if (!identityToken || identityToken.length > 16000 ||
        !authorizationCode || authorizationCode.length > 8000 ||
        !/^[a-f0-9]{64}$/.test(nonce)) {
        return json({ error: "A valid Apple web sign-in is required." }, 400, request, env);
    }
    let claims;
    try {
        claims = await verifyAppleIdentityToken(identityToken, nonce, env, clientId);
        // A one-time authorization code must be redeemed successfully to prevent
        // repeated use of a captured ID token before its expiry.
        const tokenResponse = await exchangeAppleAuthorizationCode(authorizationCode, env, clientId, redirectURI);
        if (typeof tokenResponse?.id_token !== "string") throw new Error("Missing exchanged identity token");
        const exchanged = await verifyAppleIdentityToken(tokenResponse.id_token, nonce, env, clientId);
        if (exchanged.sub !== claims.sub) throw new Error("Apple identity mismatch");
    } catch (error) {
        console.error(JSON.stringify({ event: "apple_coach_web_signin_failed", message: String(error?.message || error) }));
        return json({ error: "Apple sign-in could not be verified." }, 401, request, env);
    }
    const existing = await env.DB.prepare(
        "SELECT id,email,display_name,avatar_url FROM users WHERE id=? LIMIT 1"
    ).bind(`apple:${claims.sub}`).first();
    if (!existing) return json({
        error: "This Apple ID is not linked to an existing Level Up account. Sign in with the same Apple ID used in the iOS app; no new account was created."
    }, 404, request, env);
    return issueSession(existing.id, { ...existing, beta_status: "active" },
        request, env, { platform: "pwa" });
}

async function createAppleSession(body, request, env) {
    const identityToken = typeof body?.identityToken === "string" ? body.identityToken : "";
    const authorizationCode = typeof body?.authorizationCode === "string" ? body.authorizationCode : "";
    const nonce = typeof body?.nonce === "string" ? body.nonce : "";
    if (!identityToken || identityToken.length > 16000 || authorizationCode.length > 8000 || !nonce || nonce.length > 256) {
        return json({ error: "Apple sign-in credential is required." }, 400, request, env);
    }

    let profile;
    try { profile = await verifyAppleIdentityToken(identityToken, nonce, env); }
    catch (error) {
        console.error(JSON.stringify({ event: "apple_signin_failed", message: String(error?.message || error) }));
        return json({ error: "Apple sign-in could not be verified." }, 401, request, env);
    }

    const appleId = `apple:${profile.sub}`;
    const email = normalizeEmail(profile.email);
    const suppliedName = limitedText(body?.name, 120);
    const existing = await env.DB.prepare("SELECT id, email, display_name, avatar_url FROM users WHERE id = ? OR email = ? LIMIT 1")
        .bind(appleId, email).first();
    const userId = existing?.id || appleId;
    const now = new Date().toISOString();
    const metadata = authClientMetadata(body, request, "ios");
    let encryptedRefreshToken = "";
    if (authorizationCode) {
        try {
            const refreshToken = await exchangeAppleAuthorizationCode(authorizationCode, env);
            encryptedRefreshToken = await encryptAppleRefreshToken(refreshToken, env);
        } catch (error) {
            console.error(JSON.stringify({ event: "apple_token_exchange_failed", message: String(error?.message || error) }));
            return json({ error: "Apple sign-in could not finish securely. Please try again." }, 503, request, env);
        }
    }

    const statements = [
        env.DB.prepare(`
            INSERT INTO users (
                id, email, display_name, avatar_url, created_at, updated_at,
                signup_platform, signup_app_version, signup_app_build, first_ios_at, first_pwa_at
            )
            VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                email = COALESCE(NULLIF(excluded.email, ''), users.email),
                display_name = COALESCE(NULLIF(excluded.display_name, ''), users.display_name),
                updated_at = excluded.updated_at
        `).bind(
            userId,
            email || existing?.email || `${profile.sub}@privaterelay.appleid.com`,
            suppliedName || existing?.display_name || null,
            now,
            now,
            metadata.platform,
            metadata.appVersion || null,
            metadata.appBuild || null,
            now,
            null
        )
    ];
    if (encryptedRefreshToken) {
        statements.push(env.DB.prepare(`
            INSERT INTO apple_credentials (user_id, encrypted_refresh_token, created_at, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                encrypted_refresh_token = excluded.encrypted_refresh_token,
                updated_at = excluded.updated_at
        `).bind(userId, encryptedRefreshToken, now, now));
    }
    await env.DB.batch(statements);
    if (String(profile.email_verified) === 'true' && email) await claimReservedLifetimePro(env.DB,userId,email);
    return issueSession(userId, {
        id: userId,
        email: email || existing?.email,
        display_name: suppliedName || existing?.display_name,
        avatar_url: existing?.avatar_url,
        beta_status: "active"
    }, request, env, { ...body, platform: "ios" });
}

async function verifyAppleIdentityToken(token, nonce, env, audienceOverride = "") {
    const parts = token.split(".");
    if (parts.length !== 3) throw new Error("Malformed Apple identity token");
    const header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[1])));
    if (header.alg !== "RS256" || !header.kid) throw new Error("Unsupported Apple token");

    const keys = await appleVerificationKeys();
    const jwk = keys.find(key => key.kid === header.kid && key.kty === "RSA");
    if (!jwk) throw new Error("Apple signing key not found");
    const publicKey = await crypto.subtle.importKey(
        "jwk", jwk,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false, ["verify"]
    );
    const validSignature = await crypto.subtle.verify(
        "RSASSA-PKCS1-v1_5", publicKey,
        base64UrlToBytes(parts[2]),
        new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    if (!validSignature) throw new Error("Invalid Apple token signature");

    const now = Math.floor(Date.now() / 1000);
    const expectedAudience = audienceOverride || env.APPLE_CLIENT_ID || "com.leveluphypertrophy.app";
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== APPLE_TOKEN_ISSUER || !audiences.includes(expectedAudience) || Number(claims.exp) <= now || Number(claims.iat) > now + 60 || !claims.sub) {
        throw new Error("Apple token claims are not valid");
    }
    if (claims.nonce !== await sha256(nonce)) throw new Error("Apple token nonce is not valid");
    return claims;
}

async function appleVerificationKeys() {
    if (appleKeyCache.expiresAt > Date.now() && appleKeyCache.keys.length) return appleKeyCache.keys;
    const response = await fetch("https://appleid.apple.com/auth/keys");
    if (!response.ok) throw new Error("Apple verification keys are unavailable");
    const body = await response.json();
    const keys = Array.isArray(body?.keys) ? body.keys : [];
    if (!keys.length) throw new Error("Apple verification keys are empty");
    appleKeyCache = { keys, expiresAt: Date.now() + 6 * 60 * 60 * 1000 };
    return keys;
}

async function exchangeAppleAuthorizationCode(authorizationCode, env, clientOverride = "", redirectURI = "") {
    const clientId = clientOverride || env.APPLE_CLIENT_ID || "com.leveluphypertrophy.app";
    const clientSecret = clientOverride ? await createAppleClientSecret(env, clientId) : env.APPLE_CLIENT_SECRET || await createAppleClientSecret(env, clientId);
    const response = await fetch("https://appleid.apple.com/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            code: authorizationCode,
            grant_type: "authorization_code",
            ...(redirectURI ? { redirect_uri: redirectURI } : {})
        })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || typeof payload?.refresh_token !== "string") {
        throw new Error(payload?.error || "Apple did not return a refresh token");
    }
    return clientOverride ? payload : payload.refresh_token;
}

async function revokeStoredAppleCredential(userId, env) {
    const credential = await env.DB.prepare(
        "SELECT encrypted_refresh_token FROM apple_credentials WHERE user_id = ?"
    ).bind(userId).first();
    if (!credential?.encrypted_refresh_token) return;
    const refreshToken = await decryptAppleRefreshToken(credential.encrypted_refresh_token, env);
    const clientId = env.APPLE_CLIENT_ID || "com.leveluphypertrophy.app";
    const clientSecret = env.APPLE_CLIENT_SECRET || await createAppleClientSecret(env, clientId);
    const response = await fetch("https://appleid.apple.com/auth/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            token: refreshToken,
            token_type_hint: "refresh_token"
        })
    });
    if (!response.ok) throw new Error(`Apple revocation failed (${response.status})`);
}

async function createAppleClientSecret(env, clientId) {
    const teamId = String(env.APPLE_TEAM_ID || "").trim();
    const keyId = String(env.APPLE_KEY_ID || "").trim();
    const privateKey = String(env.APPLE_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();
    if (!teamId || !keyId || !privateKey) throw new Error("Apple server credentials are not configured");
    const now = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ alg: "ES256", kid: keyId })));
    const claims = base64UrlEncode(new TextEncoder().encode(JSON.stringify({
        iss: teamId,
        iat: now,
        exp: now + 300,
        aud: APPLE_TOKEN_ISSUER,
        sub: clientId
    })));
    const keyBytes = base64ToBytes(privateKey
        .replace("-----BEGIN PRIVATE KEY-----", "")
        .replace("-----END PRIVATE KEY-----", "")
        .replace(/\s/g, ""));
    const key = await crypto.subtle.importKey(
        "pkcs8",
        keyBytes,
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["sign"]
    );
    const signingInput = `${header}.${claims}`;
    const signature = await crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        key,
        new TextEncoder().encode(signingInput)
    );
    return `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;
}

async function encryptAppleRefreshToken(refreshToken, env) {
    const key = await appleEncryptionKey(env, ["encrypt"]);
    const iv = new Uint8Array(12);
    crypto.getRandomValues(iv);
    const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(refreshToken)
    );
    return `v1.${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(ciphertext))}`;
}

async function decryptAppleRefreshToken(value, env) {
    const [version, iv, ciphertext] = String(value || "").split(".");
    if (version !== "v1" || !iv || !ciphertext) throw new Error("Stored Apple credential is invalid");
    const key = await appleEncryptionKey(env, ["decrypt"]);
    const plaintext = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: base64UrlToBytes(iv) },
        key,
        base64UrlToBytes(ciphertext)
    );
    return new TextDecoder().decode(plaintext);
}

async function appleEncryptionKey(env, usages) {
    const encoded = String(env.APPLE_TOKEN_ENCRYPTION_KEY || "").trim();
    if (!encoded) throw new Error("Apple token encryption is not configured");
    const raw = base64UrlToBytes(encoded);
    if (raw.byteLength !== 32) throw new Error("Apple token encryption key must contain 32 bytes");
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, usages);
}

function base64UrlEncode(bytes) {
    return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value) {
    const normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
    return base64ToBytes(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
}

async function createEmailAccount(body, request, env) {
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email) return json({ error: "Enter a valid email address." }, 400, request, env);
    const passwordError = validatePassword(password);
    if (passwordError) return json({ error: passwordError }, 400, request, env);

    const rateKey = await authRateKey("signup", email, request);
    if (await isRateLimited(rateKey, request, env)) {
        return json({ error: "Too many attempts. Wait 15 minutes and try again." }, 429, request, env);
    }

    const existing = await env.DB.prepare(`
        SELECT users.id, password_credentials.user_id AS password_user_id
        FROM users
        LEFT JOIN password_credentials ON password_credentials.user_id = users.id
        WHERE users.email = ?
    `).bind(email).first();
    if (existing) {
        await recordRateFailure(rateKey, env);
        const message = existing.password_user_id
            ? "An account already exists for this email. Sign in instead."
            : "This email already uses Google sign-in. Continue with Google.";
        return json({ error: message }, 409, request, env);
    }

    const userId = `email:${crypto.randomUUID()}`;
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const passwordHash = await derivePasswordHash(password, salt, PASSWORD_ITERATIONS);
    const now = new Date().toISOString();
    const metadata = authClientMetadata(body, request);

    try {
        await env.DB.batch([
            env.DB.prepare(`
                INSERT INTO users (
                    id, email, display_name, avatar_url, created_at, updated_at,
                    signup_platform, signup_app_version, signup_app_build, first_ios_at, first_pwa_at
                )
                VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?)
            `).bind(
                userId, email, now, now,
                metadata.platform,
                metadata.appVersion || null,
                metadata.appBuild || null,
                metadata.platform === "ios" ? now : null,
                metadata.platform === "pwa" ? now : null
            ),
            env.DB.prepare(`
                INSERT INTO password_credentials
                    (user_id, password_hash, password_salt, iterations, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
            `).bind(userId, bytesToBase64(passwordHash), bytesToBase64(salt), PASSWORD_ITERATIONS, now, now)
        ]);
    }
    catch (error) {
        console.error(JSON.stringify({ event: "email_signup_failed", message: String(error?.message || error) }));
        await recordRateFailure(rateKey, env);
        return json({ error: "This email could not be registered. Try signing in instead." }, 409, request, env);
    }

    await clearRateLimit(rateKey, env);
    return issueSession(
        userId,
        { id: userId, email, display_name: null, avatar_url: null, beta_status: "active" },
        request,
        env,
        body
    );
}

async function createEmailSession(body, request, env) {
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password || password.length > PASSWORD_MAX_LENGTH) {
        return json({ error: "Email or password is incorrect." }, 401, request, env);
    }

    const rateKey = await authRateKey("login", email, request);
    if (await isRateLimited(rateKey, request, env)) {
        return json({ error: "Too many attempts. Wait 15 minutes and try again." }, 429, request, env);
    }

    const account = await env.DB.prepare(`
        SELECT users.id, users.email, users.display_name, users.avatar_url, users.beta_status,
               password_credentials.password_hash, password_credentials.password_salt,
               password_credentials.iterations
        FROM users
        JOIN password_credentials ON password_credentials.user_id = users.id
        WHERE users.email = ? AND users.beta_status = 'active'
    `).bind(email).first();

    let valid = false;
    if (account?.password_hash && account?.password_salt) {
        const salt = base64ToBytes(account.password_salt);
        const candidate = await derivePasswordHash(password, salt, Number(account.iterations));
        valid = constantTimeEqual(candidate, base64ToBytes(account.password_hash));
    }

    if (!valid) {
        await recordRateFailure(rateKey, env);
        return json({ error: "Email or password is incorrect." }, 401, request, env);
    }

    await clearRateLimit(rateKey, env);
    return issueSession(account.id, account, request, env, body);
}

async function createPasswordCredential(user, body, request, env) {
    const password = typeof body?.password === "string" ? body.password : "";
    const passwordError = validatePassword(password);
    if (passwordError) return json({ error: passwordError }, 400, request, env);

    const existing = await env.DB.prepare(
        "SELECT user_id FROM password_credentials WHERE user_id = ?"
    ).bind(user.id).first();
    if (existing) {
        return json({ error: "A Level Up password is already configured for this account." }, 409, request, env);
    }

    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const passwordHash = await derivePasswordHash(password, salt, PASSWORD_ITERATIONS);
    const now = new Date().toISOString();
    try {
        await env.DB.prepare(`
            INSERT INTO password_credentials
                (user_id, password_hash, password_salt, iterations, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
        `).bind(
            user.id,
            bytesToBase64(passwordHash),
            bytesToBase64(salt),
            PASSWORD_ITERATIONS,
            now,
            now
        ).run();
    }
    catch (error) {
        console.error(JSON.stringify({ event: "password_link_failed", userId: user.id, message: String(error?.message || error) }));
        return json({ error: "A Level Up password could not be created for this account." }, 409, request, env);
    }
    return json({ ok: true }, 201, request, env);
}

async function createAccountTransferCode(user, request, env) {
    const code = createReadableTransferCode();
    const codeHash = await sha256(normalizeTransferCode(code));
    const now = new Date();
    const createdAt = now.toISOString();
    const expiresAt = new Date(now.getTime() + TRANSFER_CODE_LIFETIME_MS).toISOString();
    await env.DB.batch([
        env.DB.prepare("DELETE FROM account_transfer_codes WHERE user_id = ? OR expires_at <= ?")
            .bind(user.id, createdAt),
        env.DB.prepare(`
            INSERT INTO account_transfer_codes (code_hash, user_id, expires_at, used_at, created_at)
            VALUES (?, ?, ?, NULL, ?)
        `).bind(codeHash, user.id, expiresAt, createdAt)
    ]);
    return json({ code, expiresAt }, 201, request, env);
}

async function redeemAccountTransferCode(body, request, env) {
    const code = normalizeTransferCode(body?.code);
    const rateKey = await authRateKey("transfer", "device", request);
    if (await isRateLimited(rateKey, request, env)) {
        return json({ error: "Too many attempts. Wait 15 minutes and try again." }, 429, request, env);
    }
    if (!/^[A-Z2-9]{8}$/.test(code)) {
        await recordRateFailure(rateKey, env);
        return json({ error: "That transfer code is not valid." }, 401, request, env);
    }

    const codeHash = await sha256(code);
    const now = new Date().toISOString();
    const account = await env.DB.prepare(`
        SELECT users.id, users.email, users.display_name, users.avatar_url, users.beta_status,
               EXISTS(SELECT 1 FROM password_credentials WHERE password_credentials.user_id = users.id) AS has_password
        FROM account_transfer_codes
        JOIN users ON users.id = account_transfer_codes.user_id
        WHERE account_transfer_codes.code_hash = ?
          AND account_transfer_codes.used_at IS NULL
          AND account_transfer_codes.expires_at > ?
          AND users.beta_status = 'active'
    `).bind(codeHash, now).first();
    if (!account) {
        await recordRateFailure(rateKey, env);
        return json({ error: "That code has expired or was already used." }, 401, request, env);
    }

    const consumed = await env.DB.prepare(`
        UPDATE account_transfer_codes SET used_at = ?
        WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?
    `).bind(now, codeHash, now).run();
    if (Number(consumed?.meta?.changes) !== 1) {
        await recordRateFailure(rateKey, env);
        return json({ error: "That code has expired or was already used." }, 401, request, env);
    }

    await clearRateLimit(rateKey, env);
    return issueSession(account.id, account, request, env, body);
}

function normalizeTransferCode(value) {
    return typeof value === "string" ? value.toUpperCase().replace(/[^A-Z2-9]/g, "") : "";
}

function createReadableTransferCode() {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    const raw = [...bytes].map(byte => TRANSFER_CODE_ALPHABET[byte % TRANSFER_CODE_ALPHABET.length]).join("");
    return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

async function issueSession(userId, user, request, env, clientMetadata = {}) {
    const now = new Date().toISOString();
    const metadata = authClientMetadata(clientMetadata, request);
    const token = createToken();
    const tokenHash = await sha256(token);
    const expiresAt = SESSION_EXPIRES_AT;
    await env.DB.batch([
        env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
        env.DB.prepare(`
            UPDATE users SET
                last_active_at = ?,
                first_ios_at = CASE WHEN ? = 'ios' THEN COALESCE(first_ios_at, ?) ELSE first_ios_at END,
                first_pwa_at = CASE WHEN ? = 'pwa' THEN COALESCE(first_pwa_at, ?) ELSE first_pwa_at END
            WHERE id = ?
        `).bind(now, metadata.platform, now, metadata.platform, now, userId),
        env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
            .bind(tokenHash, userId, expiresAt, now)
    ]);
    return json({ token, expiresAt, user: publicUser(user) }, 201, request, env);
}

function normalizeEmail(value) {
    if (typeof value !== "string") return "";
    const email = value.trim().toLowerCase();
    if (email.length < 3 || email.length > 254) return "";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

function validatePassword(password) {
    if (password.length < PASSWORD_MIN_LENGTH) return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
    if (password.length > PASSWORD_MAX_LENGTH) return `Password must be no more than ${PASSWORD_MAX_LENGTH} characters.`;
    return "";
}

async function derivePasswordHash(password, salt, iterations) {
    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt, iterations },
        key,
        256
    );
    return new Uint8Array(bits);
}

function constantTimeEqual(left, right) {
    const length = Math.max(left.length, right.length);
    let difference = left.length ^ right.length;
    for (let index = 0; index < length; index += 1) {
        difference |= (left[index] || 0) ^ (right[index] || 0);
    }
    return difference === 0;
}

function bytesToBase64(bytes) {
    return btoa(String.fromCharCode(...bytes));
}

function base64ToBytes(value) {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

async function authRateKey(purpose, email, request) {
    const address = request.headers.get("CF-Connecting-IP") || "unknown";
    return sha256(`${purpose}|${email}|${address}`);
}

async function isRateLimited(rateKey, request, env) {
    const row = await env.DB.prepare(
        "SELECT attempts, window_started_at FROM auth_rate_limits WHERE rate_key = ?"
    ).bind(rateKey).first();
    if (!row) return false;
    const windowAge = Date.now() - Date.parse(row.window_started_at);
    if (!Number.isFinite(windowAge) || windowAge >= AUTH_RATE_WINDOW_MS) {
        await clearRateLimit(rateKey, env);
        return false;
    }
    return Number(row.attempts) >= AUTH_RATE_MAX_FAILURES;
}

async function recordRateFailure(rateKey, env) {
    const now = new Date().toISOString();
    const row = await env.DB.prepare(
        "SELECT attempts, window_started_at FROM auth_rate_limits WHERE rate_key = ?"
    ).bind(rateKey).first();
    const expired = !row || Date.now() - Date.parse(row.window_started_at) >= AUTH_RATE_WINDOW_MS;
    if (expired) {
        await env.DB.prepare(`
            INSERT INTO auth_rate_limits (rate_key, attempts, window_started_at, updated_at)
            VALUES (?, 1, ?, ?)
            ON CONFLICT(rate_key) DO UPDATE SET
                attempts = 1,
                window_started_at = excluded.window_started_at,
                updated_at = excluded.updated_at
        `).bind(rateKey, now, now).run();
        return;
    }
    await env.DB.prepare(
        "UPDATE auth_rate_limits SET attempts = attempts + 1, updated_at = ? WHERE rate_key = ?"
    ).bind(now, rateKey).run();
}

async function clearRateLimit(rateKey, env) {
    await env.DB.prepare("DELETE FROM auth_rate_limits WHERE rate_key = ?").bind(rateKey).run();
}

async function requireUser(request, env) {
    const token = bearerToken(request);
    if (!token) return null;
    const tokenHash = await sha256(token);
    const row = await env.DB.prepare(`
        SELECT users.id, users.email, users.display_name, users.avatar_url, users.beta_status,
               users.last_active_at, users.created_at,
               EXISTS(SELECT 1 FROM password_credentials WHERE password_credentials.user_id = users.id) AS has_password
        FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.beta_status = 'active'
    `).bind(tokenHash, new Date().toISOString()).first();
    return row || null;
}

async function searchUsdaFoods(userId, url, request, env, ctx) {
    const query = String(url.searchParams.get("q") || "").trim().replace(/\s+/g, " ");
    const restaurantMenu = url.searchParams.get("menu") === "1";
    const restaurantId = restaurantMenu ? String(url.searchParams.get("restaurant") || "").trim().toLowerCase() : "";
    const restaurantDefinition = restaurantId ? restaurantForId(restaurantId) : null;
    if (restaurantId && !restaurantDefinition) return json({ error: "This restaurant is not in the supported directory." }, 400, request, env);
    const countryCode = restaurantDefinition
        ? restaurantMarket(restaurantDefinition, normalizeRestaurantCountry(url.searchParams.get("country")))
        : normalizeRestaurantCountry(url.searchParams.get("country"));
    const restaurantQuery = restaurantDefinition?.searchName || query;
    const matchesRestaurant = food => restaurantMatchesRequest(food, query, restaurantId, countryCode);
    if (query.length < 2) return json({ error: "Enter at least 2 characters." }, 400, request, env);
    if (query.length > 80) return json({ error: "Food search is too long." }, 400, request, env);
    if (restaurantMenu) {
        const verifiedFoods = (await searchVerifiedFoods(restaurantQuery, env, countryCode, 500))
            .filter(matchesRestaurant);
        if (verifiedFoods.length) {
            return json({
                foods: verifiedFoods,
                source: "Level Up Verified",
                restaurant: restaurantDefinition ? restaurantResponseMetadata(restaurantDefinition, countryCode) : undefined,
                restaurantCatalogue: isCompleteVerifiedRestaurantCatalogue(query, verifiedFoods, restaurantId, countryCode)
            }, 200, request, env);
        }
    }
    const brandSearch = detectUsdaBrandSearch(restaurantQuery);
    const [verifiedCandidates, cachedExternalFoods, liveExternalResult] = await Promise.all([
        searchVerifiedFoods(restaurantQuery, env, countryCode),
        searchExternalFoodCache(restaurantQuery, env),
        fetchOpenFoodFactsSearch(restaurantQuery)
    ]);
    const verifiedFoods = restaurantMenu
        ? verifiedCandidates.filter(matchesRestaurant)
        : verifiedCandidates;
    const externalFoods = rankFoodNameMatches(
        mergeFoodResults(cachedExternalFoods, liveExternalResult.foods),
        restaurantQuery,
        brandSearch
    ).slice(0, 8);
    if (liveExternalResult.foods.length) {
        const cacheWrites = Promise.all(liveExternalResult.foods.map(food => writeExternalFoodCache(food.barcode, food, env)));
        if (ctx?.waitUntil) ctx.waitUntil(cacheWrites);
        else await cacheWrites;
    }
    const availableFoods = rankRestaurantFoods(mergeFoodResults(verifiedFoods, externalFoods), restaurantQuery, countryCode)
        .filter(food => !restaurantMenu || matchesRestaurant(food))
        .slice(0, 16);
    if (!env.USDA_FDC_API_KEY) {
        if (availableFoods.length) {
            return json({
                foods: availableFoods,
                source: foodSearchSource(verifiedFoods, [], externalFoods),
                warning: "USDA search is not configured; showing available catalogue foods."
            }, 200, request, env);
        }
        return json({ error: "USDA food search is not configured yet." }, 503, request, env);
    }

    const upstreamUrl = usdaFoodSearchUrl(env.USDA_FDC_API_KEY, restaurantQuery, 15);
    const brandUrl = brandSearch
        ? usdaFoodSearchUrl(env.USDA_FDC_API_KEY, brandSearch.usdaQuery, 50, "Branded")
        : null;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const brandController = brandUrl ? new AbortController() : null;
    const brandTimeout = brandController ? setTimeout(() => brandController.abort(), 4000) : null;
    let response;
    let brandResponse = null;
    try {
        const generalRequest = fetch(upstreamUrl, {
            headers: { "Accept": "application/json" },
            signal: controller.signal
        });
        const brandRequest = brandUrl
            ? fetch(brandUrl, { headers: { "Accept": "application/json" }, signal: brandController.signal })
                .catch(error => {
                    console.error(JSON.stringify({ event: "usda_brand_search_failed", brand: brandSearch.name, reason: error?.name === "AbortError" ? "timeout" : "network" }));
                    return null;
                })
            : Promise.resolve(null);
        [response, brandResponse] = await Promise.all([generalRequest, brandRequest]);
    }
    catch (error) {
        console.error(JSON.stringify({ event: "usda_food_search_failed", reason: error?.name === "AbortError" ? "timeout" : "network" }));
        if (availableFoods.length) {
            return json({
                foods: availableFoods,
                source: foodSearchSource(verifiedFoods, [], externalFoods),
                warning: "USDA is temporarily unavailable; showing available catalogue foods."
            }, 200, request, env);
        }
        return json({ error: "USDA food search is temporarily unavailable." }, 502, request, env);
    }
    finally {
        clearTimeout(timeout);
        if (brandTimeout) clearTimeout(brandTimeout);
    }

    if (!response.ok) {
        console.error(JSON.stringify({ event: "usda_food_search_failed", status: response.status }));
        if (availableFoods.length) {
            return json({
                foods: availableFoods,
                source: foodSearchSource(verifiedFoods, [], externalFoods),
                warning: "USDA is temporarily unavailable; showing available catalogue foods."
            }, 200, request, env);
        }
        const status = response.status === 429 ? 429 : 502;
        const message = response.status === 429
            ? "USDA search is busy. Wait a moment and try again."
            : "USDA food search is temporarily unavailable.";
        return json({ error: message }, status, request, env);
    }

    const payload = await response.json();
    const searchFoods = Array.isArray(payload?.foods) ? payload.foods : [];
    let brandFoods = [];
    if (brandResponse?.ok && brandSearch) {
        const brandPayload = await brandResponse.json().catch(() => ({}));
        brandFoods = rankUsdaBrandFoods(brandPayload?.foods, restaurantQuery, brandSearch);
    }
    else if (brandResponse && !brandResponse.ok) {
        console.error(JSON.stringify({ event: "usda_brand_search_failed", brand: brandSearch?.name, status: brandResponse.status }));
    }
    const usdaFoods = rankFoodNameMatches(
        dedupeUsdaFoods([...brandFoods, ...searchFoods].map(normalizeUsdaFood).filter(Boolean)),
        restaurantQuery,
        brandSearch
    );
    const foods = rankRestaurantFoods(mergeFoodResults(verifiedFoods, usdaFoods, externalFoods), restaurantQuery, countryCode)
        .filter(food => !restaurantMenu || matchesRestaurant(food))
        .slice(0, 16);
    const missWrite = recordFoodSearchCoverage(userId, query, countryCode, foods.length, verifiedFoods.length, env);
    if (ctx?.waitUntil) ctx.waitUntil(missWrite);
    else await missWrite;
    return json({
        foods,
        source: foodSearchSource(verifiedFoods, usdaFoods, externalFoods)
    }, 200, request, env);
}

export function isCompleteVerifiedRestaurantCatalogue(query, foods, restaurantId = "", countryCode = "CA") {
    const definition = restaurantForId(restaurantId);
    const identity = restaurantBrandIdentity(definition?.name || query);
    const expectedCount = new Map([
        ["mezza lebanese kitchen", MEZZA_FOODS.length],
        ["boston pizza", BOSTON_PIZZA_FOODS.length],
        ...Object.entries(COMPLETE_CANADIAN_RESTAURANT_CATALOGUE_COUNTS)
            .map(([brand, count]) => [restaurantBrandIdentity(brand), count]),
        ...Object.entries(COMPLETE_PRIORITY_RESTAURANT_CATALOGUE_COUNTS)
            .map(([brand, count]) => [restaurantBrandIdentity(brand), count])
    ]).get(identity);
    if (!expectedCount || !Array.isArray(foods)) return false;
    return foods.filter(food => restaurantMatchesRequest(food, query, restaurantId, countryCode)).length >= expectedCount;
}

export function restaurantBrandIdentity(value) {
    return directoryBrandIdentity(value);
}

export function restaurantBrandMatchesQuery(food, query) {
    const expected = restaurantBrandIdentity(query);
    const actual = restaurantBrandIdentity(food?.brand);
    return Boolean(expected && actual && expected === actual);
}

export function restaurantMatchesRequest(food, query, restaurantId = "", countryCode = "CA") {
    const definition = restaurantForId(restaurantId);
    const brandMatches = definition ? restaurantBrandMatches(food, definition) : restaurantBrandMatchesQuery(food, query);
    if (!brandMatches) return false;
    const foodCountry = normalizeRestaurantCountry(food?.countryCode || countryCode);
    return !food?.countryCode || foodCountry === normalizeRestaurantCountry(countryCode);
}

function restaurantResponseMetadata(definition, countryCode) {
    return {
        id: definition.id,
        name: definition.name,
        countryCode,
        nutritionSource: definition.nutritionSource || null
    };
}

function foodSearchSource(verifiedFoods, usdaFoods, externalFoods) {
    const sources = [];
    if (verifiedFoods.length) sources.push("Level Up Verified");
    if (usdaFoods.length) sources.push("USDA FoodData Central");
    if (externalFoods.length) sources.push("Open Food Facts");
    return sources.join(" + ");
}

async function getFoodByBarcode(value, request, env, ctx) {
    const barcode = normalizeBarcode(value);
    if (!isValidBarcode(barcode)) {
        return json({ error: "Enter a valid 8, 12, 13, or 14 digit barcode." }, 400, request, env);
    }

    const verifiedFood = await findVerifiedFoodByBarcode(barcode, env);
    if (verifiedFood) {
        return json({ food: verifiedFood, source: "Level Up Verified", barcode }, 200, request, env);
    }

    const cachedFood = await readExternalFoodCache(barcode, env);
    const openFoodFactsPromise = cachedFood
        ? Promise.resolve({ ok: true, food: cachedFood, status: 200, cached: true })
        : fetchOpenFoodFactsBarcode(barcode);
    const usdaPromise = env.USDA_FDC_API_KEY
        ? fetchUsdaFoodsByBarcode(env.USDA_FDC_API_KEY, barcode)
        : Promise.resolve({ ok: true, food: null, statuses: [] });
    const [openFoodFactsResult, usdaResult] = await Promise.all([openFoodFactsPromise, usdaPromise]);

    if (openFoodFactsResult.food && !openFoodFactsResult.cached && assessBarcodeFood(openFoodFactsResult.food).usable) {
        const cacheWrite = writeExternalFoodCache(barcode, openFoodFactsResult.food, env);
        if (ctx?.waitUntil) ctx.waitUntil(cacheWrite);
        else await cacheWrite;
    }

    const selection = barcodeFoodResponse([openFoodFactsResult.food, ...(usdaResult.foods || [])].filter(Boolean));
    if (selection) {
        const sources = selection.candidates.length
            ? "Multiple food catalogues"
            : selection.food.provenance?.sourceName || selection.food.dataType || "External food catalogue";
        return json({ ...selection, source: sources, barcode, cached: Boolean(openFoodFactsResult.cached) }, 200, request, env);
    }
    const statuses = [openFoodFactsResult.status, ...(usdaResult.statuses || [])];
    const busy = statuses.includes(429);
    const unavailable = !openFoodFactsResult.ok || usdaResult.ok === false;
    if (unavailable) return json({ error: busy ? "Food lookup is busy. Wait a moment and try again." : "Barcode lookup is temporarily unavailable.", barcode }, busy ? 429 : 502, request, env);
    return json({ error: "Product not found or its nutrition information is incomplete.", barcode }, 404, request, env);
}

const OPEN_FOOD_FACTS_CACHE_DAYS = 30;
const OPEN_FOOD_FACTS_CACHE_SCHEMA = 4;
const OPEN_FOOD_FACTS_USER_AGENT = "LevelUpHypertrophy/1.0 (support@leveluphypertrophy.com)";

async function fetchOpenFoodFactsBarcode(barcode) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = new URL(`https://world.openfoodfacts.org/api/v3.6/product/${encodeURIComponent(barcode)}.json`);
    url.searchParams.set("fields", [
        "code", "product_name", "product_name_en", "generic_name", "generic_name_en",
        "brands", "categories", "countries_tags", "quantity", "serving_size",
        "serving_quantity", "nutrition_data_per", "nutrition", "nutriments"
    ].join(","));
    try {
        const response = await fetch(url, {
            headers: { "Accept": "application/json", "User-Agent": OPEN_FOOD_FACTS_USER_AGENT },
            signal: controller.signal
        });
        if (response.status === 404) return { ok: true, food: null, status: response.status };
        if (!response.ok) {
            console.info(JSON.stringify({ event: "open_food_facts_barcode_unavailable", status: response.status, barcodeLength: barcode.length }));
            return { ok: false, food: null, status: response.status };
        }
        const payload = await response.json();
        return { ok: true, food: normalizeOpenFoodFactsProduct(payload?.product, barcode), status: response.status };
    }
    catch (error) {
        console.info(JSON.stringify({ event: "open_food_facts_barcode_unavailable", reason: error?.name === "AbortError" ? "timeout" : "network", barcodeLength: barcode.length }));
        return { ok: false, food: null, status: 0 };
    }
    finally {
        clearTimeout(timeout);
    }
}

async function fetchOpenFoodFactsSearch(query) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
    url.searchParams.set("search_terms", query);
    url.searchParams.set("search_simple", "1");
    url.searchParams.set("action", "process");
    url.searchParams.set("json", "1");
    url.searchParams.set("page_size", "10");
    url.searchParams.set("fields", [
        "code", "product_name", "product_name_en", "generic_name", "generic_name_en",
        "brands", "categories", "countries_tags", "quantity", "serving_size",
        "serving_quantity", "nutrition_data_per", "nutriments"
    ].join(","));
    try {
        const response = await fetch(url, {
            headers: { "Accept": "application/json", "User-Agent": OPEN_FOOD_FACTS_USER_AGENT },
            signal: controller.signal
        });
        if (!response.ok) {
            console.info(JSON.stringify({ event: "open_food_facts_search_unavailable", status: response.status }));
            return { ok: false, foods: [], status: response.status };
        }
        const payload = await response.json();
        return { ok: true, foods: normalizeOpenFoodFactsSearchProducts(payload), status: response.status };
    }
    catch (error) {
        console.info(JSON.stringify({ event: "open_food_facts_search_unavailable", reason: error?.name === "AbortError" ? "timeout" : "network" }));
        return { ok: false, foods: [], status: 0 };
    }
    finally {
        clearTimeout(timeout);
    }
}

export function normalizeOpenFoodFactsSearchProducts(payload) {
    return mergeFoodResults((Array.isArray(payload?.products) ? payload.products : [])
        .map(product => normalizeOpenFoodFactsProduct(product, product?.code))
        .filter(Boolean));
}

export function normalizeOpenFoodFactsProduct(product, barcode) {
    const normalizedBarcode = normalizeBarcode(product?.code || barcode);
    const name = limitedText(product?.product_name_en || product?.product_name || product?.generic_name_en || product?.generic_name, 180);
    if (!isValidBarcode(normalizedBarcode) || !name) return null;

    const inputSets = Array.isArray(product?.nutrition?.input_sets) ? product.nutrition.input_sets : [];
    const packagingSets = inputSets.filter(set => set?.source === "packaging" && (!set?.preparation || set.preparation === "as_sold"));
    const servingSet = packagingSets.find(set => set?.per === "serving");
    const hundredGramSet = packagingSets.find(set => set?.per === "100g");
    const legacyNutriments = product?.nutriments && typeof product.nutriments === "object" ? product.nutriments : {};
    const legacyPer100 = {
        calories: openFoodFactsNutrient(legacyNutriments, "energy-kcal_100g"),
        protein: openFoodFactsNutrient(legacyNutriments, "proteins_100g"),
        carbs: openFoodFactsNutrient(legacyNutriments, "carbohydrates_100g"),
        fat: openFoodFactsNutrient(legacyNutriments, "fat_100g"),
        fiber: openFoodFactsNutrient(legacyNutriments, "fiber_100g")
    };
    const legacyPerServing = {
        calories: openFoodFactsNutrient(legacyNutriments, "energy-kcal_serving"),
        protein: openFoodFactsNutrient(legacyNutriments, "proteins_serving"),
        carbs: openFoodFactsNutrient(legacyNutriments, "carbohydrates_serving"),
        fat: openFoodFactsNutrient(legacyNutriments, "fat_serving"),
        fiber: openFoodFactsNutrient(legacyNutriments, "fiber_serving")
    };
    const explicitPer100 = {...extraOpenFoodFactsNutrition(legacyNutriments,"100g"), ...(hundredGramSet ? openFoodFactsSetNutrition(hundredGramSet) : legacyPer100)};
    const perServing = {...extraOpenFoodFactsNutrition(legacyNutriments,"serving"), ...(servingSet ? openFoodFactsSetNutrition(servingSet) : legacyPerServing)};
    const servingSize = limitedText(product?.serving_size, 80);
    const servingGrams = openFoodFactsServingGrams(product?.serving_quantity || servingSet?.per_quantity, servingSize);
    const plausibleZero = isPlausibleZeroCalorieFood({ name, brand: product?.brands, category: product?.categories });
    const hasPer100 = Object.values(explicitPer100).some(value => value > 0) || plausibleZero;
    const hasPerServing = Object.values(perServing).some(value => value > 0) || plausibleZero;
    const per100 = hasPer100
        ? explicitPer100
        : servingGrams > 0 && hasPerServing
            ? scaleUsdaNutrition(perServing, 100 / servingGrams)
            : legacyPer100;
    if (!Object.values(per100).some(value => value > 0) && !hasPerServing && !plausibleZero) return null;
    const portions = [];
    if (servingGrams > 0 && (Object.values(per100).some(value => value > 0) || plausibleZero)) {
        portions.push({
            label: foodServingLabel(servingSize || "1 serving", servingGrams),
            grams: servingGrams,
            nutrition: hasPerServing ? perServing : scaleUsdaNutrition(per100, servingGrams / 100)
        });
    }
    else if (hasPerServing) {
        portions.push({ label: servingSize || "1 serving", nutrition: perServing });
    }
    if ((Object.values(per100).some(value => value > 0) || plausibleZero) && Math.abs(servingGrams - 100) > .01) {
        portions.push({ label: "100 g", grams: 100, nutrition: per100 });
    }
    if (!portions.length) return null;

    const countries = Array.isArray(product?.countries_tags) ? product.countries_tags : [];
    const countryCode = countries.includes("en:canada") ? "CA" : countries.includes("en:united-states") ? "US" : "";
    return {
        source: "openfoodfacts",
        nutrientSchemaVersion: 2,
        barcode: normalizedBarcode,
        name,
        brand: limitedText(String(product?.brands || "").split(",")[0], 120),
        dataType: "Open Food Facts (community)",
        category: limitedText(String(product?.categories || "").split(",")[0], 100),
        countryCode,
        provenance: {
            sourceName: "Open Food Facts",
            sourceUrl: `https://world.openfoodfacts.org/product/${normalizedBarcode}`,
            verifiedAt: ""
        },
        detailsLoaded: true,
        portions: addUsefulGramPortions(portions)
    };
}

function openFoodFactsNutrient(nutriments, key) {
    const value = Number(nutriments?.[key]);
    return Number.isFinite(value) && value >= 0 ? Number(value.toFixed(3)) : 0;
}

function openFoodFactsSetNutrition(set) {
    const nutrients = set?.nutrients && typeof set.nutrients === "object" ? set.nutrients : {};
    const read = key => {
        const nutrient = nutrients?.[key];
        const value = Number(nutrient?.value);
        const unit = String(nutrient?.unit || "").toLowerCase();
        if (!Number.isFinite(value) || value < 0) return 0;
        if (key === "energy-kcal") return unit === "kj" ? Number((value / 4.184).toFixed(3)) : Number(value.toFixed(3));
        if (unit === "mg") return Number((value / 1000).toFixed(3));
        return Number(value.toFixed(3));
    };

    return {
        ...extraOpenFoodFactsSetNutrition(set),
        calories: read("energy-kcal"),
        protein: read("proteins"),
        carbs: read("carbohydrates"),
        fat: read("fat"),
        fiber: read("fiber")
    };
}

function openFoodFactsServingGrams(value, label) {
    const labelMatch = String(label || "").match(/(?:^|\s|\()([\d.]+)\s*g(?:\s|\)|$)/i);
    const labelGrams = Number(labelMatch?.[1]);
    if (Number.isFinite(labelGrams) && labelGrams > 0) return labelGrams;
    const quantity = Number(value);
    if (Number.isFinite(quantity) && quantity > 0) return quantity;
    return 0;
}

async function readExternalFoodCache(barcode, env) {
    if (!env?.DB) return null;
    try {
        const row = await env.DB.prepare(`
            SELECT food_json
            FROM external_food_barcode_cache
            WHERE barcode = ? AND expires_at > ?
            LIMIT 1
        `).bind(barcode, new Date().toISOString()).first();
        if (!row?.food_json) return null;
        const food = JSON.parse(row.food_json);
        if (food?.cacheSchema !== OPEN_FOOD_FACTS_CACHE_SCHEMA || !food?.barcode || !Array.isArray(food?.portions)) return null;
        const portions = food.portions.map(portion => ({
            ...portion,
            label: foodServingLabel(portion?.label, portion?.grams)
        }));
        const { cacheSchema, ...publicFood } = food;
        return { ...publicFood, portions: addUsefulGramPortions(portions) };
    }
    catch (error) {
        console.info(JSON.stringify({ event: "external_food_cache_read_unavailable", reason: String(error?.message || error) }));
        return null;
    }
}

async function searchExternalFoodCache(query, env) {
    if (!env?.DB) return [];
    try {
        const result = await env.DB.prepare(`
            SELECT food_json
            FROM external_food_barcode_cache INDEXED BY external_food_cache_recent_idx
            WHERE expires_at > ?
            ORDER BY updated_at DESC
            LIMIT 200
        `).bind(new Date().toISOString()).all();
        if (result.meta) console.log(JSON.stringify({event: 'd1_row_usage', query: 'recent_external_food_cache', rows_read: result.meta.rows_read, rows_returned: result.results?.length || 0}));
        return searchCachedExternalFoods(result?.results, query).slice(0, 8);
    }
    catch (error) {
        console.info(JSON.stringify({ event: "external_food_cache_search_unavailable", reason: String(error?.message || error) }));
        return [];
    }
}

export function searchCachedExternalFoods(rows, query) {
    const tokens = foodIdentity(query).split(" ").filter(token => token.length > 1);
    if (!tokens.length) return [];
    const foods = (Array.isArray(rows) ? rows : []).map(row => {
        try {
            return typeof row?.food_json === "string" ? JSON.parse(row.food_json) : row?.food_json;
        }
        catch {
            return null;
        }
    }).filter(food => {
        if (food?.cacheSchema !== OPEN_FOOD_FACTS_CACHE_SCHEMA || !food?.name || !food?.barcode || !Array.isArray(food?.portions)) return false;
        const searchable = foodIdentity(`${food.name} ${food.brand || ""}`);
        return tokens.every(token => searchable.includes(token));
    }).map(food => {
        const portions = food.portions.map(portion => ({
            ...portion,
            label: foodServingLabel(portion?.label, portion?.grams)
        }));
        const { cacheSchema, ...publicFood } = food;
        return { ...publicFood, portions: addUsefulGramPortions(portions) };
    });
    return mergeFoodResults(foods);
}

async function writeExternalFoodCache(barcode, food, env) {
    if (!env?.DB || !food) return;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OPEN_FOOD_FACTS_CACHE_DAYS * 86400000).toISOString();
    try {
        await env.DB.prepare(`
            INSERT INTO external_food_barcode_cache (barcode, source, food_json, expires_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(barcode) DO UPDATE SET
                source = excluded.source,
                food_json = excluded.food_json,
                expires_at = excluded.expires_at,
                updated_at = excluded.updated_at
        `).bind(barcode, "openfoodfacts", JSON.stringify({ ...food, cacheSchema: OPEN_FOOD_FACTS_CACHE_SCHEMA }), expiresAt, now.toISOString(), now.toISOString()).run();
    }
    catch (error) {
        console.info(JSON.stringify({ event: "external_food_cache_write_unavailable", reason: String(error?.message || error) }));
    }
}

async function fetchUsdaBarcodeVariant(apiKey, query) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    try {
        const response = await fetch(usdaFoodSearchUrl(apiKey, query, 50, "Branded"), {
            headers: { "Accept": "application/json" },
            signal: controller.signal
        });
        if (!response.ok) return { ok: false, status: response.status, foods: [] };
        const payload = await response.json();
        return { ok: true, status: response.status, foods: Array.isArray(payload?.foods) ? payload.foods : [] };
    }
    catch (error) {
        return { ok: false, status: 0, reason: error?.name === "AbortError" ? "timeout" : "network", foods: [] };
    }
    finally {
        clearTimeout(timeout);
    }
}

async function fetchUsdaFoodsByBarcode(apiKey, barcode) {
    const queries = barcodeVariants(barcode);
    try {
        const results = await Promise.all(queries.map(query => fetchUsdaBarcodeVariant(apiKey, query)));
        const rawFoods = results.flatMap(result => result.ok ? result.foods : [])
            .filter(food => barcodeVariants(food?.gtinUpc).some(candidate => queries.includes(candidate)));
        const normalizedFoods = rawFoods.map(food => {
            const normalized = normalizeUsdaFood(food);
            return normalized ? { ...normalized, detailsLoaded: true } : null;
        }).filter(Boolean);
        const selection = barcodeFoodResponse(normalizedFoods);
        return {
            ok: results.some(result => result.ok),
            food: selection?.food || null,
            foods: selection?.candidates?.length ? selection.candidates : selection?.food ? [selection.food] : [],
            statuses: results.filter(result => !result.ok).map(result => result.status || result.reason)
        };
    }
    catch (error) {
        console.error(JSON.stringify({ event: "usda_barcode_lookup_failed", reason: error?.name === "AbortError" ? "timeout" : "network", barcodeLength: barcode.length }));
        return { ok: false, food: null, statuses: [0] };
    }
}

async function findVerifiedFoodByBarcode(barcode, env) {
    const candidates = barcodeVariants(barcode);
    if (!candidates.length) return null;
    if (env?.DB) {
        const placeholders = candidates.map(() => "?").join(",");
        try {
            const row = await env.DB.prepare(`
                SELECT id, name, brand, category, country_code, barcode, product_family_id, serving_label,
                       serving_grams, calories, protein_g, carbs_g, fat_g, fiber_g,
                       source_name, source_url, verified_at
                FROM verified_foods
                WHERE status = 'active' AND barcode IN (${placeholders})
                LIMIT 1
            `).bind(...candidates).first();
            if (row) return normalizeVerifiedFood(row);
        }
        catch (error) {
            console.error(JSON.stringify({ event: "verified_food_barcode_failed", reason: String(error?.message || error) }));
        }
        try {
            const row = await env.DB.prepare(`
                SELECT vf.id, vf.name, vf.brand, vf.category, vf.country_code,
                       COALESCE(vf.barcode, vfb.barcode) AS barcode, vf.product_family_id, vf.serving_label,
                       vf.serving_grams, vf.calories, vf.protein_g, vf.carbs_g,
                       vf.fat_g, vf.fiber_g, vf.source_name, vf.source_url, vf.verified_at
                FROM verified_food_barcodes vfb
                JOIN verified_foods vf ON vf.id = vfb.food_id
                WHERE vf.status = 'active' AND vfb.barcode IN (${placeholders})
                ORDER BY vfb.is_primary DESC
                LIMIT 1
            `).bind(...candidates).first();
            if (row) return normalizeVerifiedFood(row);
        }
        catch (error) {
            console.info(JSON.stringify({ event: "verified_food_barcode_alias_unavailable", reason: String(error?.message || error) }));
        }
    }
    return findBundledVerifiedFoodByBarcode(barcode);
}

export function normalizeBarcode(value) {
    return String(value || "").replace(/\D/g, "");
}

export function isValidBarcode(value) {
    const barcode = normalizeBarcode(value);
    if (![8, 12, 13, 14].includes(barcode.length) || /^0+$/.test(barcode)) return false;
    const digits = [...barcode].map(Number);
    const checkDigit = digits.pop();
    const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);
    return (10 - (sum % 10)) % 10 === checkDigit;
}

export function barcodeVariants(value) {
    const barcode = normalizeBarcode(value);
    if (![8, 12, 13, 14].includes(barcode.length)) return [];
    const variants = new Set([barcode]);
    if (barcode.length === 12) {
        variants.add(`0${barcode}`);
        variants.add(`00${barcode}`);
    }
    if (barcode.length === 13) {
        variants.add(`0${barcode}`);
        if (barcode.startsWith("0")) variants.add(barcode.slice(1));
    }
    if (barcode.length === 14 && barcode.startsWith("0")) {
        variants.add(barcode.slice(1));
        if (barcode.startsWith("00")) variants.add(barcode.slice(2));
    }
    return [...variants];
}

export function selectExactUsdaBarcodeFood(foods, barcode) {
    const variants = new Set(barcodeVariants(barcode));
    return (Array.isArray(foods) ? foods : [])
        .filter(food => barcodeVariants(food?.gtinUpc).some(candidate => variants.has(candidate)))
        .sort((a, b) => usdaBarcodeFoodQuality(b) - usdaBarcodeFoodQuality(a))[0] || null;
}

function usdaBarcodeFoodQuality(food) {
    const serving = Number(food?.servingSize) > 0 ? 20 : 0;
    const labelled = food?.labelNutrients ? 15 : 0;
    const branded = food?.brandName ? 5 : 0;
    const published = Date.parse(food?.publicationDate || food?.availableDate || "") || 0;
    return serving + labelled + branded + published / 1e13;
}

function usdaFoodSearchUrl(apiKey, query, pageSize, dataType = "") {
    const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("query", query);
    url.searchParams.set("pageSize", String(pageSize));
    url.searchParams.set("pageNumber", "1");
    if (dataType) url.searchParams.set("dataType", dataType);
    return url;
}

const USDA_BRAND_SEARCHES = [
    { name: "Grenade", usdaQuery: "Grenade", aliases: ["grenade", "carb killa"] },
    { name: "Kirkland Signature", usdaQuery: "Kirkland Signature", aliases: ["kirkland", "kirkland signature"] },
    { name: "McDonald's", usdaQuery: "McDonald's", aliases: ["mcdonald", "mcdonalds", "mcdonald's"] },
    { name: "Swiss Chalet", usdaQuery: "Swiss Chalet", aliases: ["swiss chalet", "swisschalet"] },
    { name: "Pür & Simple", usdaQuery: "Pür & Simple", aliases: ["pür & simple", "pur & simple", "pür simple", "pur simple", "pursimple"] },
    ...NORTH_AMERICAN_CHAIN_FOODS.reduce((brands, food) => {
        if (brands.some(brand => brand.name === food.brand)) return brands;
        const normalized = food.brand.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        brands.push({ name: food.brand, usdaQuery: food.brand, aliases: [normalized, normalized.replace(/ /g, "")] });
        return brands;
    }, []),
    { name: "Built", usdaQuery: "Built Bar", aliases: ["built bar", "built puff"] }
];

export function detectUsdaBrandSearch(query) {
    const identity = foodIdentity(query);
    return USDA_BRAND_SEARCHES.find(brand => brand.aliases.some(alias => identity.includes(foodIdentity(alias)))) || null;
}

export function rankUsdaBrandFoods(foods, query, brandSearch) {
    if (!brandSearch) return [];
    const brandIdentity = foodIdentity(brandSearch.name);
    const brandTokens = new Set(brandSearch.aliases.flatMap(alias => foodIdentity(alias).split(" ")));
    const queryTokens = foodIdentity(query).split(" ").filter(token => token.length > 1 && !brandTokens.has(token));
    return (Array.isArray(foods) ? foods : [])
        .map((food, index) => ({ food, index, score: usdaBrandFoodScore(food, brandIdentity, queryTokens) }))
        .filter(item => Number.isFinite(item.score))
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .map(item => item.food);
}

export function rankFoodNameMatches(foods, query, brandSearch = detectUsdaBrandSearch(query)) {
    const queryIdentity = foodIdentity(query);
    const queryTokens = queryIdentity.split(" ").filter(token => token.length > 1);
    if (!queryTokens.length) return [];
    const brandTokens = new Set(brandSearch
        ? brandSearch.aliases.flatMap(alias => foodIdentity(alias).split(" ")).filter(token => token.length > 1)
        : []);
    const productTokens = brandSearch ? queryTokens.filter(token => !brandTokens.has(token)) : queryTokens;
    const expectedBrand = foodIdentity(brandSearch?.name);

    return (Array.isArray(foods) ? foods : [])
        .map((food, index) => {
            const name = foodIdentity(food?.name);
            const brand = foodIdentity(food?.brand);
            const searchableBrand = consumerFacingBrandIdentity(food?.brand);
            const brandMatches = !brandSearch || brand === expectedBrand || brand.startsWith(`${expectedBrand} `) || expectedBrand.startsWith(`${brand} `);
            const searchableIdentity = brandSearch ? name : `${name} ${searchableBrand}`.trim();
            const nameMatches = productTokens.length
                ? productTokens.every(token => searchableIdentity.includes(token))
                : Boolean(brandSearch && brandMatches);
            if (!name || !nameMatches || !brandMatches) return null;
            const exact = name === queryIdentity ? 100 : 0;
            const prefix = name.startsWith(`${queryIdentity} `) || queryIdentity.startsWith(`${name} `) ? 60 : 0;
            const phrase = name.includes(queryIdentity) ? 40 : 0;
            const brandExact = searchableBrand === queryIdentity ? 80 : 0;
            const brandPrefix = searchableBrand.startsWith(`${queryIdentity} `) || queryIdentity.startsWith(`${searchableBrand} `) ? 45 : 0;
            const brandPhrase = searchableBrand.includes(queryIdentity) ? 30 : 0;
            const tokenStart = productTokens.reduce((score, token) => score + (name.startsWith(token) ? 4 : 0), 0);
            return { food, index, score: exact + prefix + phrase + brandExact + brandPrefix + brandPhrase + tokenStart };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .map(item => item.food);
}

function consumerFacingBrandIdentity(value) {
    const brand = foodIdentity(value);
    if (!brand) return "";
    const corporateSuffix = /\b(inc|incorporated|llc|ltd|limited|corp|corporation|company|co|holdings|enterprises)\b/;
    return corporateSuffix.test(brand) ? "" : brand;
}

function usdaBrandFoodScore(food, brandIdentity, queryTokens) {
    const brandValues = [food?.brandName, food?.brandOwner].map(foodIdentity).filter(Boolean);
    const brandMatches = brandValues.some(value => value === brandIdentity || value.startsWith(`${brandIdentity} `));
    if (!brandMatches) return Number.NEGATIVE_INFINITY;
    const description = foodIdentity(`${food?.description || ""} ${food?.subbrandName || ""} ${food?.foodCategory || ""}`);
    const tokenMatches = queryTokens.reduce((score, token) => score + (description.includes(token) ? 8 : 0), 0);
    const allTokensMatch = queryTokens.length && queryTokens.every(token => description.includes(token));
    const brandedBar = /snack|energy|granola|protein bar/.test(description);
    return 20 + tokenMatches + (allTokensMatch ? 15 : 0) + (brandedBar ? 5 : 0);
}

async function searchVerifiedFoods(query, env, countryCode = "CA", limit = 8) {
    const normalizedQuery = foodIdentity(query);
    if (!normalizedQuery) return [];
    const allTokens = normalizedQuery.split(" ").filter(Boolean).slice(0, 6);
    const searchTokens = allTokens.filter(token => token.length > 1);
    const tokens = searchTokens.length ? searchTokens : allTokens;
    const tokenFilters = tokens.map(() => "instr(search_text, ?) > 0").join(" AND ");
    let storedFoods = [];
    if (env?.DB) try {
        const result = await env.DB.prepare(`
            SELECT id, name, brand, category, country_code, barcode, product_family_id, serving_label,
                   serving_grams, calories, protein_g, carbs_g, fat_g, fiber_g,
                   source_name, source_url, verified_at, source_type, verification_status,
                   nutrition_scope, serving_type, popularity_score, last_checked_at, next_review_at,
                   menu_section
            FROM verified_foods
            WHERE status = 'active' AND verification_status = 'verified' AND ${tokenFilters}
            ORDER BY CASE
                WHEN country_code = ? THEN 0
                ELSE 1
            END, CASE
                WHEN lower(name) = ? THEN 0
                WHEN search_text LIKE ? THEN 1
                ELSE 2
            END, popularity_score DESC, brand, name
            LIMIT ?
        `).bind(...tokens, countryCode, query.toLowerCase(), `${normalizedQuery}%`, Math.max(12, Math.min(500, limit))).all();
        storedFoods = (Array.isArray(result?.results) ? result.results : []).map(normalizeVerifiedFood).filter(Boolean);
    }
    catch (error) {
        console.error(JSON.stringify({ event: "verified_food_search_failed", reason: String(error?.message || error) }));
    }
    return rankRestaurantFoods(rankFoodNameMatches(mergeFoodResults(storedFoods, searchBundledVerifiedFoods(query)), query), query, countryCode).slice(0, Math.max(1, Math.min(500, limit)));
}

export function normalizeVerifiedFood(row) {
    const id = limitedText(row?.id, 100);
    const name = limitedText(row?.name, 180);
    if (!id || !name) return null;
    const nutrition = {
        calories: safeFoodNumber(row?.calories),
        protein: safeFoodNumber(row?.protein_g),
        carbs: safeFoodNumber(row?.carbs_g),
        fat: safeFoodNumber(row?.fat_g),
        fiber: safeFoodNumber(row?.fiber_g)
    };
    const brand = limitedText(row?.brand, 120);
    const menuSection = limitedText(row?.menu_section, 80);
    const servingGrams = Number(row?.serving_grams);
    const servingLabel = foodServingLabel(limitedText(row?.serving_label, 80) || "1 serving", servingGrams);
    const portions = [{
        label: servingLabel,
        ...(Number.isFinite(servingGrams) && servingGrams > 0 ? { grams: servingGrams } : {}),
        nutrition
    }];
    if (Number.isFinite(servingGrams) && servingGrams > 0 && Math.abs(servingGrams - 100) > .01) {
        portions.push({ label: "100 g", grams: 100, nutrition: scaleUsdaNutrition(nutrition, 100 / servingGrams) });
    }
    return {
        source: "levelup",
        catalogueId: id,
        productFamilyId: limitedText(row?.product_family_id, 100),
        name,
        brand,
        dataType: String(limitedText(row?.category, 100) || "").toLowerCase() === "restaurant food" ? "Verified restaurant item" : "Level Up Verified",
        category: limitedText(row?.category, 100),
        menuSection,
        countryCode: limitedText(row?.country_code, 8),
        barcode: limitedText(row?.barcode, 40),
        provenance: {
            sourceName: limitedText(row?.source_name, 120),
            sourceUrl: limitedText(row?.source_url, 500),
            verifiedAt: limitedText(row?.verified_at, 32),
            sourceType: limitedText(row?.source_type, 40) || "official_restaurant",
            verificationStatus: limitedText(row?.verification_status, 40) || "verified",
            nutritionScope: limitedText(row?.nutrition_scope, 40) || (nutrition.protein || nutrition.carbs || nutrition.fat ? "full" : "calories_only"),
            lastCheckedAt: limitedText(row?.last_checked_at, 32) || limitedText(row?.verified_at, 32),
            nextReviewAt: limitedText(row?.next_review_at, 32)
        },
        popularityScore: safeFoodNumber(row?.popularity_score),
        detailsLoaded: true,
        portions: addUsefulGramPortions(addRestaurantServingOptions(portions, { brand, menuSection, servingLabel }))
    };
}

export function mergeFoodResults(...foodGroups) {
    const merged = [];
    const identities = new Set();
    const verifiedBaseIdentities = new Set();
    foodGroups.flatMap(group => Array.isArray(group) ? group : []).forEach(food => {
        if (!food) return;
        const baseIdentity = `${foodIdentity(food.name)}|${foodIdentity(food.brand)}`;
        if (food?.source !== "levelup" && verifiedBaseIdentities.has(baseIdentity)) return;
        const region = food?.source === "levelup" ? foodIdentity(food.countryCode || "global") : "external";
        const serving = food?.source === "levelup" ? foodIdentity(food.portions?.[0]?.label || "serving") : "";
        const identity = `${baseIdentity}|${region}|${serving}`;
        if (identities.has(identity)) return;
        identities.add(identity);
        if (food?.source === "levelup") verifiedBaseIdentities.add(baseIdentity);
        merged.push(food);
    });
    return merged;
}

export function rankRestaurantFoods(foods, query, countryCode = "CA") {
    const queryIdentity = foodIdentity(query);
    return (Array.isArray(foods) ? foods : []).map((food, index) => {
        const name = foodIdentity(food?.name);
        const brand = foodIdentity(food?.brand);
        let score = Math.max(0, 200 - index);
        if (name === queryIdentity || `${brand} ${name}` === queryIdentity) score += 120;
        else if (name.startsWith(queryIdentity) || brand.startsWith(queryIdentity)) score += 60;
        if (food?.source === "levelup") score += 40;
        if (food?.countryCode === countryCode) score += 35;
        if (food?.provenance?.verificationStatus === "verified") score += 20;
        score += Math.min(30, Number(food?.popularityScore) || 0);
        return { food, index, score };
    }).sort((a, b) => b.score - a.score || a.index - b.index).map(item => item.food);
}

function safeFoodNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
}

export function searchBundledVerifiedFoods(query) {
    const allTokens = foodIdentity(query).split(" ").filter(Boolean);
    const significantTokens = allTokens.filter(token => token.length > 1);
    const tokens = significantTokens.length ? significantTokens : allTokens;
    if (!tokens.length) return [];
    return BUNDLED_VERIFIED_FOODS.filter(food => {
        const searchable = foodIdentity(`${food.name} ${food.brand} ${food.aliases || ""}`);
        return tokens.every(token => searchable.includes(token));
    }).map(({ aliases, barcodeAliases, ...food }) => food);
}

export function findBundledVerifiedFoodByBarcode(barcode) {
    const candidates = new Set(barcodeVariants(barcode));
    if (!candidates.size) return null;
    const food = BUNDLED_VERIFIED_FOODS.find(item => [item.barcode, ...(item.barcodeAliases || [])]
        .some(storedBarcode => barcodeVariants(storedBarcode).some(candidate => candidates.has(candidate))));
    if (!food) return null;
    const { aliases, barcodeAliases, ...publicFood } = food;
    return publicFood;
}

const BUNDLED_VERIFIED_FOODS = [
    bundledVerifiedFood({ id: "mcd-ca-hamburger", name: "Hamburger", brand: "McDonald's", aliases: "mcdonald burger", label: "1 burger (100 g)", grams: 100, calories: 240, protein: 12, carbs: 32, fat: 8, fiber: 2, sourceUrl: "https://www.mcdonalds.com/ca/en-ca/product/hamburger.html" }),
    bundledVerifiedFood({ id: "mcd-ca-cheeseburger", name: "Cheeseburger", brand: "McDonald's", aliases: "mcdonald burger cheese", label: "1 burger (113 g)", grams: 113, calories: 290, protein: 14, carbs: 32, fat: 12, fiber: 2, sourceUrl: "https://www.mcdonalds.com/ca/en-ca/product/cheeseburger.html" }),
    bundledVerifiedFood({ id: "mcd-ca-big-mac", name: "Big Mac", brand: "McDonald's", aliases: "mcdonald burger", label: "1 burger (216 g)", grams: 216, calories: 570, protein: 24, carbs: 46, fat: 32, sourceUrl: "https://www.mcdonalds.com/ca/en-ca/product/big-mac-sandwich.html" }),
    bundledVerifiedFood({ id: "mcd-ca-quarter-pounder-no-cheese", name: "Quarter Pounder without Cheese", brand: "McDonald's", aliases: "mcdonald burger", label: "1 burger", calories: 430, protein: 24, carbs: 40, fat: 20, sourceUrl: "https://www.mcdonalds.com/ca/en-ca/product/quarter-pounder-without-cheese.html" }),
    bundledVerifiedFood({ id: "mcd-ca-double-quarter-cheese", name: "Double Quarter Pounder with Cheese", brand: "McDonald's", aliases: "mcdonald burger", label: "1 burger", calories: 750, protein: 47, carbs: 47, fat: 44, sourceUrl: "https://www.mcdonalds.com/ca/en-ca/product/double-quarter-pounder-with-cheese.html" }),
    bundledVerifiedFood({ id: "mcd-ca-hash-brown", name: "Hash Brown", brand: "McDonald's", aliases: "hashbrown mcdonald breakfast", label: "1 hash brown (55 g)", grams: 55, calories: 160, protein: 1, carbs: 16, fat: 10, sourceUrl: "https://www.mcdonalds.com/ca/en-ca/product/hash-browns.html" }),
    bundledVerifiedFood({ id: "grenade-cookie-dough-60g", name: "Chocolate Chip Cookie Dough Protein Bar", brand: "Grenade", aliases: "carb killa", label: "1 bar (60 g)", grams: 60, calories: 208, protein: 21, carbs: 18, fat: 7.8, fiber: 2.7, sourceUrl: "https://www.grenade.com/products/protein-bar-cookie-dough" }),
    bundledVerifiedFood({ id: "grenade-peanut-nutter-60g", name: "Peanut Nutter Protein Bar", brand: "Grenade", aliases: "carb killa peanut butter", label: "1 bar (60 g)", grams: 60, calories: 214, protein: 20, carbs: 18, fat: 9.1, fiber: 5.6, sourceUrl: "https://www.grenade.com/products/protein-bar-peanut-nutter" }),
    bundledVerifiedFood({ id: "grenade-salted-caramel-ca-60g", productFamilyId: "grenade-salted-caramel-60g", name: "Chocolate Chip Salted Caramel Protein Bar", brand: "Grenade", aliases: "carb killa salted caramel chocolate chip", barcode: "847534004261", label: "1 bar (60 g)", grams: 60, calories: 240, protein: 21, carbs: 22, fat: 9, fiber: 2, sourceName: "Canadian package label via Open Food Facts", sourceUrl: "https://world.openfoodfacts.org/product/0847534004261" }),
    bundledVerifiedFood({ id: "grenade-salted-caramel-us-60g", productFamilyId: "grenade-salted-caramel-60g", name: "Chocolate Chip Salted Caramel Protein Bar", brand: "Grenade", aliases: "carb killa salted caramel chocolate chip", barcode: "847534004063", label: "1 bar (60 g)", grams: 60, calories: 230, protein: 20, carbs: 23, fat: 10, fiber: 3, sourceName: "USDA FoodData Central", sourceUrl: "https://fdc.nal.usda.gov/food-details/2387796/nutrients" }),
    ...SWISS_CHALET_FOODS.map(food => bundledVerifiedFood({
        ...food,
        brand: "Swiss Chalet",
        aliases: "swiss chalet swisschalet restaurant canada",
        label: `1 serving (${food.grams} g)`,
        category: "Restaurant food",
        sourceName: "Swiss Chalet Canada",
        sourceUrl: "https://www.swisschalet.com/en/nutritional.html",
        verifiedAt: "2026-08-29"
    })),
    ...PUR_SIMPLE_FOODS.map(food => bundledVerifiedFood({
        ...food,
        brand: "Pür & Simple",
        aliases: "pür simple pur simple pursimple restaurant canada breakfast brunch avocado toast",
        label: "1 order",
        category: "Restaurant food",
        sourceName: "Pür & Simple Canada",
        sourceUrl: "https://pursimple.com/wp-content/uploads/2026/02/PS-Nutrition-Guide-English-2026-1.pdf",
        verifiedAt: "2026-08-30"
    })),
    ...NORTH_AMERICAN_CHAIN_FOODS.map(food => bundledVerifiedFood({
        ...food,
        category: "Restaurant food",
        verifiedAt: "2026-08-30"
    })),
    ...CANADIAN_CHAIN_EXPANSION.map(food => bundledVerifiedFood({
        ...food,
        category: "Restaurant food",
        verifiedAt: "2026-08-31"
    })),
    ...CANADIAN_RESTAURANT_CATALOGUES.map(food => bundledVerifiedFood({
        ...food,
        category: "Restaurant food"
    })),
    ...PRIORITY_RESTAURANT_CATALOGUES.map(food => bundledVerifiedFood({
        ...food,
        category: "Restaurant food"
    })),
    ...MEZZA_FOODS.map(food => bundledVerifiedFood({
        ...food,
        category: "Restaurant food",
        verifiedAt: "2026-09-12"
    })),
    ...BOSTON_PIZZA_FOODS.map(food => bundledVerifiedFood({
        ...food,
        category: "Restaurant food",
        verifiedAt: "2026-09-12"
    }))
];

function bundledVerifiedFood({ id, productFamilyId = "", name, brand, aliases, barcode = "", barcodeAliases = [], label, grams, calories, protein, carbs, fat, fiber = 0, category = "", menuSection = "", nutritionScope = "", countryCode = "CA", sourceName = "", sourceUrl, verifiedAt = "2026-08-27", calculationMethod = "", sourceNote = "" }) {
    const nutrition = { calories, protein, carbs, fat, fiber };
    const portions = [{ label: foodServingLabel(label, grams), ...(grams ? { grams } : {}), nutrition }];
    if (grams && Math.abs(grams - 100) > .01) {
        portions.push({ label: "100 g", grams: 100, nutrition: scaleUsdaNutrition(nutrition, 100 / grams) });
    }
    return {
        source: "levelup",
        catalogueId: id,
        productFamilyId,
        name,
        brand,
        aliases,
        barcode: normalizeBarcode(barcode),
        barcodeAliases: barcodeAliases.map(normalizeBarcode).filter(Boolean),
        dataType: "Level Up Verified",
        category: category || (brand === "Grenade" ? "Protein bar" : "Restaurant food"),
        menuSection,
        countryCode,
        provenance: {
            sourceName: sourceName || (brand === "Grenade" ? "Grenade" : "McDonald's Canada"),
            sourceUrl,
            verifiedAt,
            sourceType: "official_restaurant",
            verificationStatus: "verified",
            nutritionScope: nutritionScope || (protein || carbs || fat ? "full" : "calories_only"),
            lastCheckedAt: verifiedAt,
            ...(calculationMethod ? { calculationMethod, sourceNote } : {})
        },
        detailsLoaded: true,
        portions: addUsefulGramPortions(addRestaurantServingOptions(portions, { brand, menuSection, servingLabel: label }))
    };
}

function addRestaurantServingOptions(portions, { brand, menuSection, servingLabel }) {
    if (brand !== "Boston Pizza" || menuSection !== "Pizza") return portions;
    const match = String(servingLabel || "").match(/^1 slice \((small|medium|large) pizza\)$/i);
    if (!match) return portions;
    const size = match[1].toLowerCase();
    const slices = { small: 8, medium: 10, large: 12 }[size];
    const slice = portions[0];
    if (!slice?.nutrition || !slices) return portions;
    return [...portions, {
        label: `1 whole ${size} pizza (${slices} slices)`,
        nutrition: scaleUsdaNutrition(slice.nutrition, slices)
    }];
}

async function getUsdaFoodDetails(fdcId, request, env) {
    if (!Number.isInteger(fdcId) || fdcId <= 0) return json({ error: "Invalid USDA food ID." }, 400, request, env);
    if (!env.USDA_FDC_API_KEY) return json({ error: "USDA food search is not configured yet." }, 503, request, env);

    const detailsUrl = new URL(`https://api.nal.usda.gov/fdc/v1/food/${fdcId}`);
    detailsUrl.searchParams.set("api_key", env.USDA_FDC_API_KEY);
    detailsUrl.searchParams.set("format", "full");
    // Full detail nutrients are needed for the food nutrient panel.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
        const response = await fetch(detailsUrl, { headers: { "Accept": "application/json" }, signal: controller.signal });
        if (!response.ok) {
            console.error(JSON.stringify({ event: "usda_food_details_failed", status: response.status }));
            return json({ error: "USDA serving details are temporarily unavailable." }, 502, request, env);
        }
        const food = normalizeUsdaFood(await response.json());
        if (!food) return json({ error: "USDA serving details could not be read." }, 502, request, env);
        return json({ food: { ...food, detailsLoaded: true }, source: "USDA FoodData Central" }, 200, request, env);
    }
    catch (error) {
        console.error(JSON.stringify({ event: "usda_food_details_failed", reason: error?.name === "AbortError" ? "timeout" : "network" }));
        return json({ error: "USDA serving details are temporarily unavailable." }, 502, request, env);
    }
    finally {
        clearTimeout(timeout);
    }
}

export function dedupeUsdaFoods(foods) {
    const unique = new Map();
    (Array.isArray(foods) ? foods : []).forEach(food => {
        if (!food) return;
        const key = `${foodIdentity(food.name)}|${foodIdentity(food.brand)}`;
        const current = unique.get(key);
        if (!current || foodResultQuality(food) > foodResultQuality(current)) unique.set(key, food);
    });
    return [...unique.values()];
}

function foodIdentity(value) {
    return String(value || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[®™]/g, "")
        .replace(/[’']s\b/g, "s")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

function foodResultQuality(food) {
    const labels = (food?.portions || []).map(portion => String(portion?.label || "").toLowerCase());
    const wholeItem = labels.some(label => /\b(burger|sandwich|item|piece|patty|wrap|burrito|taco|serving|order)\b/.test(label));
    const calories = Number(food?.portions?.[0]?.nutrition?.calories) || 0;
    return (wholeItem ? 20 : 0) + (food?.brand ? 5 : 0) + (calories > 0 ? 2 : 0);
}

export function normalizeUsdaFood(food) {
    const fdcId = Number(food?.fdcId);
    const name = consumerUsdaProductName(food?.description);
    if (!Number.isFinite(fdcId) || !name) return null;

    const per100 = {
        ...extraUsdaNutrition(food),
        calories: usdaNutrient(food, ["208", "1008"], ["energy"], "KCAL"),
        protein: usdaNutrient(food, ["203", "1003"], ["protein"]),
        carbs: usdaNutrient(food, ["205", "1005"], ["carbohydrate, by difference", "carbohydrate"]),
        fat: usdaNutrient(food, ["204", "1004"], ["total lipid (fat)", "total fat"]),
        fiber: usdaNutrient(food, ["291", "1079"], ["fiber, total dietary", "dietary fiber"])
    };
    const portions = [];
    const servingSize = Number(food?.servingSize);
    const servingUnit = String(food?.servingSizeUnit || "").trim().toLowerCase();
    if (Number.isFinite(servingSize) && servingSize > 0 && ["g", "gram", "grams", "grm"].includes(servingUnit)) {
        const multiplier = servingSize / 100;
        portions.push({
            label: foodServingLabel(limitedText(food?.householdServingFullText, 80) || `${formatFoodNumber(servingSize)} g`, servingSize),
            grams: servingSize,
            nutrition: { ...scaleUsdaNutrition(per100, multiplier), ...(usdaLabelNutrition(food) || {}) }
        });
    }
    const detailedPortions = [...(Array.isArray(food?.foodPortions) ? food.foodPortions : []), ...(Array.isArray(food?.foodMeasures) ? food.foodMeasures : [])]
        .map(portion => normalizeUsdaPortion(portion, per100))
        .filter(Boolean)
        .sort((a, b) => portionPriority(b.label) - portionPriority(a.label));
    detailedPortions.forEach(portion => {
        const duplicate = portions.some(existing => existing.label.toLowerCase() === portion.label.toLowerCase() || Math.abs(existing.grams - portion.grams) < .01);
        if (!duplicate) portions.push(portion);
    });
    portions.push({ label: "100 g", grams: 100, nutrition: per100 });

    return {
        source: "usda",
        nutrientSchemaVersion: 2,
        fdcId,
        barcode: limitedText(food?.gtinUpc, 40),
        name,
        brand: limitedText(food?.brandName || food?.brandOwner, 120),
        dataType: limitedText(food?.dataType, 60),
        category: limitedText(food?.foodCategory?.description || food?.wweiaFoodCategory?.wweiaFoodCategoryDescription || food?.foodCategory, 100),
        portions: addUsefulGramPortions(portions)
    };
}

export function consumerUsdaProductName(value) {
    const original = limitedText(value, 180);
    if (!original) return "";
    const parts = original.split(",").map(part => part.trim()).filter(Boolean);
    if (parts.length < 3) return original;
    const manufacturerIndex = parts.findIndex((part, index) => index > 0 && index < parts.length - 1 && usdaManufacturerSegment(part));
    if (manufacturerIndex < 0) return original;
    return limitedText(parts.slice(manufacturerIndex + 1).join(", "), 180) || original;
}

function usdaManufacturerSegment(value) {
    const segment = foodIdentity(value);
    return /\b(inc|incorporated|llc|ltd|limited|corp|corporation|company|snackfood|north america|usa|us)\b/.test(segment);
}

function normalizeUsdaPortion(portion, per100) {
    const grams = Number(portion?.gramWeight);
    if (!Number.isFinite(grams) || grams <= 0) return null;
    const label = foodServingLabel(usdaPortionLabel(portion), grams);
    if (!label) return null;
    return { label, grams, nutrition: scaleUsdaNutrition(per100, grams / 100) };
}

function usdaPortionLabel(portion) {
    const description = limitedText(portion?.portionDescription || portion?.disseminationText, 80);
    if (description) return description;
    const amount = Number(portion?.amount);
    const unit = limitedText(portion?.measureUnit?.name || portion?.measureUnit?.abbreviation || portion?.unit, 50);
    const modifier = limitedText(portion?.modifier, 50);
    const usefulModifier = modifier && !/^\d+$/.test(modifier) ? modifier : "";
    if (Number.isFinite(amount) && amount > 0 && (unit || usefulModifier)) {
        return `${formatFoodNumber(amount)} ${usefulModifier || unit}`.trim();
    }
    return usefulModifier;
}

function portionPriority(label) {
    const normalized = String(label || "").toLowerCase();
    if (/\b(burger|sandwich|item|piece|patty|wrap|burrito|taco)\b/.test(normalized)) return 4;
    if (/\b(serving|order|package|container)\b/.test(normalized)) return 3;
    if (/quantity not specified|undetermined/.test(normalized)) return 0;
    return 2;
}

function usdaLabelNutrition(food) {
    const labels = food?.labelNutrients;
    if (!labels || typeof labels !== "object") return null;
    const read = key => {
        const value = Number(labels?.[key]?.value);
        return Number.isFinite(value) && value >= 0 ? value : 0;
    };
    const calories = read("calories");
    if (!(calories > 0)) return null;
    return { ...extraUsdaLabelNutrition(labels), calories, protein: read("protein"), carbs: read("carbohydrates"), fat: read("fat"), fiber: read("fiber") };
}

function usdaNutrient(food, numbers, names, requiredUnit = "") {
    const nutrients = Array.isArray(food?.foodNutrients) ? food.foodNutrients : [];
    const match = nutrients.find(item => {
        const number = String(item?.nutrientNumber || item?.number || item?.nutrientId || item?.nutrient?.number || item?.nutrient?.id || "");
        const name = String(item?.nutrientName || item?.name || item?.nutrient?.name || "").trim().toLowerCase();
        const unit = String(item?.unitName || item?.unit || item?.nutrient?.unitName || "").trim().toUpperCase();
        const identityMatches = numbers.includes(number) || names.includes(name);
        return identityMatches && (!requiredUnit || unit === requiredUnit);
    });
    const value = Number(match?.value ?? match?.amount);
    return Number.isFinite(value) && value >= 0 ? value : 0;
}

function scaleUsdaNutrition(nutrition, multiplier) {
    return Object.fromEntries(Object.entries(nutrition).map(([key, value]) => [key, Number((value * multiplier).toPrecision(12))]));
}

function formatFoodNumber(value) {
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(1)));
}

function foodServingLabel(label, grams) {
    const safeLabel = limitedText(label, 80) || "1 serving";
    const safeGrams = Number(grams);
    if (!Number.isFinite(safeGrams) || safeGrams <= 0 || /(?:^|[\s(])\d+(?:\.\d+)?\s*g(?:\s|\)|$)/i.test(safeLabel)) return safeLabel;
    return limitedText(`${safeLabel} (${formatFoodNumber(safeGrams)} g)`, 80);
}

function addUsefulGramPortions(portions) {
    const useful = (Array.isArray(portions) ? portions : []).filter(portion => portion?.label && portion?.nutrition);
    const basis = useful.find(portion => Number(portion?.grams) > 0 && Number(portion?.nutrition?.calories) > 0);
    if (!basis) return useful;
    const basisGrams = Number(basis.grams);
    const perGram = scaleUsdaNutrition(basis.nutrition, 1 / basisGrams);
    if (!useful.some(portion => Math.abs(Number(portion?.grams) - 100) < .01)) {
        useful.push({ label: "100 g", grams: 100, nutrition: scaleUsdaNutrition(perGram, 100) });
    }
    if (!useful.some(portion => Math.abs(Number(portion?.grams) - 1) < .01)) {
        useful.push({ label: "1 g", grams: 1, nutrition: perGram });
    }
    return useful;
}

async function putAcquisition(userId, body, request, env) {
    const reportedSource = nullableChoice(body?.reportedSource, ACQUISITION_SOURCES);
    if (body?.reportedSource && !reportedSource) return json({ error: "Acquisition source is not valid." }, 400, request, env);
    const now = new Date().toISOString();
    const firstSeenAt = validIso(body?.firstSeenAt) || now;
    const answeredAt = reportedSource ? (validIso(body?.answeredAt) || now) : null;
    await env.DB.prepare(`
        INSERT INTO user_acquisition
            (user_id, reported_source, other_text, utm_source, utm_medium, utm_campaign, utm_content,
             referrer, first_landing_path, first_seen_at, answered_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
            reported_source = COALESCE(excluded.reported_source, user_acquisition.reported_source),
            other_text = CASE WHEN excluded.reported_source IS NOT NULL THEN excluded.other_text ELSE user_acquisition.other_text END,
            answered_at = COALESCE(excluded.answered_at, user_acquisition.answered_at),
            updated_at = excluded.updated_at
    `).bind(
        userId, reportedSource, reportedSource === "other" ? limitedText(body?.otherText, 80) : null,
        limitedText(body?.utmSource, 120), limitedText(body?.utmMedium, 120),
        limitedText(body?.utmCampaign, 120), limitedText(body?.utmContent, 120),
        limitedText(body?.referrer, 200), limitedText(body?.firstLandingPath, 200),
        firstSeenAt, answeredAt, now
    ).run();
    return json({ ok: true }, 200, request, env);
}

async function recordProductEvent(userId, body, request, env) {
    const eventName = typeof body?.eventName === "string" ? body.eventName : "";
    if (!CLIENT_EVENT_NAMES.has(eventName) && !USAGE_EVENT_NAMES.has(eventName)) return json({ error: "Event name is not valid." }, 400, request, env);
    const eventKey = limitedText(body?.eventKey, 128);
    if (!eventKey) return json({ error: "Event key is required." }, 400, request, env);
    const metadata = body?.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata) ? body.metadata : {};
    const metadataJson = JSON.stringify(metadata);
    if (metadataJson.length > 2048) return json({ error: "Event metadata is too large." }, 400, request, env);
    const occurredAt = validIso(body?.occurredAt) || new Date().toISOString();
    if (USAGE_EVENT_NAMES.has(eventName)) await insertUsageEvent(env, userId, eventName, eventKey, occurredAt, metadata);
    else await insertProductEvent(env, userId, eventName, eventKey, occurredAt, metadata);
    return json({ ok: true }, 200, request, env);
}

async function insertProductEvent(env, userId, eventName, eventKey, occurredAt, metadata) {
    const now = new Date().toISOString();
    await env.DB.prepare(`
        INSERT INTO product_events (id, user_id, event_name, event_key, occurred_at, metadata_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, event_name, event_key) DO NOTHING
    `).bind(crypto.randomUUID(), userId, eventName, eventKey, occurredAt, JSON.stringify(metadata || {}), now).run();
}

async function insertUsageEvent(env, userId, eventName, eventKey, occurredAt, metadata) {
    const now = new Date().toISOString();
    await env.DB.prepare(`
        INSERT INTO usage_events (id, user_id, event_name, event_key, occurred_at, metadata_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, event_name, event_key) DO NOTHING
    `).bind(crypto.randomUUID(), userId, eventName, eventKey, occurredAt, JSON.stringify(metadata || {}), now).run();
}

function limitedText(value, maxLength) {
    if (typeof value !== "string") return null;
    const result = value.trim().slice(0, maxLength);
    return result || null;
}

function nullableChoice(value, choices) {
    return typeof value === "string" && choices.has(value) ? value : null;
}

function validIso(value) {
    if (typeof value !== "string" || value.length > 40 || !Number.isFinite(Date.parse(value))) return null;
    return new Date(value).toISOString();
}

async function getSatisfactionFeedbackStatus(userId, request, env) {
    const yearAgo = new Date(Date.now() - 365 * 86400000).toISOString();
    const status = await env.DB.prepare(`SELECT
        MAX(created_at) AS last_submitted_at,
        SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS submissions_last_year
        FROM satisfaction_feedback WHERE user_id = ?`).bind(yearAgo, userId).first();
    return json({
        lastSubmittedAt: status?.last_submitted_at || null,
        submissionsLastYear: Number(status?.submissions_last_year || 0)
    }, 200, request, env);
}

async function recordSatisfactionFeedback(userId, body, request, env) {
    const rating = Number(body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return json({ error: "Choose a rating from 1 to 5." }, 400, request, env);
    }
    const triggers = new Set(["workout_milestone", "food_log_milestone", "active_day_milestone"]);
    const triggerName = triggers.has(body?.trigger) ? body.trigger : null;
    if (!triggerName) return json({ error: "Survey trigger is not valid." }, 400, request, env);
    const comment = limitedText(body?.comment, 1000);
    const appVersion = limitedText(body?.appVersion, 80);
    const now = new Date().toISOString();
    const yearAgo = new Date(Date.now() - 365 * 86400000).toISOString();
    const prior = await env.DB.prepare(`SELECT
        MAX(created_at) AS last_submitted_at,
        SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS submissions_last_year
        FROM satisfaction_feedback WHERE user_id = ?`).bind(yearAgo, userId).first();
    if (Number(prior?.submissions_last_year || 0) >= 3) {
        return json({ error: "Thank you. You have already shared enough feedback this year." }, 429, request, env);
    }
    if (prior?.last_submitted_at && Date.now() - Date.parse(prior.last_submitted_at) < 30 * 86400000) {
        return json({ error: "Your recent feedback has already been received." }, 429, request, env);
    }
    await env.DB.prepare(`INSERT INTO satisfaction_feedback
        (id, user_id, rating, comment, trigger_name, app_version, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(crypto.randomUUID(), userId, rating, comment, triggerName, appVersion, now).run();
    return json({ ok: true, submittedAt: now }, 201, request, env);
}

async function recordActivity(userId, body, request, env) {
    const now=new Date().toISOString(),day=localDateKey(now,analyticsTimeZone(env));
    // Old clients can still report a basic day after an explicit account grant,
    // but do not write detailed metadata or continuously update the account.
    await env.DB.prepare(`INSERT INTO daily_engagement(user_id,day,kind,first_seen_at,last_seen_at)
        SELECT ?,?,'active',CASE WHEN action_flags=1 THEN ? END,CASE WHEN action_flags=1 THEN ? END
        FROM engagement_preferences WHERE user_id=? AND allowed=1
        ON CONFLICT(user_id,day,kind) DO NOTHING`).bind(userId,day,now,now,userId).run();
    return json({ok:true},200,request,env);
}

function authClientMetadata(value, request, forcedPlatform = "") {
    const origin = String(request?.headers?.get?.("Origin") || "").toLowerCase();
    const nativeIOS = origin === "capacitor://localhost" || origin === "ionic://localhost";
    const platform = forcedPlatform || value?.platform || (nativeIOS ? "ios" : "");
    return analyticsClientMetadata({ ...value, platform });
}

function analyticsClientMetadata(value) {
    const platform = value?.platform === "ios" ? "ios" : value?.platform === "pwa" ? "pwa" : "unknown";
    const metadata = { platform };
    const appVersion = limitedText(value?.appVersion, 32);
    const appBuild = limitedText(value?.appBuild, 32);
    if (appVersion) metadata.appVersion = appVersion;
    if (appBuild) metadata.appBuild = appBuild;
    return metadata;
}

function analyticsTimeZone(env) {
    return String(env?.ANALYTICS_TIME_ZONE || "America/Halifax").trim() || "America/Halifax";
}

function localDateKey(value, timeZone) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date(value));
    const part = type => parts.find(item => item.type === type)?.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
}

function nextDateKey(dateKey) {
    const date = new Date(`${dateKey}T12:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
}

function firstInstantForLocalDate(dateKey, timeZone) {
    const approximateMidnight = Date.parse(`${dateKey}T00:00:00.000Z`);
    let low = approximateMidnight - 36 * 60 * 60 * 1000;
    let high = approximateMidnight + 36 * 60 * 60 * 1000;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (localDateKey(middle, timeZone) < dateKey) low = middle + 1;
        else high = middle;
    }
    return new Date(low).toISOString();
}

function localDayBounds(value, timeZone) {
    const date = localDateKey(value, timeZone);
    return {
        date,
        start: firstInstantForLocalDate(date, timeZone),
        end: firstInstantForLocalDate(nextDateKey(date), timeZone)
    };
}

function normalizeRestaurantCountry(value) {
    const country = String(value || "CA").trim().toUpperCase();
    return ["CA", "US"].includes(country) ? country : "CA";
}

async function recordFoodSearchCoverage(userId, query, countryCode, resultCount, verifiedResultCount, env) {
    if (!env?.DB || verifiedResultCount > 0) return;
    try {
        await env.DB.prepare(`INSERT INTO food_search_misses
            (user_id, query_normalized, country_code, result_count, verified_result_count, created_at)
            VALUES (?, ?, ?, ?, ?, ?)`)
            .bind(userId, foodIdentity(query).slice(0, 80), countryCode, resultCount, verifiedResultCount, new Date().toISOString()).run();
    }
    catch (error) {
        console.error(JSON.stringify({ event: "food_search_coverage_write_failed", reason: String(error?.message || error) }));
    }
}

export function validateRestaurantFoodCandidate(body) {
    const value = body || {};
    const errors = [];
    const required = ["name", "brand", "servingLabel", "sourceName", "sourceUrl", "verifiedAt"];
    required.forEach(field => { if (!String(value[field] || "").trim()) errors.push(`${field} is required`); });
    const countryCode = normalizeRestaurantCountry(value.countryCode);
    const calories = Number(value.calories);
    if (!Number.isFinite(calories) || calories <= 0) errors.push("calories must be an exact positive number");
    let sourceUrl;
    try { sourceUrl = new URL(String(value.sourceUrl || "")); }
    catch { errors.push("sourceUrl must be a valid URL"); }
    if (sourceUrl && sourceUrl.protocol !== "https:") errors.push("sourceUrl must use HTTPS");
    const sourceType = String(value.sourceType || "official_restaurant");
    if (!["official_restaurant", "official_menu", "official_label", "usda"].includes(sourceType)) errors.push("sourceType is not accepted");
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(value.verifiedAt || ""))) errors.push("verifiedAt must be an ISO date");
    const macros = ["protein", "carbs", "fat"].map(field => Math.max(0, Number(value[field]) || 0));
    const nutritionScope = macros.some(Boolean) ? "full" : "calories_only";
    if (nutritionScope === "full" && Number.isFinite(calories)) {
        const expected = macros[0] * 4 + macros[1] * 4 + macros[2] * 9;
        if (Math.abs(expected - calories) > Math.max(80, calories * .35)) errors.push("macro calories differ too much from stated calories");
    }
    const brand = limitedText(value.brand, 120);
    const name = limitedText(value.name, 180);
    const restaurantSlug = foodIdentity(value.restaurantSlug || brand).replace(/ /g, "-");
    return {
        valid: errors.length === 0,
        errors,
        food: {
            id: limitedText(value.id, 100) || `${restaurantSlug}-${countryCode.toLowerCase()}-${foodIdentity(name).replace(/ /g, "-")}`.slice(0, 100),
            name, brand, restaurantSlug, countryCode,
            regionCode: limitedText(value.regionCode, 24) || countryCode,
            menuCategory: limitedText(value.menuCategory, 100),
            searchText: foodIdentity(`${name} ${brand} ${value.aliases || ""}`),
            servingLabel: limitedText(value.servingLabel, 80),
            servingGrams: Number(value.servingGrams) > 0 ? Number(value.servingGrams) : null,
            calories, protein: macros[0], carbs: macros[1], fat: macros[2], fiber: Math.max(0, Number(value.fiber) || 0),
            sourceName: limitedText(value.sourceName, 120), sourceUrl: limitedText(value.sourceUrl, 500), sourceType,
            verifiedAt: limitedText(value.verifiedAt, 32), nutritionScope,
            servingType: limitedText(value.servingType, 40) || "item",
            popularityScore: Math.max(0, Math.min(100, Math.round(Number(value.popularityScore) || 0)))
        }
    };
}

async function stageRestaurantFood(user, body, request, env) {
    if (!isAdminUser(user, env)) return json({ error: "Admin access required." }, 403, request, env);
    const validation = validateRestaurantFoodCandidate(body);
    const food = validation.food;
    if (!food.name || !food.brand) return json({ error: "Name and restaurant are required.", validation }, 400, request, env);
    const now = new Date().toISOString();
    await env.DB.prepare(`INSERT OR REPLACE INTO restaurant_food_staging
        (id, name, brand, restaurant_slug, country_code, region_code, menu_category, search_text,
         serving_label, serving_grams, calories, protein_g, carbs_g, fat_g, fiber_g, source_name,
         source_url, source_type, verified_at, nutrition_scope, serving_type, popularity_score,
         validation_status, validation_errors, submitted_by, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`)
        .bind(food.id, food.name, food.brand, food.restaurantSlug, food.countryCode, food.regionCode, food.menuCategory,
            food.searchText, food.servingLabel, food.servingGrams, food.calories, food.protein, food.carbs, food.fat,
            food.fiber, food.sourceName, food.sourceUrl, food.sourceType, food.verifiedAt, food.nutritionScope,
            food.servingType, food.popularityScore, JSON.stringify(validation.errors), user.id, now).run();
    return json({ ok: true, id: food.id, validation }, 201, request, env);
}

async function reviewRestaurantFood(user, id, body, request, env) {
    if (!isAdminUser(user, env)) return json({ error: "Admin access required." }, 403, request, env);
    const action = body?.action === "approve" ? "approved" : body?.action === "reject" ? "rejected" : "";
    if (!action) return json({ error: "Choose approve or reject." }, 400, request, env);
    const row = await env.DB.prepare("SELECT * FROM restaurant_food_staging WHERE id = ?").bind(id).first();
    if (!row) return json({ error: "Staged food not found." }, 404, request, env);
    const validationErrors = JSON.parse(row.validation_errors || "[]");
    if (action === "approved" && validationErrors.length) return json({ error: "Resolve validation errors before approval.", validationErrors }, 409, request, env);
    const now = new Date().toISOString();
    if (action === "approved") {
        await env.DB.prepare(`INSERT INTO verified_foods
            (id, name, brand, category, country_code, search_text, serving_label, serving_grams, calories,
             protein_g, carbs_g, fat_g, fiber_g, source_name, source_url, verified_at, status, created_at, updated_at,
             restaurant_slug, region_code, source_type, verification_status, nutrition_scope, serving_type,
             popularity_score, last_checked_at, next_review_at)
            VALUES (?, ?, ?, 'Restaurant food', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, 'verified', ?, ?, ?, ?, datetime(?, '+90 days'))
            ON CONFLICT(id) DO UPDATE SET name=excluded.name, brand=excluded.brand, country_code=excluded.country_code,
             search_text=excluded.search_text, serving_label=excluded.serving_label, serving_grams=excluded.serving_grams,
             calories=excluded.calories, protein_g=excluded.protein_g, carbs_g=excluded.carbs_g, fat_g=excluded.fat_g,
             fiber_g=excluded.fiber_g, source_name=excluded.source_name, source_url=excluded.source_url,
             verified_at=excluded.verified_at, updated_at=excluded.updated_at, verification_status='verified',
             nutrition_scope=excluded.nutrition_scope, popularity_score=excluded.popularity_score,
             last_checked_at=excluded.last_checked_at, next_review_at=excluded.next_review_at, status='active'`)
            .bind(row.id, row.name, row.brand, row.country_code, row.search_text, row.serving_label, row.serving_grams,
                row.calories, row.protein_g || 0, row.carbs_g || 0, row.fat_g || 0, row.fiber_g || 0,
                row.source_name, row.source_url, row.verified_at, now, now, row.restaurant_slug, row.region_code,
                row.source_type, row.nutrition_scope, row.serving_type, row.popularity_score, now, now).run();
    }
    await env.DB.prepare(`UPDATE restaurant_food_staging SET validation_status = ?, reviewed_by = ?, reviewed_at = ?, review_note = ? WHERE id = ?`)
        .bind(action, user.id, now, limitedText(body?.note, 500), id).run();
    return json({ ok: true, status: action }, 200, request, env);
}

async function getRestaurantCatalogueAdminData(env) {
    try {
        const [audit, misses, dueReviews, staging] = await Promise.all([
            env.DB.prepare("SELECT * FROM restaurant_catalogue_audit ORDER BY country_code, item_count DESC, brand").all(),
            env.DB.prepare(`SELECT query_normalized, country_code, COUNT(*) AS searches, MAX(created_at) AS last_searched_at
                FROM food_search_misses WHERE created_at >= datetime('now', '-30 days')
                GROUP BY query_normalized, country_code ORDER BY searches DESC, last_searched_at DESC LIMIT 20`).all(),
            env.DB.prepare(`SELECT id, name, brand, country_code, source_url, next_review_at
                FROM verified_foods WHERE status='active' AND next_review_at <= datetime('now')
                ORDER BY next_review_at LIMIT 30`).all(),
            env.DB.prepare(`SELECT id, name, brand, country_code, serving_label, calories, source_url,
                nutrition_scope, validation_errors, submitted_at FROM restaurant_food_staging
                WHERE validation_status='pending' ORDER BY submitted_at LIMIT 30`).all()
        ]);
        return { audit: audit.results || [], misses: misses.results || [], dueReviews: dueReviews.results || [], staging: staging.results || [] };
    }
    catch (error) {
        console.error(JSON.stringify({ event: "restaurant_catalogue_admin_failed", reason: String(error?.message || error) }));
        return { audit: [], misses: [], dueReviews: [], staging: [], migrationPending: true };
    }
}

async function getLocalUsageSummary(env, since, timeZone) {
    const [usage, workouts, onboarding, basicDays, weightDays] = await Promise.all([
        env.DB.prepare(`SELECT user_id, event_name, occurred_at
            FROM usage_events
            WHERE occurred_at >= ? AND event_name IN ('app_active', 'food_logged')`).bind(since).all(),
        env.DB.prepare(`SELECT user_id, occurred_at
            FROM product_events
            WHERE occurred_at >= ? AND event_name = 'workout_completed'`).bind(since).all(),
        env.DB.prepare(`SELECT user_id, event_name, event_key, occurred_at FROM product_events WHERE occurred_at >= ? AND event_key LIKE 'onboarding-v3%' AND event_name IN ('onboarding_started','onboarding_step_viewed','onboarding_skipped','onboarding_plan_created','onboarding_first_action','onboarding_completed','onboarding_paywall_viewed','onboarding_membership_choice')`).bind(since).all(),
        env.DB.prepare(`SELECT user_id,day,MAX(last_seen_at) AS last_seen_at,MAX(CASE WHEN kind='workout' THEN last_seen_at END) AS workout_at,MAX(CASE WHEN kind='food' THEN last_seen_at END) AS food_at FROM daily_engagement WHERE day >= ? GROUP BY user_id,day`).bind(localDateKey(since,timeZone)).all(),
        env.DB.prepare(`SELECT user_id,day FROM daily_weight_engagement WHERE day >= ?`).bind(localDateKey(since,timeZone)).all()
    ]);
    const days = new Map();
    const activeDaysByUser = new Map();
    const dayFor = occurredAt => {
        const key = localDateKey(occurredAt, timeZone);
        if (!days.has(key)) days.set(key, { day: key, activeUsers: new Set(), foods: 0, workouts: 0 });
        return days.get(key);
    };
    for (const event of usage?.results || []) {
        const day = dayFor(event.occurred_at);
        if (event.event_name === "food_logged") {
            day.foods += 1;
            continue;
        }
        day.activeUsers.add(event.user_id);
        if (!activeDaysByUser.has(event.user_id)) activeDaysByUser.set(event.user_id, new Set());
        activeDaysByUser.get(event.user_id).add(day.day);
    }
    for (const event of workouts?.results || []) dayFor(event.occurred_at).workouts += 1;
    const lastBasicSeen=new Map(),lastBasicDay=new Map();
    for(const event of [...(basicDays?.results||[]),...(weightDays?.results||[])]){
        if(event.last_seen_at&&event.last_seen_at>(lastBasicSeen.get(event.user_id)||""))lastBasicSeen.set(event.user_id,event.last_seen_at);
        if(event.day>(lastBasicDay.get(event.user_id)||""))lastBasicDay.set(event.user_id,event.day);
        if(!days.has(event.day))days.set(event.day,{day:event.day,activeUsers:new Set(),foods:0,workouts:0});
        days.get(event.day).activeUsers.add(event.user_id);
        if(!activeDaysByUser.has(event.user_id))activeDaysByUser.set(event.user_id,new Set());
        activeDaysByUser.get(event.user_id).add(event.day);
    }
    const onboardingSummary=summarizeOnboarding({events:onboarding?.results||[],usage:usage?.results||[],workouts:workouts?.results||[],reportedDays:basicDays?.results||[],dateKey:value=>localDateKey(value,timeZone),today:localDateKey(new Date(),timeZone)});
    return {
        onboardingSummary,
        activeDaysByUser,lastBasicSeen,lastBasicDay,
        daily: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)).map(day => ({
            day: day.day,
            active_users: day.activeUsers.size,
            foods: day.foods,
            workouts: day.workouts
        })),
        repeatUsers: [...activeDaysByUser.values()].filter(activeDays => activeDays.size >= 2).length
    };
}

async function getPlatformAnalytics(env, since, activeSince, today) {
    const platformExpression = `CASE WHEN json_extract(metadata_json, '$.platform') = 'ios' THEN 'ios' WHEN json_extract(metadata_json, '$.platform') = 'pwa' THEN 'pwa' ELSE 'unknown' END`;
    const signupExpression = `CASE WHEN signup_platform = 'ios' THEN 'ios' WHEN signup_platform = 'pwa' THEN 'pwa' ELSE 'unknown' END`;
    const [activity, engagement, versions, firstIos, signups, conversions, bothPlatforms] = await Promise.all([
        env.DB.prepare(`SELECT ${platformExpression} AS platform,
                COUNT(DISTINCT CASE WHEN occurred_at >= ? THEN user_id END) AS active_users,
                COUNT(DISTINCT CASE WHEN occurred_at >= ? THEN user_id END) AS active_users_7d,
                COUNT(DISTINCT CASE WHEN occurred_at >= ? AND occurred_at < ? THEN user_id END) AS users_today
            FROM usage_events WHERE event_name = 'app_active' GROUP BY platform`).bind(since, activeSince, today.start, today.end).all(),
        env.DB.prepare(`SELECT platform,
                SUM(CASE WHEN kind = 'food' THEN 1 ELSE 0 END) AS foods_logged,
                COUNT(DISTINCT CASE WHEN kind = 'food' THEN user_id END) AS food_log_users,
                SUM(CASE WHEN kind = 'workout' THEN 1 ELSE 0 END) AS workouts,
                COUNT(DISTINCT CASE WHEN kind = 'workout' THEN user_id END) AS workout_users,
                COUNT(DISTINCT user_id) AS engaged_users
            FROM (
                SELECT user_id, 'food' AS kind, ${platformExpression} AS platform FROM usage_events WHERE event_name = 'food_logged' AND occurred_at >= ?
                UNION ALL
                SELECT user_id, 'workout' AS kind, ${platformExpression} AS platform FROM product_events WHERE event_name = 'workout_completed' AND occurred_at >= ?
            ) GROUP BY platform`).bind(since, since).all(),
        env.DB.prepare(`SELECT COALESCE(NULLIF(json_extract(metadata_json, '$.appVersion'), ''), 'Unknown') AS app_version,
                COALESCE(NULLIF(json_extract(metadata_json, '$.appBuild'), ''), 'Unknown') AS app_build,
                COUNT(DISTINCT user_id) AS users, MAX(occurred_at) AS last_seen_at
            FROM usage_events WHERE event_name = 'app_active' AND occurred_at >= ? AND json_extract(metadata_json, '$.platform') = 'ios'
            GROUP BY app_version, app_build ORDER BY users DESC, last_seen_at DESC`).bind(since).all(),
        env.DB.prepare(`SELECT COUNT(*) AS users FROM (
                SELECT user_id, MIN(occurred_at) AS first_seen_at FROM usage_events
                WHERE event_name = 'app_active' AND json_extract(metadata_json, '$.platform') = 'ios' GROUP BY user_id
            ) WHERE first_seen_at >= ?`).bind(since).first(),
        env.DB.prepare(`SELECT ${signupExpression} AS platform,
                COUNT(*) AS new_users,
                SUM(CASE WHEN created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS new_users_today
            FROM users WHERE created_at >= ?
            GROUP BY platform`).bind(today.start, today.end, since).all(),
        env.DB.prepare(`SELECT COUNT(*) AS users
            FROM users
            WHERE signup_platform = 'pwa' AND first_ios_at IS NOT NULL AND first_ios_at >= ?`).bind(since).first(),
        env.DB.prepare(`SELECT COUNT(*) AS users
            FROM users WHERE first_ios_at IS NOT NULL AND first_pwa_at IS NOT NULL`).first()
    ]);
    const rows = new Map(["ios", "pwa", "unknown"].map(platform => [platform, {
        platform, active_users: 0, active_users_7d: 0, users_today: 0, engaged_users: 0,
        foods_logged: 0, food_log_users: 0, workouts: 0, workout_users: 0, new_users: 0, new_users_today: 0
    }]));
    for (const result of activity?.results || []) Object.assign(rows.get(result.platform), result);
    for (const result of engagement?.results || []) Object.assign(rows.get(result.platform), result);
    for (const result of signups?.results || []) Object.assign(rows.get(result.platform), result);
    return {
        platforms: [...rows.values()],
        iosFirstSeenUsers: Number(firstIos?.users || 0),
        iosVersions: versions?.results || [],
        pwaToIosConversions: Number(conversions?.users || 0),
        bothPlatforms: Number(bothPlatforms?.users || 0)
    };
}

function signupPlatformCounts(rows) {
    const counts = { ios: 0, pwa: 0, unknown: 0 };
    for (const row of rows || []) {
        const platform = row?.signup_platform === "ios" ? "ios" : row?.signup_platform === "pwa" ? "pwa" : "unknown";
        counts[platform] += 1;
    }
    return counts;
}


async function sendAdminTestEmail(user, request, env) {
    if (!isAdminUser(user, env)) return json({ error: "Admin access required." }, 403, request, env);
    const recipient = normalizeEmail(user?.email);
    if (!recipient) return json({ error: "The signed-in owner account does not have a valid email address." }, 400, request, env);
    if (!env.RESEND_API_KEY) return json({ error: "Resend is not configured on the production Worker." }, 503, request, env);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(RESEND_EMAIL_API, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${env.RESEND_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                from: SUPPORT_FROM,
                to: [recipient],
                subject: "Level Up email delivery test",
                text: "Resend is connected to the Level Up production backend. Email delivery from support@leveluphypertrophy.com is working.",
                html: "<p><strong>Resend is connected to Level Up.</strong></p><p>Email delivery from <code>support@leveluphypertrophy.com</code> is working.</p>",
                tags: [{ name: "category", value: "admin_test" }]
            }),
            signal: controller.signal
        });
        let payload = {};
        try { payload = await response.json(); } catch {}
        if (!response.ok) {
            console.error(JSON.stringify({
                event: "resend_admin_test_failed",
                status: response.status,
                code: limitedText(payload?.name || payload?.code, 80),
                message: limitedText(payload?.message, 240)
            }));
            return json({ error: payload?.message || "Resend rejected the test email." }, 502, request, env);
        }
        console.info(JSON.stringify({ event: "resend_admin_test_sent", recipient, emailId: payload?.id || null }));
        return json({ ok: true, id: payload?.id || null, to: recipient, from: SUPPORT_FROM }, 200, request, env);
    }
    catch (error) {
        console.error(JSON.stringify({
            event: "resend_admin_test_failed",
            reason: error?.name === "AbortError" ? "timeout" : String(error?.message || error)
        }));
        return json({ error: "The Resend test request could not be completed." }, 502, request, env);
    }
    finally {
        clearTimeout(timeout);
    }
}


async function recordIosLaunchClick(request, env) {
    const now = new Date().toISOString();
    try {
        await env.DB.prepare(`
            INSERT INTO email_campaign_clicks (id, campaign_key, clicked_at)
            VALUES (?, ?, ?)
        `).bind(crypto.randomUUID(), IOS_LAUNCH_CAMPAIGN_KEY, now).run();
    } catch (error) {
        console.error(JSON.stringify({ event: "ios_launch_click_write_failed", message: String(error?.message || error) }));
    }
    return Response.redirect(IOS_APP_STORE_URL, 302);
}

async function unsubscribeEmailRecipient(token, request, env) {
    const normalizedToken = String(token || "").toLowerCase();
    const now = new Date().toISOString();
    const result = await env.DB.prepare(`
        UPDATE email_unsubscribe_tokens
        SET unsubscribed_at = COALESCE(unsubscribed_at, ?)
        WHERE token = ?
    `).bind(now, normalizedToken).run();
    const found = Number(result?.meta?.changes || 0) > 0;
    const title = found ? "You’re unsubscribed" : "This unsubscribe link is not valid";
    const message = found
        ? "You will no longer receive Level Up promotional emails at this address."
        : "This link could not be matched to a Level Up email recipient.";
    return new Response(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;background:#09090b;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"><main style="max-width:560px;margin:60px auto;padding:24px"><div style="border-top:4px solid #dc2626;background:#111113;border-radius:16px;padding:28px;border:1px solid #27272a"><div style="color:#ef4444;font-size:12px;font-weight:800;letter-spacing:.14em">LEVEL UP</div><h1 style="margin:10px 0 8px;font-size:28px">${title}</h1><p style="color:#d4d4d8;line-height:1.6">${message}</p><p style="color:#71717a;font-size:12px;margin-top:24px">${EMAIL_MAILING_ADDRESS}<br>support@leveluphypertrophy.com</p></div></main></body></html>`, {
        status: found ? 200 : 404,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
    });
}

function iosLaunchEmailContent({ testMode = false, unsubscribeUrl = "" } = {}) {
    const appStoreHref = testMode ? IOS_APP_STORE_URL : IOS_LAUNCH_TRACK_URL;
    const previewNote = testMode
        ? '<div style="margin:0 0 18px;padding:10px 12px;border:1px solid #3f3f46;border-radius:10px;background:#18181b;color:#d4d4d8;font-size:12px;"><strong style="color:#fff;">OWNER TEST</strong> — this is a preview. No Level Up users were emailed.</div>'
        : '';
    const html = `<!doctype html>
<html>
<body style="margin:0;background:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#f4f4f5;">
  <div style="display:none;max-height:0;overflow:hidden;">Level Up is now available on iPhone. Here is how to move your existing web data safely.</div>
  <div style="max-width:640px;margin:0 auto;padding:28px 18px 36px;">
    ${previewNote}
    <div style="border:1px solid #27272a;border-radius:18px;overflow:hidden;background:#111113;">
      <div style="padding:30px 26px 26px;border-top:4px solid #dc2626;">
        <div style="font-size:12px;font-weight:800;letter-spacing:.14em;color:#ef4444;">LEVEL UP · ACCOUNT UPDATE</div>
        <h1 style="margin:10px 0 10px;font-size:32px;line-height:1.08;color:#fff;">Level Up is now available on iPhone.</h1>
        <p style="margin:0;color:#d4d4d8;font-size:16px;line-height:1.6;">If you currently use Level Up on the web and want to move to the iOS app, your workout, weight, nutrition and saved-plan data can come with you.</p>
        <a href="${appStoreHref}" style="display:inline-block;margin-top:22px;padding:14px 19px;border-radius:10px;background:#dc2626;color:#fff;text-decoration:none;font-weight:800;">Open Level Up on the App Store</a>
      </div>

      <div style="padding:0 26px 6px;">
        <div style="padding:18px;border-radius:14px;background:#18181b;border:1px solid #27272a;">
          <div style="font-size:11px;font-weight:800;letter-spacing:.12em;color:#ef4444;">THANK YOU</div>
          <p style="margin:7px 0 0;color:#e4e4e7;font-size:15px;line-height:1.6;">Thank you for using Level Up and for the feedback that has helped improve it. This message is to make sure existing users know the iPhone app is available and how to move their data safely if they choose to switch.</p>
        </div>
      </div>

      <div style="padding:20px 26px 28px;">
        <h2 style="margin:0 0 10px;font-size:21px;color:#fff;">Before switching from the web app</h2>
        <ol style="margin:0;padding-left:22px;color:#d4d4d8;line-height:1.65;">
          <li style="margin-bottom:12px;"><strong style="color:#fff;">Save a local backup.</strong> On the web app, open <strong>More → Exports &amp; Backup → Export Backup</strong> and keep the downloaded JSON file.</li>
          <li style="margin-bottom:12px;"><strong style="color:#fff;">Upload your latest web data.</strong> Open <strong>More → Account &amp; Cloud</strong>. Sign in if needed, make sure your existing data is visible, then tap <strong>Back Up Now</strong>. Wait for confirmation and check that the cloud backup date updated.</li>
          <li style="margin-bottom:12px;"><strong style="color:#fff;">Generate a transfer code.</strong> In <strong>Account &amp; Cloud</strong>, tap <strong>Generate Transfer Code</strong>. In the iPhone app, choose <strong>Already use Level Up on the web?</strong> and enter that one-time code within 10 minutes.</li>
          <li><strong style="color:#fff;">Verify your data before continuing.</strong> Check your recent workouts, weight entries, nutrition log and plans in the iPhone app. Keep the web app and exported backup until everything looks right.</li>
        </ol>

        <div style="margin-top:20px;padding:14px 16px;border-radius:12px;background:#18181b;color:#d4d4d8;font-size:14px;line-height:1.5;"><strong style="color:#fff;">Important:</strong> the transfer code connects your account; <strong>Back Up Now</strong> is what uploads your current web data. Generating a code by itself does not upload unsynced entries.</div>

        <a href="${appStoreHref}" style="display:inline-block;margin-top:22px;padding:14px 19px;border-radius:10px;background:#dc2626;color:#fff;text-decoration:none;font-weight:800;">Open the iPhone app listing</a>
      </div>
    </div>
    <p style="margin:18px 6px 0;color:#71717a;font-size:12px;line-height:1.6;">Level Up<br>${EMAIL_MAILING_ADDRESS}<br>leveluphypertrophy.com · support@leveluphypertrophy.com${testMode ? '<br>The live notice will include a one-click unsubscribe link.' : unsubscribeUrl ? `<br><a href="${unsubscribeUrl}" style="color:#a1a1aa;">Unsubscribe from future Level Up emails</a>` : ''}</p>
  </div>
</body>
</html>`;

    const text = `Level Up is now available on iPhone.

If you currently use Level Up on the web and want to move to the iOS app, your workout, weight, nutrition and saved-plan data can come with you.

Thank you for using Level Up and for the feedback that has helped improve it. This message is to make sure existing users know the iPhone app is available and how to move their data safely if they choose to switch.

Open the App Store:
${testMode ? IOS_APP_STORE_URL : IOS_LAUNCH_TRACK_URL}

BEFORE SWITCHING FROM THE WEB APP

1. Save a local backup: More → Exports & Backup → Export Backup. Keep the downloaded JSON file.
2. Upload your latest web data: More → Account & Cloud → Back Up Now. Wait for confirmation and check that the cloud backup date updated.
3. Generate a transfer code: Account & Cloud → Generate Transfer Code. In the iPhone app choose "Already use Level Up on the web?" and enter the one-time code within 10 minutes.
4. Verify recent workouts, weight entries, nutrition log and plans before making new iPhone entries.

Important: the transfer code connects your account. Back Up Now is what uploads your current web data. Generating a code by itself does not upload unsynced entries.

Level Up
${EMAIL_MAILING_ADDRESS}
leveluphypertrophy.com
support@leveluphypertrophy.com${testMode ? "\n\nOWNER TEST: No Level Up users were emailed. The live notice will include a one-click unsubscribe link." : unsubscribeUrl ? `\nUnsubscribe: ${unsubscribeUrl}` : ""}`;
    return { html, text };
}
async function sendAdminIosLaunchTestEmail(user, request, env) {
    if (!isAdminUser(user, env)) return json({ error: "Admin access required." }, 403, request, env);
    const recipient = normalizeEmail(user?.email);
    if (!recipient) return json({ error: "The signed-in owner account does not have a valid email address." }, 400, request, env);
    if (!env.RESEND_API_KEY) return json({ error: "Resend is not configured on the production Worker." }, 503, request, env);

    const content = iosLaunchEmailContent({ testMode: true });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(RESEND_EMAIL_API, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${env.RESEND_API_KEY}`,
                "Content-Type": "application/json",
                "Idempotency-Key": `ios-launch-owner-test/${recipient}/${crypto.randomUUID()}`
            },
            body: JSON.stringify({
                from: SUPPORT_FROM,
                to: [recipient],
                subject: `[TEST] ${IOS_LAUNCH_EMAIL_SUBJECT}`,
                html: content.html,
                text: content.text,
                tags: [
                    { name: "category", value: "ios_launch" },
                    { name: "mode", value: "owner_test" }
                ]
            }),
            signal: controller.signal
        });
        let payload = {};
        try { payload = await response.json(); } catch {}
        if (!response.ok) {
            console.error(JSON.stringify({
                event: "resend_ios_launch_test_failed",
                status: response.status,
                code: limitedText(payload?.name || payload?.code, 80),
                message: limitedText(payload?.message, 240)
            }));
            return json({ error: payload?.message || "Resend rejected the announcement test." }, 502, request, env);
        }
        console.info(JSON.stringify({ event: "resend_ios_launch_test_sent", recipient, emailId: payload?.id || null }));
        return json({
            ok: true,
            id: payload?.id || null,
            to: recipient,
            from: SUPPORT_FROM,
            subject: IOS_LAUNCH_EMAIL_SUBJECT
        }, 200, request, env);
    }
    catch (error) {
        console.error(JSON.stringify({
            event: "resend_ios_launch_test_failed",
            reason: error?.name === "AbortError" ? "timeout" : String(error?.message || error)
        }));
        return json({ error: "The iOS announcement test could not be completed." }, 502, request, env);
    }
    finally {
        clearTimeout(timeout);
    }
}



async function getResendIosLaunchProviderStatus(env) {
    if (!env.RESEND_API_KEY) return { available: false, productionCount: 0, testCount: 0, lastEvent: null, error: "Resend is not configured." };
    let after = "";
    let productionCount = 0;
    let testCount = 0;
    let lastEvent = null;
    try {
        for (let page = 0; page < 10; page += 1) {
            const url = new URL(RESEND_EMAIL_API);
            url.searchParams.set("limit", "100");
            if (after) url.searchParams.set("after", after);
            const response = await fetch(url.toString(), {
                headers: { "Authorization": `Bearer ${env.RESEND_API_KEY}` }
            });
            const payload = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(payload?.message || "Resend email history could not be read.");
            const emails = Array.isArray(payload?.data) ? payload.data : [];
            for (const email of emails) {
                if (email?.subject === IOS_LAUNCH_EMAIL_SUBJECT) {
                    productionCount += 1;
                    if (!lastEvent) lastEvent = email?.last_event || null;
                }
                if (email?.subject === `[TEST] ${IOS_LAUNCH_EMAIL_SUBJECT}`) testCount += 1;
            }
            if (!payload?.has_more || !emails.length) break;
            after = emails[emails.length - 1]?.id || "";
            if (!after) break;
        }
        return { available: true, productionCount, testCount, lastEvent, error: null };
    } catch (error) {
        return {
            available: false,
            productionCount: 0,
            testCount: 0,
            lastEvent: null,
            error: limitedText(String(error?.message || error), 240)
        };
    }
}

async function sendAdminIosLaunchServiceNotice(user, request, env) {
    if (!isAdminUser(user, env)) return json({ error: "Admin access required." }, 403, request, env);
    if (!env.RESEND_API_KEY) return json({ error: "Resend is not configured on the production Worker." }, 503, request, env);

    const existing = await env.DB.prepare(
        "SELECT status, recipient_count, sent_at, updated_at, error_message FROM email_campaign_sends WHERE campaign_key = ?"
    ).bind(IOS_LAUNCH_CAMPAIGN_KEY).first();
    const providerBefore = await getResendIosLaunchProviderStatus(env);
    const expectedPreviously = Number(existing?.recipient_count || 0);
    if (existing?.status === "sent" && providerBefore.available && expectedPreviously > 0 && providerBefore.productionCount >= expectedPreviously) {
        return json({
            ok: true,
            alreadySent: true,
            recipientCount: expectedPreviously,
            sentAt: existing.sent_at || null,
            providerCount: providerBefore.productionCount
        }, 200, request, env);
    }
    if (existing?.status === "sending") {
        const ageMs = Date.now() - Date.parse(existing.updated_at || "");
        if (Number.isFinite(ageMs) && ageMs < 2 * 60 * 1000) {
            return json({ error: "This account update is still being processed. Try again in a minute if it does not complete." }, 409, request, env);
        }
    }

    const recipientRows = await env.DB.prepare(`
        SELECT u.id, u.email
        FROM users u
        LEFT JOIN email_unsubscribe_tokens eut ON eut.user_id = u.id
        WHERE u.beta_status = 'active'
          AND u.email IS NOT NULL
          AND trim(u.email) <> ''
          AND eut.unsubscribed_at IS NULL
        ORDER BY u.created_at ASC
    `).all();
    const recipients = (recipientRows?.results || [])
        .map(row => ({ id: row.id, email: normalizeEmail(row.email) }))
        .filter(row => row.id && row.email);

    if (!recipients.length) return json({ error: "No eligible registered email recipients were found." }, 409, request, env);

    const now = new Date().toISOString();
    await env.DB.prepare(`
        INSERT INTO email_campaign_sends (campaign_key, status, recipient_count, sent_at, updated_at, error_message)
        VALUES (?, 'sending', ?, NULL, ?, NULL)
        ON CONFLICT(campaign_key) DO UPDATE SET
            status = 'sending',
            recipient_count = excluded.recipient_count,
            sent_at = NULL,
            updated_at = excluded.updated_at,
            error_message = NULL
    `).bind(IOS_LAUNCH_CAMPAIGN_KEY, recipients.length, now).run();

    const tokens = [];
    for (const recipient of recipients) {
        const existingToken = await env.DB.prepare(
            "SELECT token FROM email_unsubscribe_tokens WHERE user_id = ?"
        ).bind(recipient.id).first();
        const token = existingToken?.token || crypto.randomUUID();
        if (!existingToken?.token) {
            await env.DB.prepare(`
                INSERT INTO email_unsubscribe_tokens (token, user_id, email, created_at, unsubscribed_at)
                VALUES (?, ?, ?, ?, NULL)
            `).bind(token, recipient.id, recipient.email, now).run();
        }
        tokens.push({ ...recipient, token });
    }

    try {
        let sentCount = 0;
        for (let offset = 0; offset < tokens.length; offset += 100) {
            const chunk = tokens.slice(offset, offset + 100);
            const batch = chunk.map(recipient => {
                const unsubscribeUrl = `https://api.leveluphypertrophy.com/email/unsubscribe/${recipient.token}`;
                const content = iosLaunchEmailContent({ unsubscribeUrl });
                return {
                    from: SUPPORT_FROM,
                    to: [recipient.email],
                    subject: IOS_LAUNCH_EMAIL_SUBJECT,
                    html: content.html,
                    text: content.text,
                    tags: [
                        { name: "category", value: "account_update" },
                        { name: "campaign", value: "ios_launch_2026_09" }
                    ]
                };
            });
            const response = await fetch(RESEND_BATCH_API, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${env.RESEND_API_KEY}`,
                    "Content-Type": "application/json",
                    "Idempotency-Key": `${IOS_LAUNCH_CAMPAIGN_KEY}/batch/${Math.floor(offset / 100)}`
                },
                body: JSON.stringify(batch)
            });
            let payload = {};
            try { payload = await response.json(); } catch {}
            if (!response.ok) {
                throw new Error(payload?.message || `Resend rejected batch ${Math.floor(offset / 100) + 1}.`);
            }
            const accepted = Array.isArray(payload?.data) ? payload.data.filter(item => item?.id) : [];
            if (accepted.length !== chunk.length) {
                throw new Error(`Resend accepted ${accepted.length} of ${chunk.length} emails in batch ${Math.floor(offset / 100) + 1}.`);
            }
            sentCount += accepted.length;
        }

        const providerAfter = await getResendIosLaunchProviderStatus(env);
        const sentAt = new Date().toISOString();
        await env.DB.prepare(`
            UPDATE email_campaign_sends
            SET status = 'sent', recipient_count = ?, sent_at = ?, updated_at = ?, error_message = NULL
            WHERE campaign_key = ?
        `).bind(sentCount, sentAt, sentAt, IOS_LAUNCH_CAMPAIGN_KEY).run();

        console.info(JSON.stringify({
            event: "ios_launch_service_notice_sent",
            campaign: IOS_LAUNCH_CAMPAIGN_KEY,
            recipientCount: sentCount,
            providerCount: providerAfter.productionCount
        }));
        return json({
            ok: true,
            recipientCount: sentCount,
            sentAt,
            providerCount: providerAfter.productionCount,
            providerHistoryCaughtUp: !providerAfter.available || providerAfter.productionCount >= sentCount
        }, 200, request, env);
    }
    catch (error) {
        const failedAt = new Date().toISOString();
        await env.DB.prepare(`
            UPDATE email_campaign_sends
            SET status = 'failed', updated_at = ?, error_message = ?
            WHERE campaign_key = ?
        `).bind(failedAt, limitedText(String(error?.message || error), 500), IOS_LAUNCH_CAMPAIGN_KEY).run();
        console.error(JSON.stringify({
            event: "ios_launch_service_notice_failed",
            campaign: IOS_LAUNCH_CAMPAIGN_KEY,
            message: String(error?.message || error)
        }));
        return json({
            error: "The iOS account update was only partially accepted by Resend.",
            detail: limitedText(String(error?.message || error), 500),
            acceptedCount: sentCount,
            expectedCount: recipients.length
        }, 502, request, env);
    }
}

async function recordBackupOutcome(db,day,status) {
    const column=status>=200&&status<300?"successful":status===409?"conflicts":status>=400&&status<500?"rejected":"failed";
    await db.prepare(`INSERT INTO backup_service_daily(day,${column}) VALUES(?,1)
       ON CONFLICT(day) DO UPDATE SET ${column}=${column}+1`).bind(day).run();
}
async function getAggregateBusinessMetrics(db,today,since,now) {
    const [apple,status,backup,subscriptions]=await Promise.all([
        db.prepare("SELECT report,granularity,day,processing_day,metrics_json FROM apple_aggregate_analytics WHERE day>=? ORDER BY day DESC,report,granularity LIMIT 1500").bind(since.slice(0,10)).all(),
        db.prepare("SELECT checked_at,state,report_count FROM apple_analytics_sync_status WHERE id=1").first(),
        db.prepare("SELECT day,successful,conflicts,rejected,failed FROM backup_service_daily WHERE day>=? ORDER BY day DESC").bind(since.slice(0,10)).all(),
        db.prepare(`WITH trials AS (
           SELECT account_token,original_id,purchased_ms,expires_ms,trial_first_disabled_ms FROM subscription_sales
           WHERE environment='Production' AND trial=1 AND purchased_ms>=? AND purchased_ms<=?
        ), cohort AS (
           SELECT *, EXISTS(SELECT 1 FROM subscription_sales s
                WHERE s.environment='Production' AND s.account_token=trials.account_token AND s.original_id=trials.original_id
                AND s.trial=0 AND s.price_milli>0 AND s.purchased_ms>=trials.purchased_ms AND s.purchased_ms<=?
                AND s.revoked_ms IS NULL) AS converted
           FROM trials
        )
        SELECT COUNT(*) AS trials,COUNT(CASE WHEN purchased_ms>=? AND purchased_ms<? THEN 1 END) AS trials_today,
        COUNT(CASE WHEN trial_first_disabled_ms IS NOT NULL THEN 1 END) AS trials_renewal_disabled,
        COUNT(CASE WHEN expires_ms<=? THEN 1 END) AS matured_trials,
        COUNT(CASE WHEN expires_ms<=? AND converted THEN 1 END) AS converted_matured_trials
        FROM cohort`).bind(Date.parse(since),now,now,Date.parse(today.start),Date.parse(today.end),now,now).first()
    ]);
    return {apple:{rows:(apple.results||[]).map(({metrics_json,...r})=>({...r,metrics:JSON.parse(metrics_json)})),status:status||null},backup:backup.results||[],subscriptions:subscriptions||{}};
}

// Operational service counters use existing account and backup metadata only.
// They describe service demand and reliability, not app openings or user behaviour.
async function getOperationalServiceSummary(db, today, since) {
    // Existing necessary service metadata only; no additional app-use event,
    // fitness content, consent-dependent analytics, or per-account profile.
    // The union prevents a sign-in plus a backup from counting the same
    // account twice. Only recent indexed metadata is read.
    return db.prepare(`WITH signins AS MATERIALIZED (
         SELECT user_id,MAX(created_at) AS latest FROM sessions
         WHERE created_at >= ? AND created_at < ? GROUP BY user_id
    ), backup_recency AS MATERIALIZED (
         SELECT user_id,updated_at AS latest FROM backups
         WHERE updated_at >= ? AND updated_at < ?
    ), service_accounts AS (
         SELECT user_id,MAX(latest) AS latest FROM (
             SELECT user_id,latest FROM signins
             UNION ALL SELECT user_id,latest FROM backup_recency
         ) GROUP BY user_id
    )
    SELECT (SELECT COUNT(*) FROM signins WHERE latest>=?) AS accounts_signed_in_today,
           (SELECT COUNT(*) FROM signins) AS accounts_signed_in_7d,
           (SELECT COUNT(*) FROM backup_recency WHERE latest>=?) AS accounts_backed_up_today,
           (SELECT COUNT(*) FROM backup_recency) AS accounts_backed_up_7d,
           (SELECT COUNT(*) FROM service_accounts WHERE latest>=?) AS accounts_service_today,
           (SELECT COUNT(*) FROM service_accounts) AS accounts_service_7d`).bind(since,today.end,since,today.end,today.start,today.start,today.start).first();
}

async function getAdminAnalytics(user, url, request, env) {
    if (!isAdminUser(user, env)) return json({ error: "Admin access required." }, 403, request, env);
    const requestedDays = Number(url.searchParams.get("days") || 30);
    const days = Number.isFinite(requestedDays) ? Math.min(365, Math.max(7, Math.round(requestedDays))) : 30;
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const activeSince = new Date(Date.now() - 7 * 86400000).toISOString();
    const timeZone = analyticsTimeZone(env);
    const today = localDayBounds(Date.now(), timeZone);
    const requestedDate = String(url.searchParams.get("date") || "");
    const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && Number.isFinite(Date.parse(`${requestedDate}T12:00:00.000Z`))
        ? requestedDate
        : today.date;
    const selectedDay = localDayBounds(`${selectedDate}T12:00:00.000Z`, timeZone);
    const [totals, usageSummary, platformAnalytics, acquisition, people, feedbackSummary, feedback, workoutSources, selectedDayUsers, iosLaunchSend, iosLaunchProvider] = await Promise.all([
        env.DB.prepare(`SELECT
            COUNT(*) AS total_users,
            COUNT(CASE WHEN email IS NOT NULL AND trim(email) <> '' THEN 1 END) AS registered_email_users,
            COUNT(CASE WHEN lower(email) LIKE '%@privaterelay.appleid.com' THEN 1 END) AS apple_private_relay_users,
            (SELECT COUNT(*) FROM email_campaign_clicks WHERE campaign_key = '${IOS_LAUNCH_CAMPAIGN_KEY}') AS ios_launch_app_store_clicks,
            COUNT(CASE WHEN created_at >= ? THEN 1 END) AS new_users,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? THEN 1 END) AS new_users_today,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? AND signup_platform = 'ios' THEN 1 END) AS new_users_ios_today,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? AND signup_platform = 'pwa' THEN 1 END) AS new_users_pwa_today,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? AND (signup_platform IS NULL OR signup_platform NOT IN ('ios', 'pwa')) THEN 1 END) AS new_users_unknown_today,
            COUNT(CASE WHEN last_active_at >= ? THEN 1 END) AS active_users,
            COUNT(CASE WHEN last_active_at >= ? AND last_active_at < ? THEN 1 END) AS users_today,
            (SELECT COUNT(*) FROM (
                SELECT user_id FROM usage_events
                WHERE event_name = 'food_logged' AND occurred_at >= ? AND occurred_at < ?
                UNION
                SELECT user_id FROM product_events
                WHERE event_name = 'workout_completed' AND occurred_at >= ? AND occurred_at < ?
            )) AS engaged_users_today,
            (SELECT COUNT(*) FROM usage_events WHERE event_name = 'food_logged' AND occurred_at >= ?) AS foods_logged,
            (SELECT COUNT(DISTINCT user_id) FROM usage_events WHERE event_name = 'food_logged' AND occurred_at >= ?) AS food_log_users,
            (SELECT COUNT(*) FROM product_events WHERE event_name = 'workout_completed' AND occurred_at >= ?) AS workouts,
            (SELECT COUNT(DISTINCT user_id) FROM product_events WHERE event_name = 'workout_completed' AND occurred_at >= ?) AS workout_users,
            (SELECT COUNT(*) FROM product_events WHERE event_name = 'onboarding_completed' AND occurred_at >= ?) AS onboarding_completions
            FROM users`)
            .bind(
                since,
                today.start, today.end,
                today.start, today.end,
                today.start, today.end,
                today.start, today.end,
                activeSince,
                today.start, today.end,
                today.start, today.end, today.start, today.end,
                since, since, since, since, since
            ).first(),
        getLocalUsageSummary(env, since, timeZone),
        getPlatformAnalytics(env, since, activeSince, today),
        env.DB.prepare(`SELECT COALESCE(NULLIF(reported_source, ''), 'Not answered') AS source, COUNT(*) AS users
            FROM user_acquisition GROUP BY source ORDER BY users DESC`).all(),
        env.DB.prepare(`SELECT
                u.id,
                u.display_name,
                u.email,
                u.avatar_url,
                u.created_at,
                u.last_active_at,
                u.signup_platform,
                u.signup_app_version,
                u.signup_app_build,
                u.first_ios_at,
                u.first_pwa_at,
                MAX(
                    COALESCE(u.last_active_at, ''),
                    COALESCE((SELECT MAX(ue_latest.occurred_at) FROM usage_events ue_latest WHERE ue_latest.user_id = u.id), ''),
                    COALESCE((SELECT MAX(pe_latest.occurred_at) FROM product_events pe_latest WHERE pe_latest.user_id = u.id), ''),
                    u.created_at
                ) AS latest_activity_at,
                (SELECT COUNT(DISTINCT substr(ue.occurred_at, 1, 10)) FROM usage_events ue
                    WHERE ue.user_id = u.id AND ue.event_name = 'app_active' AND ue.occurred_at >= ?) AS active_days,
                (SELECT COUNT(*) FROM usage_events ue
                    WHERE ue.user_id = u.id AND ue.event_name = 'food_logged' AND ue.occurred_at >= ?) AS foods_logged,
                (SELECT COUNT(*) FROM product_events pe
                    WHERE pe.user_id = u.id AND pe.event_name = 'workout_completed' AND pe.occurred_at >= ?) AS workouts_logged
            FROM users u
            ORDER BY latest_activity_at DESC, u.created_at DESC
            LIMIT 500`).bind(since, since, since).all(),
        env.DB.prepare(`SELECT COUNT(*) AS responses, ROUND(AVG(rating), 2) AS average_rating,
            SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) AS rating_1,
            SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) AS rating_2,
            SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) AS rating_3,
            SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) AS rating_4,
            SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) AS rating_5
            FROM satisfaction_feedback WHERE created_at >= ?`).bind(since).first(),
        env.DB.prepare(`SELECT sf.id, sf.rating, sf.comment, sf.trigger_name, sf.app_version, sf.created_at,
                u.display_name, u.email
            FROM satisfaction_feedback sf JOIN users u ON u.id = sf.user_id
            WHERE sf.created_at >= ? ORDER BY sf.created_at DESC LIMIT 100`).bind(since).all(),
        env.DB.prepare(`SELECT workout_source, COUNT(*) AS workouts, COUNT(DISTINCT user_id) AS users
            FROM (
                SELECT user_id,
                    CASE
                        WHEN json_extract(metadata_json, '$.workoutSource') IN ('coach_builder', 'manual_builder', 'template_library', 'imported_routine', 'one_off')
                            THEN json_extract(metadata_json, '$.workoutSource')
                        WHEN json_extract(metadata_json, '$.planId') LIKE 'smart-%' THEN 'coach_builder'
                        WHEN json_extract(metadata_json, '$.planId') LIKE 'import-%' THEN 'imported_routine'
                        WHEN json_extract(metadata_json, '$.planId') LIKE 'one-off-%' THEN 'one_off'
                        ELSE 'legacy_unknown'
                    END AS workout_source
                FROM product_events
                WHERE event_name = 'workout_completed' AND occurred_at >= ?
            )
            GROUP BY workout_source
            ORDER BY workouts DESC`).bind(since).all(),
        env.DB.prepare(`WITH bounds AS (SELECT ? AS start, ? AS end),
            usage AS (
                SELECT user_id, MAX(occurred_at) AS latest,
                    SUM(CASE WHEN event_name = 'food_logged' THEN 1 ELSE 0 END) AS food_logs
                FROM usage_events, bounds
                WHERE event_name IN ('app_active','food_logged') AND occurred_at >= start AND occurred_at < end
                GROUP BY user_id
            ), workouts AS (
                SELECT user_id, MAX(occurred_at) AS latest, COUNT(*) AS workout_logs
                FROM product_events, bounds
                WHERE event_name = 'workout_completed' AND occurred_at >= start AND occurred_at < end
                GROUP BY user_id
            )
            SELECT u.id AS user_id, u.display_name, u.email, u.created_at,
                u.signup_platform, u.signup_app_version, u.signup_app_build,
                CASE WHEN u.created_at >= bounds.start AND u.created_at < bounds.end THEN 1 ELSE 0 END AS is_new,
                CASE WHEN usage.user_id IS NOT NULL OR workouts.user_id IS NOT NULL
                    OR (u.last_active_at >= bounds.start AND u.last_active_at < bounds.end) THEN 1 ELSE 0 END AS is_active,
                COALESCE(usage.food_logs,0) AS food_logs, COALESCE(workouts.workout_logs,0) AS workout_logs
            FROM users u CROSS JOIN bounds
            LEFT JOIN usage ON usage.user_id = u.id LEFT JOIN workouts ON workouts.user_id = u.id
            WHERE usage.user_id IS NOT NULL OR workouts.user_id IS NOT NULL
                OR (u.last_active_at >= bounds.start AND u.last_active_at < bounds.end)
                OR (u.created_at >= bounds.start AND u.created_at < bounds.end)
            ORDER BY is_active DESC, workout_logs DESC, food_logs DESC, u.created_at DESC
            `).bind(selectedDay.start, selectedDay.end).all(),
        env.DB.prepare(`SELECT status, recipient_count, sent_at, updated_at, error_message
            FROM email_campaign_sends WHERE campaign_key = ?`)
            .bind(IOS_LAUNCH_CAMPAIGN_KEY).first(),
        getResendIosLaunchProviderStatus(env)
    ]);
    const engagementCoverage=await env.DB.prepare(`SELECT COUNT(*) AS total,SUM(CASE WHEN p.allowed=1 THEN 1 ELSE 0 END) AS basic_enabled,SUM(CASE WHEN p.allowed=1 AND p.action_flags=1 THEN 1 ELSE 0 END) AS basic_actions_enabled,SUM(CASE WHEN p.allowed=0 THEN 1 ELSE 0 END) AS basic_declined,SUM(CASE WHEN p.allowed IS NULL THEN 1 ELSE 0 END) AS basic_unset FROM users u LEFT JOIN engagement_preferences p ON p.user_id=u.id`).first();
    const usageActivity=await observedActive(env.DB,today.date);
    const confirmed={confirmed_today:Number(usageActivity?.dau||0),confirmed_7d:Number(usageActivity?.wau||0),confirmed_30d:Number(usageActivity?.mau||0)};
    // Analytics' people list is limited to 500. Reuse it only if complete;
    // otherwise campaignReport reads the lightweight identity directory itself.
    const listedUsers=people?.results;
    const campaignUsers=listedUsers&&listedUsers.length===Number(totals?.total_users)?listedUsers:undefined;
    const [operationalService,businessMetrics,promoCampaign] = await Promise.all([
        getOperationalServiceSummary(env.DB, today, activeSince),
        getAggregateBusinessMetrics(env.DB,today,since,Date.now()),
        campaignReport(env.DB,"Production",{users:campaignUsers}).catch(()=>{console.warn("Promo campaign report unavailable");return null;})
    ]);
    const localTotals = { ...(totals || {}), repeat_users: usageSummary.repeatUsers, ...confirmed };
    const selectedConfirmed=await observedSignalsOnDay(env.DB,selectedDay.date);
    return json({
        days,
        since,
        timeZone,
        today: today.date,
        updatedAt: new Date().toISOString(),
        totals: localTotals,
        engagementCoverage,
        promoCampaign,
        operationalService,
        businessMetrics,
        daily: usageSummary.daily,
        platformAnalytics,
        acquisition: acquisition?.results || [],
        people: people?.results?.map(row=>({...row,active_days:usageSummary.activeDaysByUser.get(row.id)?.size||0,last_basic_day:usageSummary.lastBasicDay.get(row.id)||null,latest_activity_at:[row.latest_activity_at,usageSummary.lastBasicSeen.get(row.id)].filter(Boolean).sort().at(-1)||null})).sort((a,b)=>String(b.latest_activity_at||"").localeCompare(String(a.latest_activity_at||""))) || [],
        feedbackSummary: feedbackSummary || {},
        feedback: feedback?.results || [],
        workoutSources: workoutSources?.results || [],
        onboardingFunnel: usageSummary.onboardingSummary.funnel,
        onboardingMetrics: usageSummary.onboardingSummary.metrics,
        emailDelivery: {
            provider: "Resend",
            configured: Boolean(env.RESEND_API_KEY),
            from: SUPPORT_FROM,
            testRecipient: normalizeEmail(user?.email) || "",
            registeredRecipients: Number(localTotals.registered_email_users || 0),
            applePrivateRelayRecipients: Number(localTotals.apple_private_relay_users || 0),
            iosLaunchSubject: IOS_LAUNCH_EMAIL_SUBJECT,
            iosLaunchAppStoreUrl: IOS_APP_STORE_URL,
            iosLaunchAppStoreClicks: Number(localTotals.ios_launch_app_store_clicks || 0),
            iosLaunchSend: iosLaunchSend || null,
            iosLaunchProvider: iosLaunchProvider || null
        },
        selectedDay: {
            date: selectedDay.date,
            activeUsers: selectedConfirmed.size,
            newUsers: (selectedDayUsers?.results || []).filter(row => row.is_new).length,
            workoutUsers: (selectedDayUsers?.results || []).filter(row => row.workout_logs > 0).length,
            foodUsers: (selectedDayUsers?.results || []).filter(row => row.food_logs > 0).length,
            newUsersByPlatform: signupPlatformCounts((selectedDayUsers?.results || []).filter(row => row.is_new)),
            users: selectedDayUsers?.results || []
        }
    }, 200, request, env);
}

async function importRedditSource(body, request, env) {
    const sourceUrl = typeof body?.url === "string" ? body.url.trim() : "";
    let parsed;
    try { parsed = new URL(sourceUrl); }
    catch { return json({ error: "Enter a valid Reddit link." }, 400, request, env); }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (parsed.protocol !== "https:" || !["reddit.com", "old.reddit.com", "redd.it"].includes(host)) {
        return json({ error: "This beta currently supports Reddit links only." }, 400, request, env);
    }
    const match = host === "redd.it" ? parsed.pathname.match(/^\/([a-z0-9]+)/i) : parsed.pathname.match(/\/comments\/([a-z0-9]+)/i);
    if (!match) return json({ error: "This does not look like a Reddit post link." }, 400, request, env);
    const postId = match[1].toLowerCase();
    let result = await fetchRedditListing(postId);
    if (!result) result = await fetchArchivedRedditListing(postId);
    if (!result) return json({ error: "Reddit did not make this post available. Copy and paste the routine instead." }, 422, request, env);
    return json({ ...result, sourceUrl: `https://www.reddit.com/comments/${postId}/`, candidates: result.candidates.slice(0, 50) }, 200, request, env);
}

async function fetchRedditListing(postId) {
    try {
        const response = await fetch(`https://www.reddit.com/comments/${postId}.json?raw_json=1&limit=50&depth=3`, {
            headers: { "User-Agent": "LevelUpRoutineImporter/1.1 (https://leveluphypertrophy.com)" }
        });
        if (!response.ok || !String(response.headers.get("Content-Type") || "").includes("application/json")) return null;
        const listing = await response.json();
        const post = listing?.[0]?.data?.children?.[0]?.data || {};
        const candidates = [];
        addRedditCandidate(candidates, "post", post.author, post.selftext);
        collectRedditComments(listing?.[1]?.data?.children || [], candidates);
        return { title: post.title || "Reddit routine", candidates };
    } catch {
        return null;
    }
}

async function fetchArchivedRedditListing(postId) {
    try {
        const [postResponse, commentsResponse] = await Promise.all([
            fetch(`https://api.pullpush.io/reddit/search/submission/?ids=${encodeURIComponent(postId)}`),
            fetch(`https://api.pullpush.io/reddit/search/comment/?link_id=${encodeURIComponent(postId)}&size=100`)
        ]);
        if (!postResponse.ok || !commentsResponse.ok) return null;
        const [postPayload, commentsPayload] = await Promise.all([postResponse.json(), commentsResponse.json()]);
        const post = Array.isArray(postPayload?.data) ? postPayload.data[0] || {} : {};
        const candidates = [];
        addRedditCandidate(candidates, "post", post.author, post.selftext);
        for (const comment of Array.isArray(commentsPayload?.data) ? commentsPayload.data : []) {
            addRedditCandidate(candidates, "comment", comment.author, comment.body);
        }
        if (!candidates.length) return null;
        return { title: post.title || "Reddit routine", candidates };
    } catch {
        return null;
    }
}

function addRedditCandidate(output, kind, author, text) {
    if (typeof text !== "string") return;
    const trimmed = text.trim();
    if (trimmed.length < 20 || ["[deleted]", "[removed]"].includes(trimmed)) return;
    output.push({ kind, author: author || null, text: trimmed.slice(0, 20000) });
}

function collectRedditComments(children, output) {
    for (const child of Array.isArray(children) ? children : []) {
        const data = child?.data;
        if (!data) continue;
        addRedditCandidate(output, "comment", data.author, data.body);
        if (output.length >= 50) return;
        collectRedditComments(data.replies?.data?.children || [], output);
        if (output.length >= 50) return;
    }
}

function isAdminUser(user, env) {
    return String(env.ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean).includes(String(user.email || "").toLowerCase());
}

async function listSupportThreads(user, request, env) {
    const admin = isAdminUser(user, env);
    const query = env.DB.prepare(`SELECT t.id, t.issue_type, t.status, t.created_at, t.updated_at,
        u.email AS user_email, u.display_name AS user_name,
        (SELECT body FROM support_messages WHERE thread_id = t.id ORDER BY created_at DESC LIMIT 1) AS latest_message
        FROM support_threads t JOIN users u ON u.id = t.user_id
        ${admin ? '' : 'WHERE t.user_id = ?'} ORDER BY t.updated_at DESC LIMIT 100`);
    const rows = await (admin ? query : query.bind(user.id)).all();
    return json({ threads: rows.results || [] }, 200, request, env);
}

async function supportThreadFor(user, id, env) {
    const thread = await env.DB.prepare('SELECT id, user_id, issue_type, status, created_at, updated_at FROM support_threads WHERE id = ?').bind(id).first();
    if (!thread || (thread.user_id !== user.id && !isAdminUser(user, env))) throw new HttpError(404, 'Conversation not found.');
    return thread;
}

async function readSupportThread(user, id, request, env) {
    const thread = await supportThreadFor(user, id, env);
    const messages = await env.DB.prepare('SELECT id, sender, body, created_at FROM support_messages WHERE thread_id = ? ORDER BY created_at LIMIT 200').bind(id).all();
    return json({ thread, messages: messages.results || [] }, 200, request, env);
}

async function createSupportThread(user, body, request, env) {
    const issueType = String(body.issueType || '').trim().slice(0, 80);
    const description = String(body.description || '').trim();
    const steps = String(body.steps || '').trim();
    if (!issueType || !description || description.length > 2200 || steps.length > 1200) throw new HttpError(400, 'Enter a valid issue type and description.');
    const recent = await env.DB.prepare("SELECT COUNT(*) AS count FROM support_threads WHERE user_id = ? AND created_at > ?").bind(user.id, new Date(Date.now() - 86400000).toISOString()).first();
    if (recent.count >= 10) throw new HttpError(429, 'Please continue an existing conversation today.');
    const id = crypto.randomUUID(), now = new Date().toISOString();
    await env.DB.prepare('INSERT INTO support_threads (id, user_id, issue_type, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').bind(id, user.id, issueType, now, now).run();
    await env.DB.prepare('INSERT INTO support_messages (id, thread_id, sender, body, created_at) VALUES (?, ?, ?, ?, ?)').bind(crypto.randomUUID(), id, 'user', steps ? `${description}\n\nSteps to reproduce: ${steps}` : description, now).run();
    return json({ id }, 201, request, env);
}

async function replySupportThread(user, id, body, request, env) {
    await supportThreadFor(user, id, env);
    const message = String(body.message || '').trim();
    if (!message || message.length > 4000) throw new HttpError(400, 'Enter a message of up to 4000 characters.');
    const sender = isAdminUser(user, env) ? 'support' : 'user';
    const now = new Date().toISOString();
    await env.DB.prepare('INSERT INTO support_messages (id, thread_id, sender, body, created_at) VALUES (?, ?, ?, ?, ?)').bind(crypto.randomUUID(), id, sender, message, now).run();
    await env.DB.prepare('UPDATE support_threads SET updated_at = ?, status = ? WHERE id = ?').bind(now, sender === 'support' ? 'answered' : 'open', id).run();
    return json({ ok: true }, 201, request, env);
}

async function deleteSession(request, env) {
    const token = bearerToken(request);
    if (!token) return;
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

async function getBackupMeta(userId, request, env) {
    const row = await env.DB.prepare("SELECT version, byte_size, client_exported_at, updated_at FROM backups WHERE user_id = ?")
        .bind(userId).first();
    return json({ backup: row || null }, 200, request, env);
}

async function getBackup(userId, request, env) {
    const result = await env.DB.prepare("SELECT version, payload, byte_size, client_exported_at, updated_at FROM backups WHERE user_id = ?")
        .bind(userId).all();
    const row = result.results?.[0];
    if (result.meta) console.log(JSON.stringify({event: "d1_row_usage", query: "account_backup", caller: request.headers.get("X-Level-Up-Caller") === "ai-coach" ? "ai-coach" : "unclassified", rows_read: result.meta.rows_read, rows_returned: result.results?.length || 0}));
    if (!row) return json({ error: "No cloud backup exists yet." }, 404, request, env);
    return json({
        backup: JSON.parse(row.payload),
        version: row.version,
        byteSize: row.byte_size,
        clientExportedAt: row.client_exported_at,
        updatedAt: row.updated_at
    }, 200, request, env);
}

async function putBackup(userId, body, request, env) {
    const backup = body?.backup;
    const expectedVersion = body?.expectedVersion === null ? null : Number(body?.expectedVersion);
    if (backup?.app !== "level-up" || !backup?.data || typeof backup.data !== "object" || Array.isArray(backup.data)) {
        return json({ error: "This is not a valid Level Up backup." }, 400, request, env);
    }
    const payload = JSON.stringify(backup);
    const byteSize = new TextEncoder().encode(payload).byteLength;
    if (byteSize > MAX_BACKUP_BYTES) return json({ error: "This backup is too large for beta cloud storage." }, 413, request, env);

    const current = await env.DB.prepare("SELECT version FROM backups WHERE user_id = ?").bind(userId).first();
    const now = new Date().toISOString();
    if (!current) {
        if (expectedVersion !== null) return conflict(request, env);
        await env.DB.prepare(`
            INSERT INTO backups (user_id, version, payload, byte_size, client_exported_at, created_at, updated_at)
            VALUES (?, 1, ?, ?, ?, ?, ?)
        `).bind(userId, payload, byteSize, backup.exportedAt || null, now, now).run();
        return json({ version: 1, byteSize, updatedAt: now }, 201, request, env);
    }

    if (!Number.isInteger(expectedVersion) || expectedVersion !== Number(current.version)) return conflict(request, env);
    const nextVersion = Number(current.version) + 1;
    const result = await env.DB.prepare(`
        UPDATE backups
        SET version = ?, payload = ?, byte_size = ?, client_exported_at = ?, updated_at = ?
        WHERE user_id = ? AND version = ?
    `).bind(nextVersion, payload, byteSize, backup.exportedAt || null, now, userId, expectedVersion).run();
    if (Number(result.meta?.changes || 0) !== 1) return conflict(request, env);
    return json({ version: nextVersion, byteSize, updatedAt: now }, 200, request, env);
}

function conflict(request, env) {
    return json({ error: "The cloud backup changed on another device. Download it before uploading again." }, 409, request, env);
}

function publicUser(user) {
    return {
        id: user.id,
        email: user.email,
        name: user.display_name || null,
        avatarUrl: user.avatar_url || null,
        betaStatus: user.beta_status || "active",
        lastActiveAt: user.last_active_at || null,
        hasPassword: Boolean(user.has_password)
    };
}

function bearerToken(request) {
    const value = request.headers.get("Authorization") || "";
    return value.startsWith("Bearer ") ? value.slice(7).trim() : "";
}

function createToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function readJson(request, maxBytes) {
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > maxBytes) throw new HttpError(413, "Request is too large.");
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > maxBytes) throw new HttpError(413, "Request is too large.");
    try { return JSON.parse(new TextDecoder().decode(buffer)); }
    catch { throw new HttpError(400, "Request body must be valid JSON."); }
}

async function readOptionalJson(request, maxBytes) {
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > maxBytes) throw new HttpError(413, "Request is too large.");
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > maxBytes) throw new HttpError(413, "Request is too large.");
    if (!buffer.byteLength) return {};
    try { return JSON.parse(new TextDecoder().decode(buffer)); }
    catch { throw new HttpError(400, "Request body must be valid JSON."); }
}

function allowedOrigins(env) {
    return new Set(String(env.ALLOWED_ORIGINS || "").split(",").map(value => value.trim()).filter(Boolean));
}

function corsHeaders(request, env) {
    const origin = request.headers.get("Origin");
    if (!origin || !allowedOrigins(env).has(origin)) return {};
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
    };
}

function preflight(request, env) {
    const origin = request.headers.get("Origin");
    if (!origin || !allowedOrigins(env).has(origin)) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: corsHeaders(request, env) });
}

function json(value, status, request, env) {
    const headers = new Headers({
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });
    Object.entries(corsHeaders(request, env)).forEach(([key, val]) => headers.set(key, val));
    return new Response(JSON.stringify(value), { status, headers });
}

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

async function recordWebsiteTraffic(request,env) {
    const origin=request.headers.get("Origin");
    if (!["https://leveluphypertrophy.com","https://www.leveluphypertrophy.com"].includes(origin)) return json({error:"Origin not allowed."},403,request,env);
    if (/bot|crawler|spider|preview|headless/i.test(request.headers.get("User-Agent")||"")) return json({ok:true},200,request,env);
    const body=await readJson(request,2048);
    const path=String(body?.path||"/").replace(/\/+$/,"")||"/";
    if (!/^\/[a-zA-Z0-9/_-]{0,180}$/.test(path)||!["view","appstore"].includes(body?.event)) return json({error:"Invalid event."},400,request,env);
    if (!/^[a-f0-9-]{36}$/i.test(String(body?.session||""))||!/^[a-f0-9-]{36}$/i.test(String(body?.id||""))) return json({error:"Invalid event ID."},400,request,env);
    const sources=new Set(["google","bing","reddit","social","other","direct"]);
    const source=sources.has(body.source)?body.source:"other";
    // Store an ephemeral browser-tab identifier, never IP, account, raw URL or user agent.
    const ts=new Date().toISOString();
    await env.DB.prepare("INSERT OR IGNORE INTO website_traffic (id,session_id,event,path,source,occurred_at) VALUES (?,?,?,?,?,?)").bind(body.id,body.session,body.event,path,source,ts).run();
    return json({ok:true},200,request,env);
}
async function websiteTrafficSummary(url,request,env) {
    const period=url.searchParams.get("period")||"7d";
    const options={"24h":[24,1],"7d":[168,24],"30d":[720,24],"90d":[2160,24]};
    const [hours,bucket]=options[period]||options["7d"];
    const end=Date.now(), start=end-hours*3600000, since=new Date(start).toISOString();
    const base=" FROM website_traffic WHERE occurred_at>=?";
    const [totals,series,pages,sources]=await Promise.all([
      env.DB.prepare("SELECT SUM(event='view') views,COUNT(DISTINCT CASE WHEN event='view' THEN session_id END) visits,SUM(event='appstore') clicks"+base).bind(since).first(),
      env.DB.prepare("SELECT CAST((unixepoch(occurred_at)-?)/? AS INTEGER) bucket,SUM(event='view') views,COUNT(DISTINCT CASE WHEN event='view' THEN session_id END) visits,SUM(event='appstore') clicks"+base+" GROUP BY bucket ORDER BY bucket").bind(Math.floor(start/1000),bucket*3600,since).all(),
      env.DB.prepare("SELECT path,SUM(event='view') views,SUM(event='appstore') clicks"+base+" GROUP BY path ORDER BY views DESC LIMIT 20").bind(since).all(),
      env.DB.prepare("SELECT source,SUM(event='view') views,COUNT(DISTINCT CASE WHEN event='view' THEN session_id END) visits"+base+" GROUP BY source ORDER BY views DESC").bind(since).all()
    ]);
    const map=new Map(series.results.map(x=>[Number(x.bucket),x]));
    return json({period,start:since,totals,series:Array.from({length:Math.ceil(hours/bucket)},(_,i)=>({at:new Date(start+i*bucket*3600000).toISOString(),views:Number(map.get(i)?.views||0),visits:Number(map.get(i)?.visits||0),clicks:Number(map.get(i)?.clicks||0)})),pages:pages.results,sources:sources.results},200,request,env);
}

