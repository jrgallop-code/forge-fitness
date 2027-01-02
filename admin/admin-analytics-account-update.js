import {renderFirstPartyAnalytics,initializeFirstPartyAnalytics} from "./first-party-analytics.js?v=confirmed-opens-1";
import { renderPromoCampaign } from "./promo-redemptions.js?v=offer-report-1";
import { requestAnalytics } from "./analytics-request-cache.js?v=1";
import { renderOwnerProductInsights } from "./product-insights.js?v=lean-1";

const API_URL = "https://api.leveluphypertrophy.com";
const SESSION_KEY = "level_up_owner_session";

function sessionToken() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null")?.token || ""; }
    catch { return ""; }
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>\"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'\"':"&quot;", "'":"&#39;"}[character]));
}

function number(value) { return Number(value || 0).toLocaleString(); }
function personName(person) { return person.display_name || String(person.email || "User").split("@")[0] || "User"; }
function statPeople(label, people, metric, tone = "users", emptyMessage = "No matching users in this period.") {
    const rows = people.length ? people.map(person => `<div class="admin-analytics-stat-person"><span><strong>${escapeHtml(personName(person))} ${platformBadge(person.signup_platform)}</strong><small>${escapeHtml(person.email || "")}</small></span><b>${escapeHtml(metric(person))}</b></div>`).join("") : `<p class="admin-analytics-empty">${escapeHtml(emptyMessage)}</p>`;
    return `<section class="admin-analytics-stat-group is-${tone}"><div class="admin-analytics-stat-group-head"><h4>${escapeHtml(label)}</h4><strong>${number(people.length)}</strong></div><div class="admin-analytics-stat-list">${rows}</div></section>`;
}

export function renderAdminAnalytics() {
    return `<section class="admin-analytics-page">
        <div class="admin-analytics-head"><div><span class="eyebrow">LEVEL UP · OWNER VIEW</span><h2>Stats & Analytics</h2><p>See how people are using Level Up and whether training is sticking.</p></div><button type="button" id="admin-analytics-refresh" class="owner-primary">Refresh all</button></div>
        ${renderFirstPartyAnalytics()}
        <div class="admin-analytics-head"><h3>Additional reports</h3><div><select id="admin-analytics-range" aria-label="Additional reports date range"><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option></select><small style="display:block;margin-top:6px">Additional reports may reuse results for up to 5 minutes.</small></div></div>
        <div id="admin-analytics-status" class="admin-analytics-status">Loading your dashboard…</div>
        <div id="admin-analytics-content" hidden></div>
    </section>`;
}

export function initializeAdminAnalytics() {
    ensureUsageStyles();
    latestTodayUsage=null;
    const refreshUsage=initializeFirstPartyAnalytics(sessionToken,syncTodayUsage);
    const range = document.getElementById("admin-analytics-range");
    range?.addEventListener("change", () => loadAnalytics(Number(range.value)));
    document.getElementById("admin-analytics-refresh")?.addEventListener("click", () => { refreshUsage?.(); loadAnalytics(Number(range?.value || 30)); });
    loadAnalytics(Number(range?.value || 30));
}

// The duplicate overview card mirrors the live DAU snapshot when today's
// date is selected, even if the additional reports are cached or load later.
let latestTodayUsage=null;
function syncTodayUsage(day, value) {
    latestTodayUsage={day,value};
    const card=document.querySelector('[data-confirmed-active-today]');
    if(card?.dataset.confirmedActiveToday===day)card.querySelector('strong').textContent=number(value);
}
let analyticsSequence = 0;
async function loadAnalytics(days) {
    const sequence = ++analyticsSequence;
    const status = document.getElementById("admin-analytics-status");
    const content = document.getElementById("admin-analytics-content");
    const token = sessionToken();
    if (!token) { status.textContent = "Sign in with your owner account to view analytics."; return; }
    status.hidden = false;
    status.className = "admin-analytics-status";
    status.textContent = "Updating the dashboard…";
    try {
        const data = await requestAnalytics(`/v1/admin/analytics?days=${days}`, token);
        if (sequence !== analyticsSequence || !content.isConnected || token !== sessionToken()) return;
        content.innerHTML = renderAnalytics(data);
        bindEmailDelivery(content);
        bindOfferReportConfig(content,token);
        bindUserDirectory(content);
        content.hidden = false;
        renderOwnerProductInsights(data.productInsights || null);
        status.hidden = true;
    } catch (error) {
        if (sequence !== analyticsSequence || !content.isConnected || token !== sessionToken()) return;
        content.hidden = true;
        status.hidden = false;
        status.textContent = error.message;
        status.className = "admin-analytics-status is-error";
    }
}

