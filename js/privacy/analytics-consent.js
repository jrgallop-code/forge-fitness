import { setBasicChoice,loadBasicChoice,basicPreferenceKnown,detailedAnalyticsEnabled } from "./basic-engagement.js";
const CONSENT_KEY = "level_up_analytics_consent";
const SESSION_KEY = "level_up_cloud_session";
const GUEST_MODE_KEY = "level_up_guest_mode";
const OPTIONAL_ANALYTICS_KEYS = [
    "level_up_acquisition_first_touch",
    "level_up_acquisition_reported",
    "level_up_product_event_queue",
    "level_up_acquisition_submitted",
    "level_up_food_usage_reconciled_v1",
    "level_up_workout_usage_reconciled_v1",
    "level_up_product_state_snapshot_v1",
    "level_up_program_analytics_reconcile_v1"
];

export function analyticsAllowed() {
    return localStorage.getItem(CONSENT_KEY) === "granted" && detailedAnalyticsEnabled();
}

export function analyticsConsentChoice() {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : "unset";
}

export function setAnalyticsConsent(allowed) {
    const choice = allowed ? "granted" : "denied";
    localStorage.setItem(CONSENT_KEY, choice);
    if (!allowed) OPTIONAL_ANALYTICS_KEYS.forEach(key => localStorage.removeItem(key));
    window.dispatchEvent(new CustomEvent("levelup:analytics-consent-changed", {
        detail: { allowed }
    }));
    return choice;
}

export function clearAnalyticsConsent() {
    localStorage.removeItem(CONSENT_KEY);
    OPTIONAL_ANALYTICS_KEYS.forEach(key => localStorage.removeItem(key));
}

export async function initializeAnalyticsConsentPrompt() {
    ensureConsentStyles();
    if (!hasSignedInSession() || localStorage.getItem(GUEST_MODE_KEY) === "1") return;
    if (document.getElementById("level-up-analytics-consent")) return;
    const existing=await loadBasicChoice();
    if(!hasSignedInSession()||!basicPreferenceKnown()||existing!==null||document.getElementById("level-up-analytics-consent"))return;
    const show = () => {
        if (!document.body || document.getElementById("level-up-analytics-consent")) return;
        document.body.insertAdjacentHTML("beforeend", consentMarkup());
        document.getElementById("level-up-analytics-allow")?.addEventListener("click", () => finishChoice(true,true));
        document.getElementById("level-up-analytics-decline")?.addEventListener("click", () => finishChoice(false,false));
        document.getElementById("level-up-analytics-basic")?.addEventListener("click", () => finishChoice(true,false));
    };
    if (document.body) show();
    else document.addEventListener("DOMContentLoaded", show, { once: true });
}

function ensureConsentStyles() {
    if (document.querySelector('link[data-level-up-analytics-consent]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "css/analytics-consent.css?v=app-review-privacy-1";
    link.dataset.levelUpAnalyticsConsent = "true";
    document.head.appendChild(link);
}

function hasSignedInSession() {
    try {
        const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
        return Boolean(session?.token);
    } catch {
        return false;
    }
}

async function finishChoice(basicAllowed,detailedAllowed) {
    const panel = document.getElementById("level-up-analytics-consent");
    const buttons = [...(panel?.querySelectorAll("button") || [])];
    buttons.forEach(button => button.disabled = true);
    if (!detailedAllowed) setAnalyticsConsent(false);
    try { await setBasicChoice(basicAllowed); if (detailedAllowed) setAnalyticsConsent(true); }
    catch { buttons.forEach(button => button.disabled = false); const status = panel?.querySelector("[data-consent-status]"); if (status) status.textContent = "Could not save your choice. Please try again."; return; }
    document.getElementById("level-up-analytics-consent")?.remove();
    document.documentElement.classList.remove("level-up-consent-open");
}

function consentMarkup() {
    document.documentElement.classList.add("level-up-consent-open");
    return `<div class="analytics-consent-overlay" id="level-up-analytics-consent" role="dialog" aria-modal="true" aria-labelledby="analytics-consent-title">
        <section class="analytics-consent-card">
            <span class="eyebrow">YOUR PRIVACY</span>
            <h2 id="analytics-consent-title">Your privacy</h2>
            <p>Help us improve Level Up by sharing basic first-party usage analytics. This is not advertising tracking. Your choice does not affect your account, subscription, workouts or cloud backup.</p>
            <p><strong>Basic activity:</strong> account-linked app opens, workout starts and finishes, food-log and paywall events, plus daily weigh-in and onboarding indicators. We record event time, app version and platform, not workout names, exercises, food names or weight values. Verified purchases and trials come from Apple. We use this for first-party usage, retention and conversion reports; no advertising tracking.</p>
            <p><strong>Detailed analytics:</strong> workout completion details, program use, food-logging events, appearance and acquisition source. Entered foods, weight values, measurements and photos are not sent as analytics. Additional detailed analytics is off unless you enable it separately in Account &amp; Cloud. You can turn sharing off at any time.</p>
            <div class="analytics-consent-actions">
                <button class="primary-btn" id="level-up-analytics-basic" type="button">Share usage analytics and continue</button>
                <button class="secondary-btn" id="level-up-analytics-decline" type="button">Continue without sharing</button>
            </div>
            <p data-consent-status role="status"></p>
            <a href="https://leveluphypertrophy.com/privacy.html">Read the Privacy Policy</a>
        </section>
    </div>`;
}

window.addEventListener("levelup:cloud-session-started", initializeAnalyticsConsentPrompt);
initializeAnalyticsConsentPrompt();
window.addEventListener("online",initializeAnalyticsConsentPrompt);
setTimeout(initializeAnalyticsConsentPrompt,5000);