function bindOfferReportConfig(content,token){
    const form=content.querySelector("[data-offer-report-config]");
    form?.addEventListener("submit",async e=>{
        e.preventDefault();
        const button=form.querySelector("button"),status=form.querySelector("[data-offer-config-status]");
        button.disabled=true;
        try{
            const response=await fetch(API_URL+"/v1/admin/apple-offer-reports/config",{method:"PUT",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({vendorNumber:form.elements.vendorNumber.value.trim()})});
            if(!response.ok)throw Error("Could not save vendor number. Check it and try again.");
            status.textContent="Saved. The next automatic sync will fetch available Apple reports.";
            form.elements.vendorNumber.value="";
        }catch(e){status.textContent=e.message;}
        finally{button.disabled=false;}
    });
}
function renderAnalytics(data) {
    const totals = data.totals || {};
    const sourceRows = (data.acquisition || []).slice(0, 6).map(item => `<div class="admin-analytics-source"><span>${escapeHtml(item.source)}</span><strong>${number(item.users)}</strong></div>`).join("");
    const people = data.people || [];
    const weightLoggers = Array.isArray(data.weightLoggers) ? data.weightLoggers : [];
    const todayLabel = formatAnalyticsDate(data.today, data.timeZone);
    const feedbackSummary = data.feedbackSummary || {};
    const feedback = data.feedback || [];
    const namedStats = [
        statPeople("Weight loggers", weightLoggers, person => `${number(person.weigh_ins)} weigh-in days`, "weights", "No reported weigh-in days yet."),
        statPeople("Food loggers", people.filter(person => Number(person.foods_logged) > 0), person => `${number(person.foods_logged)} foods`, "foods"),
        statPeople("Workout users", people.filter(person => Number(person.workouts_logged) > 0), person => `${number(person.workouts_logged)} workouts`, "workouts"),
        renderSatisfactionFeedback(feedbackSummary, feedback)
    ].join("");
    const workoutSourceBreakdown = renderPlatformAnalytics(data.platformAnalytics || {}, data.days)
        + renderDailyActivity(data.userActivity || [], data.days)
        + renderUserDirectory(people, data.days, weightLoggers)
        + renderWorkoutSourceBreakdown(data.workoutSources || []);
    const emailDelivery = renderEmailDelivery(data.emailDelivery || {});
    const operationalService = renderOperationalService(data.operationalService);
    const businessMetrics = renderBusinessMetrics(data.businessMetrics, data.engagementCoverage, data.days);
    return `<div class="admin-analytics-kpis">
        ${kpi("Total users", totals.total_users, "all time")}${kpi("New users today", totals.new_users_today, todayLabel)}${kpi("New iOS today", totals.new_users_ios_today, "account created on iPhone")}${kpi("New PWA today", totals.new_users_pwa_today, "account created on web/PWA")}${activeTodayCard(data.today, latestTodayUsage?.day===data.today?latestTodayUsage.value:totals.confirmed_today)}${data.operationalService?.accounts_service_today!=null?kpi("Cloud service users today",data.operationalService.accounts_service_today,"all accounts · unique sign-ins or backups"):''}${kpi("Engaged users today", totals.engaged_users_today, "logged food or a workout")}${Number(totals.new_users_unknown_today || 0) ? kpi("New unknown today", totals.new_users_unknown_today, "older or unattributed client") : ""}${data.engagementCoverage?kpi("Basic reporting enabled", data.engagementCoverage.basic_enabled, `of ${number(data.engagementCoverage.total)} accounts`):""}${kpi("Food loggers", totals.food_log_users, `in ${data.days} days`)}${kpi("Weight loggers", totals.weight_log_users, "all time · at least 1 weigh-in")}${kpi("Repeat weight loggers", totals.repeat_weight_log_users, "all time · 2+ weigh-ins")}${kpi("Workout users", totals.workout_users, `in ${data.days} days`)}${kpi("Workouts logged", totals.workouts, `in ${data.days} days`)}
    </div><div class="admin-analytics-grid">${renderPromoCampaign(data.promoCampaign)}${businessMetrics}${operationalService}<details class="admin-analytics-card admin-analytics-wide"><summary>Email delivery</summary>${emailDelivery}</details><section class="admin-analytics-card"><div class="admin-analytics-card-head"><div><span class="eyebrow">ENGAGEMENT</span><h3>What people use</h3></div></div><div class="admin-analytics-funnel"><div><span>People logging food</span><strong>${number(totals.food_log_users)}</strong></div><div><span>Food entries logged</span><strong>${number(totals.foods_logged)}</strong></div><div><span>People with weigh-ins</span><strong>${number(totals.weight_log_users)}</strong></div><div><span>Repeat weight loggers</span><strong>${number(totals.repeat_weight_log_users)}</strong></div><div><span>People completing workouts</span><strong>${number(totals.workout_users)}</strong></div><div><span>Onboarding completed</span><strong>${number(totals.onboarding_completions)}</strong></div></div></section>${renderOnboardingFunnel(data.onboardingFunnel,data.onboardingMetrics)}<details class="admin-analytics-card admin-analytics-wide"><summary>Detailed user and platform statistics</summary>${workoutSourceBreakdown}</details><section class="admin-analytics-card"><div class="admin-analytics-card-head"><div><span class="eyebrow">ACQUISITION</span><h3>Where people came from</h3></div></div><div class="admin-analytics-sources">${sourceRows || `<p class="admin-analytics-empty">No acquisition responses yet.</p>`}</div></section><section class="admin-analytics-card admin-analytics-wide"><div class="admin-analytics-card-head"><div><span class="eyebrow">ENGAGED USERS</span><h3>Who logged activity</h3><p>Food and workout lists follow the selected period. Weight loggers include all available authorized historical weigh-in days.</p></div></div><details><summary>View detailed logging statistics</summary><div class="admin-analytics-stat-groups">${namedStats}</div></details></section></div>`;
}


function renderBusinessMetrics(data,coverage,days) {
    if(!data)return "";
    const apple=data.apple||{},rows=apple.rows||[],status=apple.status||{};
    const latest=(report,grain="DAILY")=>rows.find(r=>r.report===report&&r.granularity===grain);
    const session=latest("sessions"),month=latest("sessions","MONTHLY"),installs=latest("installs"),optin=latest("optin");
    const sv=session?.metrics||{},mv=month?.metrics||{},iv=installs?.metrics||{},ov=optin?.metrics||{};
    const display=v=>v==null?"—":number(v);
    const rate=(n,d)=>d>0?Math.round(n/d*100)+"%":"—";
    const metric=(label,value,description)=>`<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong><small>${escapeHtml(description)}</small></div>`;
    const label={ready:"Imported",awaiting_reports:"Apple reports requested; awaiting data",permission_required:"Apple API key needs analytics-report permissions",missing_credentials:"Apple credentials not configured",sync_error:"Apple report import failed; check workflow"}[status.state]||"Waiting for first sync";
    const dates=[...new Set(rows.filter(r=>r.granularity==="DAILY").map(r=>r.day))].slice(0,14);
    const byDay=(date,report)=>rows.find(r=>r.day===date&&r.report===report&&r.granularity==="DAILY")?.metrics||{};
    const history=dates.map(d=>{const s=byDay(d,"sessions"),i=byDay(d,"installs"),o=byDay(d,"optin");return `<div><span>${escapeHtml(d)} · sessions ${display(s.sessions)} · installs ${display(i.installs)} · deletions ${display(i.deletions)}</span><strong>${o.downloadingUsers>0?rate(o.usersOptingIn,o.downloadingUsers):"—"}</strong></div>`;}).join("");
    const s=data.subscriptions||{}, backups=data.backup||[],sum=k=>backups.reduce((n,r)=>n+Number(r[k]||0),0),success=sum("successful"),conflicts=sum("conflicts"),rejected=sum("rejected"),failed=sum("failed"),total=success+conflicts+rejected+failed;
    const basicTotal=Number(coverage?.total||0),enabled=Number(coverage?.basic_enabled||0);
    return `<section class="admin-analytics-card admin-analytics-wide"><div class="admin-analytics-card-head"><div><h3>Apple App Store Analytics</h3><p>${escapeHtml(label)}${status.checked_at?" · checked "+escapeHtml(status.checked_at.slice(0,16).replace("T"," "))+" UTC":""}. Apple data is delayed, privacy-filtered, and independent of Level Up reporting. Missing reports are not zeros.</p></div><a href="https://appstoreconnect.apple.com/analytics" target="_blank" rel="noopener">App Store Connect</a></div>
    <div class="admin-analytics-funnel">${metric("Daily sessions",display(sv.sessions),session?.day||"No report")}${metric("Avg session",sv.sessions>0?Math.round(sv.durationSeconds/sv.sessions)+" s":"—",session?.day||"No report")}${metric("Daily devices",sv.rows===1?display(sv.deviceRowSum):"—",sv.rows>1?"Breakdowns may overlap; exact distinct count in Apple":"Latest Apple report")}${metric("Monthly sessions",display(mv.sessions),month?.day||"No report")}${metric("Monthly devices",mv.rows===1?display(mv.deviceRowSum):"—",mv.rows>1?"Breakdowns may overlap; exact distinct count in Apple":"Latest Apple report")}${metric("Installs",display(iv.installs),installs?.day||"No report")}${metric("Deletions",display(iv.deletions),installs?.day||"No report")}${metric("Apple usage opt-in",ov.downloadingUsers>0?rate(ov.usersOptingIn,ov.downloadingUsers):"—",optin?.day||"No report")}</div>
    ${history?`<details><summary>Daily Apple reporting history</summary><div class="admin-analytics-funnel">${history}</div><p>Right column: Apple opt-in proportion of first-time downloaders.</p></details>`:""}<p>Apple retention and deduplicated active device figures are available in App Store Connect; report breakdowns are not combined as unique devices.</p></section>
    <section class="admin-analytics-card admin-analytics-wide"><div class="admin-analytics-card-head"><div><h3>Reporting coverage, conversion & service reliability</h3><p>Separate sources: Level Up account choices, verified Apple subscription transactions, and anonymous aggregate server backup outcomes.</p></div></div><div class="admin-analytics-funnel">
    ${metric("Basic usage enabled",rate(enabled,basicTotal),display(enabled)+" of "+display(basicTotal)+" accounts")}${metric("Basic activity indicators enabled",display(coverage?.basic_actions_enabled),"Account choices")}${metric("Declined basic usage",display(coverage?.basic_declined),"Not counted as inactive")}${metric("No basic choice on record",display(coverage?.basic_unset),"Not counted as inactive")}
    ${metric("Verified trial starts today",display(s.trials_today),"Production Apple transactions")}${metric("Verified trial starts",display(s.trials),"Last "+days+" days")}${metric("Trial renewal disabled at least once",display(s.trials_renewal_disabled),"Recorded during selected trial cohort")}${metric("Matured trials converted",s.matured_trials>0?rate(s.converted_matured_trials,s.matured_trials):"—",display(s.converted_matured_trials)+" of "+display(s.matured_trials)+" observed expired trials; same subscription, paid transaction recorded")}
    ${metric("Backup success rate",total?rate(success,total):"—","Server-received authenticated upload attempts only")}${metric("Successful uploads",total?display(success):"—","From new server instrumentation")}${metric("Version conflicts",total?display(conflicts):"—","Protects newer backups")}${metric("Rejected requests / server failures",total?display(rejected+failed):"—","Excludes offline, interrupted and pre-auth requests")}</div></section>`;
}

function renderOperationalService(service) {
    if (!service) return "";
    return `<section class="admin-analytics-card admin-analytics-wide"><div class="admin-analytics-card-head"><div><span class="eyebrow">SERVICE OPERATIONS</span><h3>Accounts using cloud services</h3><p>All accounts, independent of optional analytics. Sign-ins and backups are counted once per account. These are service activity counts, not app opens: backups may be automatic, and only existing records are available.</p></div></div><div class="admin-analytics-kpis">
      ${service.accounts_service_today!=null?kpi("Cloud service users today",service.accounts_service_today,"distinct accounts · sign-in or backup"):""}${service.accounts_service_7d!=null?kpi("Cloud service users · 7 days",service.accounts_service_7d,"distinct accounts · sign-in or backup"):""}
      ${kpi("Accounts signed in today",service.accounts_signed_in_today,"unique accounts · recorded sign-ins")}
      ${kpi("Accounts signed in · 7 days",service.accounts_signed_in_7d,"unique accounts · recorded sign-ins")}
      ${kpi("Accounts backed up today",service.accounts_backed_up_today,"latest successful cloud backup")}
      ${kpi("Accounts backed up · 7 days",service.accounts_backed_up_7d,"latest successful cloud backup")}
    </div></section>`;
}

function renderEmailDelivery(config) {
    const configured = Boolean(config?.configured);
    const recipient = config?.testRecipient || "owner account";
    return `<section class="admin-analytics-card admin-email-delivery">
        <div class="admin-analytics-card-head">
            <div><span class="eyebrow">EMAIL</span><h3>Resend delivery</h3><p>Production email is sent through the Cloudflare Worker. The API key never reaches the browser.</p></div>
            <span class="admin-email-state ${configured ? "is-ready" : "is-off"}">${configured ? "Connected" : "Not configured"}</span>
        </div>
        <div class="admin-email-details">
            <div><span>From</span><strong>${escapeHtml(config?.from || "Level Up <support@leveluphypertrophy.com>")}</strong></div>
            <div><span>Test recipient</span><strong>${escapeHtml(recipient)}</strong></div>
            <div><span>App Store clicks</span><strong>${number(config?.iosLaunchAppStoreClicks)}</strong><small>both email buttons combined</small></div>
        </div>
        <div class="admin-email-actions">
            <button type="button" class="owner-primary" data-admin-send-email-test ${configured ? "" : "disabled"}>Send delivery test</button>
            <p data-admin-email-test-status>${configured ? "Ready to send a private delivery test to the signed-in owner account." : "Add RESEND_API_KEY to the production Worker to enable email."}</p>
        </div>
        <div class="admin-email-draft">
            <div class="admin-email-draft-head">
                <div><span>ANNOUNCEMENT DRAFT</span><strong>${escapeHtml(config?.iosLaunchSubject || "Level Up is now on iPhone — move your data safely")}</strong></div>
                <b>${number(config?.registeredRecipients)} registered email${Number(config?.registeredRecipients) === 1 ? "" : "s"}</b>
            </div>
            <p>This draft uses the same transfer steps shown inside Level Up: export a backup, run Back Up Now, generate a 10-minute transfer code, then verify the restored data on iPhone.</p>
            ${Number(config?.applePrivateRelayRecipients || 0) ? `<small>${number(config.applePrivateRelayRecipients)} account${Number(config.applePrivateRelayRecipients) === 1 ? "" : "s"} use Apple Private Relay email addresses.</small>` : ""}
            <div class="admin-email-live-send">
                <div>
                    <span>SEND TO REGISTERED USERS</span>
                    <strong>${number(config?.registeredRecipients)} account email${Number(config?.registeredRecipients) === 1 ? "" : "s"}</strong>
                    <small>Backend state: ${escapeHtml(config?.iosLaunchSend?.status || "not sent")} · Resend production emails found: ${number(config?.iosLaunchProvider?.productionCount || 0)} of ${number(config?.iosLaunchSend?.recipient_count || config?.registeredRecipients || 0)} expected.${config?.iosLaunchSend?.error_message ? ` Last error: ${escapeHtml(config.iosLaunchSend.error_message)}` : ""}</small>
                </div>
                <button type="button" class="owner-primary admin-email-live-button" data-admin-send-ios-launch-live ${configured ? "" : "disabled"}>${config?.iosLaunchProvider?.productionCount >= Number(config?.registeredRecipients || 0) && Number(config?.registeredRecipients || 0) > 0 ? "Account update verified" : config?.iosLaunchSend?.status === "sent" ? "Verify / retry send" : "Send account update to users"}</button>
            </div>
            <div class="admin-email-actions">
                <button type="button" class="owner-primary" data-admin-send-ios-launch-test ${configured ? "" : "disabled"}>Send test to me</button>
                <a href="${escapeHtml(config?.iosLaunchAppStoreUrl || "https://apps.apple.com/ca/app/level-up-workout-nutrition/id6810024008")}" target="_blank" rel="noopener noreferrer">Open App Store listing ↗</a>
                <p data-admin-ios-launch-status>${config?.iosLaunchSend?.status === "sent" ? `Sent once to ${number(config.iosLaunchSend.recipient_count)} registered account${Number(config.iosLaunchSend.recipient_count) === 1 ? "" : "s"} · ${escapeHtml(formatAnalyticsTime(config.iosLaunchSend.sent_at))}.` : "Not sent yet. Owner test clicks are not counted."}</p>
            </div>
        </div>
    </section>`;
}

function bindEmailDelivery(content) {
    const button = content.querySelector("[data-admin-send-email-test]");
    const status = content.querySelector("[data-admin-email-test-status]");
    if (button && status) {
        button.addEventListener("click", async () => {
            if (button.disabled) return;
            button.disabled = true;
            const previous = button.textContent;
            button.textContent = "Sending…";
            status.textContent = "Sending through Resend…";
            status.className = "";
            try {
                const response = await fetch(`${API_URL}/v1/admin/email/test`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${sessionToken()}` }
                });
                const payload = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(payload.error || "The test email could not be sent.");
                status.textContent = `Sent to ${payload.to}. Check the inbox and spam folder if it does not arrive shortly.`;
                status.className = "is-success";
            } catch (error) {
                status.textContent = error.message || "The test email could not be sent.";
                status.className = "is-error";
            } finally {
                button.disabled = false;
                button.textContent = previous;
            }
        });
    }

    const announcementButton = content.querySelector("[data-admin-send-ios-launch-test]");
    const announcementStatus = content.querySelector("[data-admin-ios-launch-status]");
    const liveButton = content.querySelector("[data-admin-send-ios-launch-live]");
    if (announcementButton && announcementStatus) {
        announcementButton.addEventListener("click", async () => {
            if (announcementButton.disabled) return;
            announcementButton.disabled = true;
            const previous = announcementButton.textContent;
            announcementButton.textContent = "Sending…";
            announcementStatus.textContent = "Sending the iOS announcement preview through Resend…";
            announcementStatus.className = "";
            try {
                const response = await fetch(`${API_URL}/v1/admin/email/ios-launch/test`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${sessionToken()}` }
                });
                const payload = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(payload.error || "The announcement test could not be sent.");
                announcementStatus.textContent = `Announcement preview sent to ${payload.to}. No users were emailed.`;
                announcementStatus.className = "is-success";
            } catch (error) {
                announcementStatus.textContent = error.message || "The announcement test could not be sent.";
                announcementStatus.className = "is-error";
            } finally {
                announcementButton.disabled = false;
                announcementButton.textContent = previous;
            }
        });
    }

    if (liveButton && announcementStatus) {
        liveButton.addEventListener("click", async () => {
            if (liveButton.disabled || liveButton.textContent.includes("verified")) return;
            const confirmed = window.confirm("Send or safely retry this iOS availability and data-transfer update? Resend idempotency prevents the same accepted batch from being duplicated during the retry window.");
            if (!confirmed) return;
            liveButton.disabled = true;
            const previous = liveButton.textContent;
            liveButton.textContent = "Sending…";
            announcementStatus.textContent = "Sending the account update through Resend…";
            announcementStatus.className = "";
            try {
                const response = await fetch(`${API_URL}/v1/admin/email/ios-launch/send`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${sessionToken()}` }
                });
                const payload = await response.json().catch(() => ({}));
                if (!response.ok) {
                    const countText = Number.isFinite(Number(payload.acceptedCount)) && Number.isFinite(Number(payload.expectedCount))
                        ? ` Accepted ${number(payload.acceptedCount)} of ${number(payload.expectedCount)} before the error.`
                        : "";
                    throw new Error((payload.detail || payload.error || "The account update could not be sent.") + countText);
                }
                liveButton.textContent = "Account update verified";
                liveButton.disabled = true;
                announcementStatus.textContent = payload.alreadySent
                    ? `Verified: Resend has ${number(payload.providerCount || payload.recipientCount)} production emails for this account update.`
                    : payload.providerHistoryCaughtUp === false
                        ? `Resend accepted ${number(payload.recipientCount)} emails. Its history count is still catching up; refresh this page shortly to confirm the final count.`
                        : `Resend accepted ${number(payload.recipientCount)} registered-account emails.`;
                announcementStatus.className = "is-success";
            } catch (error) {
                liveButton.disabled = false;
                liveButton.textContent = previous;
                announcementStatus.textContent = error.message || "The account update could not be sent.";
                announcementStatus.className = "is-error";
            }
        });
    }
}

function renderPlatformAnalytics(data, days) {
    const rows = new Map((data.platforms || []).map(row => [row.platform, row]));
    const card = (platform, label, note) => {
        const row = rows.get(platform) || {};
        return `<section class="admin-platform-card is-${platform}"><div><span>${escapeHtml(label)}</span><small>${escapeHtml(note)}</small></div><strong>${number(row.active_users)}</strong><small>reported app-open events · unique users in ${number(days)} days</small><dl><div><dt>New accounts</dt><dd>${number(row.new_users)}</dd></div><div><dt>New today</dt><dd>${number(row.new_users_today)}</dd></div><div><dt>Reported opens today</dt><dd>${number(row.users_today)}</dd></div><div><dt>Reported opens · 7 days</dt><dd>${number(row.active_users_7d)}</dd></div><div><dt>Engaged</dt><dd>${number(row.engaged_users)}</dd></div><div><dt>Food loggers</dt><dd>${number(row.food_log_users)}</dd></div><div><dt>Workout users</dt><dd>${number(row.workout_users)}</dd></div><div><dt>Workouts</dt><dd>${number(row.workouts)}</dd></div></dl></section>`;
    };
    const versions = (data.iosVersions || []).map(row => `<div class="admin-platform-version"><span>Version ${escapeHtml(row.app_version)} <small>Build ${escapeHtml(row.app_build)}</small></span><strong>${number(row.users)} user${Number(row.users) === 1 ? "" : "s"}</strong></div>`).join("");
    return `<section class="admin-analytics-card admin-platform-section"><div class="admin-analytics-card-head"><div><span class="eyebrow">PLATFORMS</span><h3>iOS app and PWA</h3><p>Platform-tagged legacy app-open reports only; these are subsets of confirmed activity and do not include records with no device attribution. Signup origin is not current device activity.</p></div></div><div class="admin-platform-grid">${card("ios", "iOS App", `${number(data.iosFirstSeenUsers)} first iOS activities`)}${card("pwa", "PWA", "Web and installed PWA")}${card("unknown", "Legacy / Unknown", "Created before platform attribution or by an older client")}</div><div class="admin-platform-conversions"><div><span>PWA → iOS conversions</span><strong>${number(data.pwaToIosConversions)}</strong><small>joined on PWA, first used iOS in this period</small></div><div><span>Used both platforms</span><strong>${number(data.bothPlatforms)}</strong><small>all-time accounts seen on both PWA and iOS</small></div></div><div class="admin-platform-versions"><h4>iOS versions</h4>${versions || `<p class="admin-analytics-empty">Version usage will appear when the updated iOS app is used.</p>`}</div></section>`;
}

function platformBadge(platform) {
    const value = platform === "ios" ? "ios" : platform === "pwa" ? "pwa" : "unknown";
    const label = value === "ios" ? "iOS" : value === "pwa" ? "PWA" : "Unknown";
    return `<em class="admin-platform-badge is-${value}">${label}</em>`;
}

function renderUserDirectory(people, days, weightLoggers = []) {
    const weightCounts = new Map(weightLoggers.map(person => [String(person.user_id), person.weigh_ins]));
    const rows = people.map(person => `<button type="button" class="admin-user-directory-row" data-user-id="${escapeHtml(person.id)}" data-user-search="${escapeHtml(`${personName(person)} ${person.email || ""} ${person.id || ""}`.toLowerCase())}"><span><strong>${escapeHtml(personName(person))} ${platformBadge(person.signup_platform)}</strong><small>${escapeHtml(person.email || "")}</small><small>${person.latest_activity_at?"Last observed "+escapeHtml(formatHistoryDate(person.latest_activity_at))+" "+escapeHtml(formatHistoryTime(person.latest_activity_at)):"No timed activity"}${person.last_basic_day?" · Basic activity date "+escapeHtml(person.last_basic_day):""}</small></span><span class="admin-user-totals"><b>${number(person.active_days)}<small>active days</small></b><b>${number(person.foods_logged)}<small>foods</small></b><b>${number(person.workouts_logged)}<small>workouts</small></b><b>${number(weightCounts.get(String(person.id)))}<small>weigh-in days (all time)</small></b><em>View dates ›</em></span></button>`).join("");
    return `<details class="admin-analytics-card admin-user-directory"><summary><span><small>USER LOOKUP</small><strong>Find a user</strong></span><em>Search by name ›</em></summary><div class="admin-user-search-body"><p>Search by name, email or account ID. Open a user to view their internal ID and recorded history.</p><label class="admin-user-search"><span>Name, email or account ID</span><input type="search" placeholder="Start typing a user…" data-admin-user-search></label><div class="admin-user-directory-list" hidden>${rows || `<p class="admin-analytics-empty">No users found.</p>`}</div><p class="admin-user-directory-empty" hidden>No users match that search.</p><div class="admin-user-history" hidden></div></div></details>`;
}

function renderDailyActivity(events, days) {
    const grouped = new Map();
    events.forEach(event => {
        const date = historyDateKey(event.occurred_at);
        if (!date) return;
        if (!grouped.has(date)) grouped.set(date, []);
        grouped.get(date).push(event);
    });
    const rows = [...grouped.entries()].map(([date, items]) => `<section class="admin-daily-activity-day"><header><strong>${escapeHtml(formatHistoryDate(`${date}T12:00:00Z`))}</strong><small>${number(items.length)} event${items.length === 1 ? "" : "s"}</small></header><div>${items.map(renderDailyEvent).join("")}</div></section>`).join("");
    return `<section class="admin-analytics-card admin-daily-activity"><div class="admin-analytics-card-head"><div><span class="eyebrow">DAY BY DAY</span><h3>Who logged what and when</h3><p>Food, weigh-ins and completed workouts during the selected ${number(days)}-day period, shown in Halifax time.</p></div></div><div class="admin-daily-activity-list">${rows || `<p class="admin-analytics-empty">No tracked activity in this period.</p>`}</div></section>`;
}

function renderDailyEvent(event) {
    let metadata = {};
    try { metadata = JSON.parse(event.metadata_json || "{}"); } catch {}
    const kind = String(event.activity_type || "").trim().toLowerCase();
    const workoutName = metadata.planName || metadata.workoutName || "Workout completed";
    const label = kind === "weight" || kind === "weight_logged" || kind === "weigh_in" ? "Weight logged" : kind === "food" ? "Food logged" : kind === "workout" ? workoutName : "Activity recorded";
    const tone = label === "Weight logged" ? "is-weight" : kind === "food" ? "is-food" : kind === "workout" ? "is-workout" : "is-other";
    return `<div class="admin-daily-activity-event"><time>${event.date_only ? "Date only" : escapeHtml(formatHistoryTime(event.occurred_at))}</time><span><strong>${escapeHtml(personName(event))}</strong><small>${escapeHtml(event.email || "")}</small></span><b class="${tone}">${escapeHtml(label)}</b></div>`;
}

function historyDateKey(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Halifax", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
    const item = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${item.year}-${item.month}-${item.day}`;
}

function formatHistoryTime(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Halifax", hour: "numeric", minute: "2-digit" }).format(date);
}

function bindUserDirectory(content) {
    const input = content.querySelector("[data-admin-user-search]");
    if (!input) return;
    input.addEventListener("input", () => {
        const query = input.value.trim().toLowerCase();
        const rows = [...content.querySelectorAll(".admin-user-directory-row")];
        const list = content.querySelector(".admin-user-directory-list");
        if (list) list.hidden = !query;
        let shown = 0;
        rows.forEach(row => {
            const match = !query || String(row.dataset.userSearch || "").includes(query);
            row.hidden = !match;
            if (match) shown += 1;
        });
        content.querySelector(".admin-user-directory-empty")?.toggleAttribute("hidden", !query || shown > 0);
    });
    content.querySelectorAll("[data-user-id]").forEach(row => row.addEventListener("click", () => loadUserHistory(content, row.dataset.userId)));
    content.addEventListener("click", event => {
        const copy = event.target.closest("[data-copy-account-id]");
        if (copy) {
            const id = copy.dataset.copyAccountId;
            const status = content.querySelector("[data-copy-id-status]");
            if (!id) { if (status) status.textContent = "ID unavailable."; return; }
            if (!navigator.clipboard?.writeText) { if (status) status.textContent = "Select and copy the ID manually."; return; }
            navigator.clipboard.writeText(id).then(() => { if (status) status.textContent = "Copied."; }, () => { if (status) status.textContent = "Select and copy the ID manually."; });
            return;
        }
        if (!event.target.closest("[data-close-user-history]")) return;
        const target = content.querySelector(".admin-user-history");
        if (target) { target.hidden = true; target.innerHTML = ""; }
    });
}

let historySequence = 0;
async function loadUserHistory(content, userId) {
    const sequence = ++historySequence;
    const target = content.querySelector(".admin-user-history");
    if (!target || !userId) return;
    target.hidden = false;
    target.innerHTML = `<p class="admin-analytics-empty">Loading complete activity history…</p>`;
    try {
        const days = Number(document.getElementById("admin-analytics-range")?.value || 30);
        const payload = await requestAnalytics(`/v1/admin/analytics?days=${days}&user=${encodeURIComponent(userId)}`, sessionToken());
        if (!target.isConnected || target.hidden || sequence !== historySequence) return;
        target.innerHTML = renderUserHistory(payload.selectedUserHistory);
        target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (error) {
        if (!target.isConnected || target.hidden || sequence !== historySequence) return;
        target.innerHTML = `<p class="admin-analytics-empty">${escapeHtml(error.message)}</p>`;
    }
}

function renderUserHistory(history) {
    if (!history?.user) return `<p class="admin-analytics-empty">This user could not be found.</p>`;
    const days = new Map();
    (history.events || []).forEach(event => {
        const date = formatHistoryDate(event.occurred_at);
        if (!date) return;
        if (!days.has(date)) days.set(date, { food: 0, workout: 0, weight: 0, weights: [] });
        const day = days.get(date);
        const kind = String(event.activity_type || "").trim().toLowerCase();
        if (["weight","weight_logged","weigh_in"].includes(kind)) day.weight = 1;
        else if (kind === "workout") day.workout += 1;
        else if (kind === "food") day.food += 1;
    });
    const rows = [...days.entries()].map(([date, activity]) => {
        const items = [];
        if (activity.food) items.push(`<span class="is-food">${number(activity.food)} food entr${activity.food === 1 ? "y" : "ies"}</span>`);
        if (activity.workout) items.push(`<span class="is-workout">${number(activity.workout)} workout${activity.workout === 1 ? "" : "s"}</span>`);
        if (activity.weight) items.push(`<span class="is-weight">Weight logged</span>`);
        return `<div class="admin-user-history-day"><strong>${escapeHtml(date)}</strong><div>${items.join("")}</div></div>`;
    }).join("");
    return `<div class="admin-user-history-head"><div><span class="eyebrow">COMPLETE HISTORY</span><h4>${escapeHtml(personName(history.user))}</h4><small>${escapeHtml(history.user.email || "")}</small><div style="margin-top:8px;overflow-wrap:anywhere"><small>Internal user ID</small><div><code>${escapeHtml(history.user.id || "")}</code> <button type="button" data-copy-account-id="${escapeHtml(history.user.id || "")}">Copy ID</button></div><small role="status" data-copy-id-status></small></div></div><button type="button" data-close-user-history>Close</button></div><div class="admin-user-history-days">${rows || `<p class="admin-analytics-empty">No food, workout, or weigh-in dates have been recorded.</p>`}</div>`;
}

function formatHistoryDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Halifax", year: "numeric", month: "short", day: "numeric", weekday: "short" }).format(date);
}

function renderWorkoutSourceBreakdown(rows) {
    const labels = {
        coach_builder: "Coach Builder",
        manual_builder: "Manual Builder",
        template_library: "Template Library",
        imported_routine: "Imported Routine",
        one_off: "One-Off Workout",
        legacy_unknown: "Older data"
    };
    const order = ["coach_builder", "manual_builder", "template_library", "imported_routine", "one_off", "legacy_unknown"];
    const values = new Map(rows.map(row => [row.workout_source, row]));
    const total = rows.reduce((sum, row) => sum + Number(row.workouts || 0), 0);
    const sourceRows = order.filter(source => values.has(source)).map(source => {
        const row = values.get(source);
        const percent = total ? Math.round(Number(row.workouts || 0) / total * 100) : 0;
        return `<div class="admin-workout-source${source === "legacy_unknown" ? " is-legacy" : ""}"><div><span>${escapeHtml(labels[source])}</span><small>${number(row.users)} user${Number(row.users) === 1 ? "" : "s"}</small></div><strong>${number(row.workouts)} <small>${percent}%</small></strong></div>`;
    }).join("");
    return `<section class="admin-analytics-card"><div class="admin-analytics-card-head"><div><span class="eyebrow">WORKOUT TYPES</span><h3>How workouts were created</h3><p>Completed workouts in this date range.</p></div></div><div class="admin-workout-sources">${sourceRows || `<p class="admin-analytics-empty">Workout types will appear after a workout is completed.</p>`}</div>${values.has("legacy_unknown") ? `<p class="admin-analytics-caption">Older workouts were recorded before workout type tracking was added.</p>` : ""}</section>`;
}

function renderSatisfactionFeedback(summary, responses) {
    const average = Number(summary.average_rating || 0);
    const rows = responses.length ? responses.map(item => `<div class="admin-analytics-feedback-row"><div><strong>${escapeHtml(personName(item))}</strong><span aria-label="${number(item.rating)} out of 5 stars">${"★".repeat(Number(item.rating) || 0)}${"☆".repeat(5 - (Number(item.rating) || 0))}</span></div>${item.comment ? `<p>${escapeHtml(item.comment)}</p>` : `<p class="admin-analytics-empty">No written feedback.</p>`}<small>${escapeHtml(formatAnalyticsTime(item.created_at))}</small></div>`).join("") : `<p class="admin-analytics-empty">No satisfaction ratings in this period.</p>`;
    return `<section class="admin-analytics-stat-group admin-analytics-feedback"><div class="admin-analytics-stat-group-head"><div><h4>App satisfaction</h4><small>${number(summary.responses)} responses</small></div><strong>${average ? `${average.toFixed(1)} / 5` : "—"}</strong></div><div class="admin-analytics-rating-distribution">${[5,4,3,2,1].map(rating => `<span>${rating}★ <b>${number(summary[`rating_${rating}`])}</b></span>`).join("")}</div><div class="admin-analytics-feedback-list">${rows}</div></section>`;
}

function formatAnalyticsDate(value, timeZone) {
    if (!value) return "today";
    return new Intl.DateTimeFormat(undefined, { timeZone: timeZone || "America/Halifax", month: "short", day: "numeric" }).format(new Date(`${value}T12:00:00Z`));
}

function formatAnalyticsTime(value, timeZone) {
    if (!value) return "just now";
    return new Intl.DateTimeFormat(undefined, { timeZone: timeZone || "America/Halifax", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(new Date(value));
}

function activeTodayCard(day,value) {
    return `<div class="admin-analytics-kpi" data-confirmed-active-today="${escapeHtml(day)}"><span>Active users today</span><strong>${value==null?"—":number(value)}</strong><small>confirmed app activity</small></div>`;
}
function kpi(label, value, detail) { return `<div class="admin-analytics-kpi"><span>${label}</span><strong>${number(value)}</strong><small>${detail}</small></div>`; }
function barHeight(value, max) { return Number(value || 0) ? Math.max(5, Math.round(Number(value) / max * 100)) : 0; }

function ensureUsageStyles() {
    if (document.querySelector("link[data-admin-usage-styles]")) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "./admin-analytics-usage.css?v=owner-dashboard-1";
    link.dataset.adminUsageStyles = "";
    document.head.append(link);
}

function renderOnboardingFunnel(rows,metrics){if(!Array.isArray(rows))return "";const counts=new Map(rows.map(r=>[r.event_name+":"+r.event_key,Number(r.users)||0]));const count=(event,key="onboarding-v3")=>counts.get(event+":"+key)||0;const stages=[["welcome","Welcome"],["intent","Choose focus"],["goal","Training goal"],["experience","Experience"],["schedule","Training schedule"],["equipment","Equipment"],["name","Name"],["duration","Session length"],["priorities","Muscle priorities"],["preferences","Training preferences"],["units","Units"],["age","Age"],["sex","Sex"],["height","Height"],["current-weight","Current weight"],["goal-weight","Goal weight"],["nutrition-activity","Activity"],["nutrition-goal","Nutrition goal"],["nutrition-mode","Nutrition mode"],["referral","Referral"],["acquisition","Discovery source"],["reviews","Reviews"],["build","Plan generation"]];const lines=[["Setup started",count("onboarding_started")],["Setup completed",count("onboarding_completed")],["Complimentary plan created",count("onboarding_plan_created")],["First workout opened",count("onboarding_first_action","onboarding-v3-workout")],["Nutrition opened",count("onboarding_first_action","onboarding-v3-nutrition")],...stages.map(([id,label])=>[label+" viewed",count("onboarding_step_viewed","onboarding-v3-"+id)])];return '<section class="admin-analytics-card admin-analytics-wide"><div class="admin-analytics-card-head"><div><h3>Onboarding & activation</h3><p>Unique consenting signed-in users in the selected period. Optional branches are not sequential drop-offs.</p></div></div>'+renderOnboardingMetrics(metrics)+'<div class="admin-analytics-funnel">'+lines.map(([label,n])=>'<div><span>'+label+'</span><strong>'+number(n)+'</strong></div>').join("")+'</div></section>';}

function renderOnboardingMetrics(m){
 if(!m)return '<p>Detailed cohort metrics will appear when the updated analytics service is deployed.</p>';
 const rate=(n,d)=>Number(d)>0?Math.round(Number(n||0)/Number(d)*100)+"% · "+number(n)+"/"+number(d):"— (no eligible users)";
 const items=[["Onboarding completion",rate(m.completedFromStarted,m.started)],["Paywall viewed",number(m.paywallViewed)],["Trial CTA selected",rate(m.trialSelected,m.paywallViewed)],["Paid CTA selected",rate(m.paidSelected,m.paywallViewed)],["Continued with Free",rate(m.freeSelected,m.paywallViewed)],["Pro confirmed",rate(m.proConfirmed,m.paywallViewed)],["First workout completed",rate(m.firstWorkout,m.activationEligible)],["First meal logged",rate(m.firstMeal,m.activationEligible)],["Day 1 retention",rate(m.day1Returned,m.day1Eligible)],["Day 7 retention",rate(m.day7Returned,m.day7Eligible)],["Day 30 retention",rate(m.day30Returned,m.day30Eligible)]];
 return '<h4>Conversion & retention</h4><div class="admin-analytics-funnel">'+items.map(([label,value])=>'<div><span>'+label+'</span><strong>'+escapeHtml(value)+'</strong></div>').join("")+'</div><p>Paywall choices are unique users and can overlap; selection is not an Apple-confirmed trial. Activation measures the completion day and next six calendar days, among users with a full observation window. D1/D7/D30 measure reported return on the corresponding local calendar day, excluding users whose return day is still open. Historical paywall choices are unavailable before tracking was added.</p><h4>Onboarding stages</h4>';
}
