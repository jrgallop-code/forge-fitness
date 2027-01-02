import { backupAccountId, backupFingerprint, prepareBackupUpload, forgetBackupUpload } from "../account/backup-upload-journal.js?v=1";
import {loadBasicChoice,loadBasicActionChoice,loadBasicEventChoice,setBasicChoice,loadDetailedChoice,setDetailedChoice} from "../privacy/basic-engagement.js";
import { openMembershipOffer, simulatorAvailable } from "../core/membership-simulator.js";
import { membershipDetails, restoreSubscription, store, refreshVerifiedMembership } from "../core/referral-membership.js";
import {
    clearLocalAppData,
    createBackupSnapshot,
    restoreBackupSnapshot,
    verifyBackupSnapshot
} from "../core/backup-manager.js?v=backup-complete-7";
import { analyticsRuntimeContext } from "../analytics/runtime-context.js?v=platform-analytics-1";
import {
    analyticsAllowed,
    clearAnalyticsConsent,
    setAnalyticsConsent
} from "../privacy/analytics-consent.js?v=app-review-privacy-1";

const API_URL = "https://api.leveluphypertrophy.com";
const GOOGLE_CLIENT_ID = "969450620287-gh455asc7c3lh67j7llq6f55rdpla0j3.apps.googleusercontent.com";
const SESSION_KEY = "level_up_cloud_session";
const ACCOUNT_KEY = "level_up_cloud_account";
const LAST_SYNC_KEY = "level_up_cloud_last_sync";
const AUTO_STATE_KEY = "level_up_cloud_auto_backup_state";
const GUEST_MODE_KEY = "level_up_guest_mode";
const LOCAL_DATA_OWNER_KEY = "level_up_local_data_owner";

ensureAccountCloudStyles();

export function renderAccountCloud() {
    const nativeIOS = isNativeIOS();
    return `<section class="dashboard-welcome account-cloud-heading"><div><button class="nutrition-planner-back" id="account-cloud-back" type="button">← More</button><span class="eyebrow">ACCOUNT &amp; PRIVACY</span><h2>Account & Cloud</h2><p>Keep a private automatic Level Up backup available across your devices.</p></div></section>
    <section class="section-card account-cloud-card">
        <div class="account-cloud-profile" id="account-cloud-profile">
            <div><span class="eyebrow">ACCOUNT</span><h3 id="account-cloud-name">Using without an account</h3><p id="account-cloud-email">Your data is stored locally on this device.</p></div>
            <span class="account-cloud-badge" id="account-cloud-badge">LOCAL ONLY</span>
        </div>
        <div id="account-membership" hidden></div>
        ${nativeIOS ? "" : '<div id="account-google-button" class="account-google-button"></div>'}
        <button class="secondary-btn account-cloud-open-login" id="account-cloud-open-login" type="button">Sign In or Create an Account</button>
        <div class="account-cloud-actions" id="account-cloud-actions" hidden>
            <button class="primary-btn" id="account-cloud-upload" type="button">↑ Back Up Now</button>
            <button class="secondary-btn" id="account-cloud-download" type="button">↓ Download to This Device</button>
            <button class="text-btn" id="account-cloud-signout" type="button">Sign Out</button>
        </div>
        <div class="account-cloud-status" aria-live="polite">
            <strong id="account-cloud-state">No cloud backup connected.</strong>
            <span id="account-cloud-updated">Your current data remains stored on this device.</span>
        </div>
    </section>
    ${nativeIOS ? `<section class="section-card" id="account-onboarding-replay" data-owner-onboarding-replay hidden style="display:none!important">
        <span class="eyebrow">ADMIN ONLY · READ-ONLY PREVIEW</span><h3>Onboarding simulator</h3>
        <p>Walk through the new-user experience from the beginning, including the Pro paywall. No answers, purchases or onboarding events are saved.</p>
        <button class="secondary-btn" id="account-onboarding-replay-start" data-owner-onboarding-start type="button">Open onboarding simulator</button>
        <p id="account-onboarding-replay-status" data-owner-onboarding-status role="status"></p>
    </section>` : ""}
    <section class="section-card account-cloud-privacy">
        <span class="eyebrow">PRIVACY</span><h3>App activity and privacy</h3>
        <p>Choose whether to share first-party usage analytics. Turn it off at any time without losing access to workouts, subscriptions or cloud backup.</p>
        <div class="account-analytics-choice">
            <label><input id="account-analytics-consent" type="checkbox" disabled><span>Detailed analytics<small id="account-analytics-status" aria-live="polite">Workout and program details, food-logging events, appearance and acquisition.</small></span></label>
            <div class="account-basic-activity-choice"><p>Basic first-party activity reports app opens, workout starts and finishes, food-log and paywall events, plus daily weigh-in and onboarding indicators. Only account ID, event time, app version and platform are included, never workout names, entered foods or weight values. No advertising tracking.</p><label><input id="account-basic-engagement" type="checkbox" disabled><span>Share usage analytics<small id="account-basic-status" aria-live="polite">Checking your preferences…</small></span></label><button class="secondary-btn" id="account-basic-review" type="button" hidden>Review and enable event counts</button></div>
        </div>
    </section>
    <section class="section-card account-cloud-transfer" id="account-cloud-transfer-section" hidden>
        <span class="eyebrow">MOVE TO IPHONE APP</span><h3>Already use Level Up on the web?</h3>
        <p>Generate a secure one-time code, then enter it on the iPhone app's sign-in screen. Your existing account and cloud backup stay together.</p>
        <button class="primary-btn" id="account-cloud-transfer-create" type="button">Generate Transfer Code</button>
        <div class="account-cloud-transfer-code" id="account-cloud-transfer-code" hidden>
            <small>ONE-TIME CODE</small>
            <strong id="account-cloud-transfer-value"></strong>
            <span>Expires in 10 minutes and can only be used once.</span>
            <button class="secondary-btn" id="account-cloud-transfer-copy" type="button">Copy Code</button>
        </div>
        <p class="account-cloud-transfer-message" id="account-cloud-transfer-message" aria-live="polite"></p>
    </section>
    <section class="section-card account-cloud-safety">
        <span class="eyebrow">BACKUP SAFETY</span><h3>Automatic backup with version protection</h3>
        <p>Level Up backs up signed-in app data after changes. If another device has a newer cloud version, automatic upload pauses instead of overwriting it. You can still back up or restore manually here.</p>\n        <div class="account-cloud-links"><a href="privacy.html">Privacy Policy</a><a href="mailto:support@leveluphypertrophy.com">Contact Support</a></div>
    </section>
    ${isNativeIOS() ? `
    <section class="section-card">
        <h3>On-device SQLite</h3>
        <button class="secondary-btn" id="account-sqlite-check" type="button">Check on-device history</button>
        <p id="account-sqlite-results" style="white-space: pre-line" aria-live="polite"></p>
    </section>` : ""}
    <section class="section-card account-cloud-delete" id="account-cloud-delete-section" hidden>
        <span class="eyebrow">ACCOUNT CONTROL</span><h3>Delete cloud account</h3>
        <p>This permanently removes your Level Up account, cloud backup, and the account's app data from this device.</p>
        <button class="text-btn danger-text-btn" id="account-cloud-delete" type="button">Delete Cloud Account</button>
    </section>`;
}

function isNativeIOS() {
    return window.Capacitor?.getPlatform?.() === "ios";
}

export function initializeAccountCloud({ onBack } = {}) {
    document.getElementById("account-cloud-back")?.addEventListener("click", () => onBack?.());
    document.getElementById("account-cloud-upload")?.addEventListener("click", uploadBackup);
    document.getElementById("account-cloud-download")?.addEventListener("click", downloadBackup);
    document.getElementById("account-cloud-signout")?.addEventListener("click", signOut);
    document.getElementById("account-cloud-delete")?.addEventListener("click", deleteAccount);
    document.getElementById("account-cloud-transfer-create")?.addEventListener("click", createTransferCode);
    document.getElementById("account-cloud-transfer-copy")?.addEventListener("click", copyTransferCode);
    document.getElementById("account-cloud-open-login")?.addEventListener("click", openAccountLogin);
    document.getElementById("account-analytics-consent")?.addEventListener("change", updateAnalyticsChoice);
    document.getElementById("account-basic-engagement")?.addEventListener("change", updateBasicActivity);
    document.getElementById("account-basic-review")?.addEventListener("click", () => void updateBasicActivity({currentTarget:{checked:true}}));
    document.getElementById("account-sqlite-check")?.addEventListener("click", inspectOnDeviceHistory);
    renderSession();
    initializeOnboardingReplay();
    window.removeEventListener("levelup:cloud-backup-state-changed", updateVisibleBackupStatus);
    window.addEventListener("levelup:cloud-backup-state-changed", updateVisibleBackupStatus);
    if (getSession()?.token) refreshAccount();
    else initializeGoogleButton();
}

// The owner preview is independent of backup metadata, cached role flags,
// and StoreKit. It is visible only for a server-authorized session.
function showOwnerReplay(host, visible) {
    host.hidden = !visible;
    if (visible) host.style.removeProperty("display");
    else host.style.setProperty("display","none","important");
}
const boundOwnerReplay = new WeakMap();
export function initializeOnboardingReplay(root = document) {
    if (!isNativeIOS()) return;
    for (const host of root.querySelectorAll("[data-owner-onboarding-replay]")) {
        if (boundOwnerReplay.has(host)) {
            void boundOwnerReplay.get(host)();
            continue;
        }
        const button = host.matches("button") ? host : host.querySelector("[data-owner-onboarding-start]");
        const status = host.querySelector("[data-owner-onboarding-status]");
        if (!button) continue;
        let verifiedToken = null;
        let verifiedUserId = null;
        let generation = 0;
        const verify = async ({launch=false}={}) => {
            const token = getSession()?.token;
            if (!token || (verifiedToken && verifiedToken!==token)) {
                verifiedToken=null; verifiedUserId=null; showOwnerReplay(host,false);
            }
            if (!token) return;
            const requestId = ++generation;
            if (launch) { button.disabled=true; if(status) status.textContent="Checking owner access…"; }
            try {
                const {user} = await api("/v1/me");
                if (!host.isConnected || requestId!==generation) return;
                if (getSession()?.token!==token) {
                    verifiedToken=null; verifiedUserId=null; showOwnerReplay(host,false); return;
                }
                const allowed = Boolean(user?.id && (!verifiedUserId || user.id===verifiedUserId) &&
                    user.isAdmin===true);
                verifiedToken = allowed ? token : null;
                verifiedUserId = allowed ? user.id : null;
                showOwnerReplay(host,allowed);
                if(status) status.textContent = allowed ? (host.matches("button")?"Read-only preview · no data saved":"") : "";
                if (allowed && launch) document.dispatchEvent(new CustomEvent("levelup:preview-onboarding"));
            } catch(error) {
                if (!host.isConnected || requestId!==generation) return;
                if (getSession()?.token!==token) {
                    verifiedToken=null; verifiedUserId=null; showOwnerReplay(host,false); return;
                }
                if (error?.status===401 || error?.status===403) { verifiedToken=null; verifiedUserId=null; }
                showOwnerReplay(host,verifiedToken===token);
                if (status && launch && verifiedToken===token) status.textContent="Unable to verify owner access. Check your connection and try again.";
            } finally { if(launch) button.disabled=false; }
        };
        boundOwnerReplay.set(host,verify);
        button.addEventListener("click",()=>void verify({launch:true}));
        // A fresh session check, not the account/backup refresh, controls visibility.
        void verify();
    }
}
if(typeof window!=="undefined") {
    window.addEventListener("levelup:cloud-session-started",()=>initializeOnboardingReplay());
    window.addEventListener("online",()=>initializeOnboardingReplay());
    window.addEventListener("levelup:cloud-session-ended",()=>{
        for(const el of document.querySelectorAll("[data-owner-onboarding-replay]")) {
            showOwnerReplay(el,false);
            void boundOwnerReplay.get(el)?.();
        }
    });
}

function initializeGoogleButton(attempt = 0) {
    const target = document.getElementById("account-google-button");
    if (!target || getSession()?.token) return;
    if (!window.google?.accounts?.id) {
        if (attempt < 30) setTimeout(() => initializeGoogleButton(attempt + 1), 200);
        else setMessage("Google sign-in did not load. Check your connection and reopen this page.", "error");
        return;
    }
    window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
        auto_select: false,
        cancel_on_tap_outside: true
    });
    target.innerHTML = "";
    window.google.accounts.id.renderButton(target, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: Math.min(320, Math.max(220, target.clientWidth || 280))
    });
}

async function handleGoogleCredential(response) {
    try {
        setMessage("Verifying your Google account…");
        const session = await api("/v1/session/google", {
            method: "POST",
            auth: false,
            body: { credential: response?.credential, ...await analyticsRuntimeContext() }
        });
        const owner = localStorage.getItem(LOCAL_DATA_OWNER_KEY);
        const previous = readJson(ACCOUNT_KEY);
        const incoming = String(session.user?.id || "");
        if (!incoming || (owner && owner !== incoming && !(owner.includes("@") && owner.toLowerCase() === String(session.user?.email || "").toLowerCase())) || (!owner && previous?.id && String(previous.id) !== incoming)) {
            throw new Error("This device belongs to another Level Up account. Sign in with the original account. Your data has not been erased.");
        }
        if (!owner) localStorage.setItem(LOCAL_DATA_OWNER_KEY, incoming);
        localStorage.setItem(SESSION_KEY, JSON.stringify({ token: session.token, expiresAt: session.expiresAt }));
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(session.user));
        localStorage.removeItem(GUEST_MODE_KEY);
        window.dispatchEvent(new CustomEvent("levelup:cloud-session-started"));
        renderSession();
        await refreshAccount();
        setMessage("Signed in. Automatic backup is preparing your device data.", "success");
    }
    catch (error) {
        setMessage(error.message, "error");
        initializeGoogleButton();
    }
}

async function refreshAccount() {
    const token = getSession()?.token;
    if (!token) return;
    const [accountResult, metaResult] = await Promise.allSettled([api("/v1/me"), api("/v1/backup/meta")]);
    // Requests from an earlier session cannot invalidate or overwrite a new one.
    if (getSession()?.token !== token) return;
    if (accountResult.status === "rejected") {
        const error = accountResult.reason;
        if (error.status === 401) clearSession();
        setMessage(error.message, "error");
        return;
    }
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accountResult.value.user));
    renderSession();
    if (metaResult.status === "fulfilled") renderRemoteMeta(metaResult.value.backup);
    else setMessage(metaResult.reason.message, "error");
}

async function uploadBackup() {
    const button = document.getElementById("account-cloud-upload");
    try {
        setBusy(button, true, "Preparing complete backup…");
        const token = getSession()?.token;
        const accountId = backupAccountId();
        const meta = await api("/v1/backup/meta");
        const remote = meta.backup;
        const prompt = remote
            ? `Replace cloud backup version ${remote.version}, last updated ${formatDate(remote.updated_at)}, with all data currently on this device?`
            : "Upload all Level Up data currently on this device as your first cloud backup?";
        if (!window.confirm(prompt)) return setMessage("Cloud upload cancelled.");
        const backup = await createBackupSnapshot();
        verifyBackupSnapshot(backup);
        const fingerprint = await backupFingerprint(backup);
        if (getSession()?.token !== token || backupAccountId() !== accountId) throw new Error("Your account changed. Please retry the backup.");
        const expectedVersion = remote ? Number(remote.version) : null;
        const attempt = prepareBackupUpload({ backup, expectedVersion, accountId, fingerprint });
        const result = await api("/v1/backup", {
            method: "PUT",
            body: { backup, expectedVersion }
        });
        if (getSession()?.token !== token || backupAccountId() !== accountId) return;
        if (Number(result.version) !== (expectedVersion ?? 0) + 1) throw new Error("Backup confirmation was incomplete. Automatic backup will verify it.");
        const latestVersion = Math.max(Number(readJson(AUTO_STATE_KEY)?.version) || 0, Number(readJson(LAST_SYNC_KEY)?.version) || 0);
        if (latestVersion > Number(result.version)) {
            forgetBackupUpload(attempt);
            setMessage("Backup completed; a newer backup has already been saved.", "success");
            return;
        }
        saveLastSync("upload", result.updatedAt, result.version);
        forgetBackupUpload(attempt);
        renderSession();
        renderRemoteMeta({ version: result.version, byte_size: result.byteSize, updated_at: result.updatedAt });
        setMessage(`Cloud backup version ${result.version} uploaded successfully.`, "success");
    }
    catch (error) { setMessage(error.message, "error"); }
    finally { setBusy(button, false); }
}

async function downloadBackup() {
    const button = document.getElementById("account-cloud-download");
    try {
        setBusy(button, true, "Downloading cloud backup…");
        const result = await api("/v1/backup");
        verifyBackupSnapshot(result.backup);
        if (!window.confirm(`Restore cloud backup version ${result.version} from ${formatDate(result.updatedAt)}?\n\nIncluded local sections on this device will be replaced.`)) {
            return setMessage("Cloud download cancelled.");
        }
        await restoreBackupSnapshot(result.backup, { removeNullValues: true });
        saveLastSync("download", result.updatedAt, result.version);
        window.alert("Cloud backup restored successfully. Level Up will reload now.");
        window.location.reload();
    }
    catch (error) { setMessage(error.message, "error"); }
    finally { setBusy(button, false); }
}

async function signOut() {
    const revokeRequest = api("/v1/session", { method: "DELETE" })
        .catch(error => console.warn("Cloud sign-out request failed:", error));

    if (isNativeIOS()) {
        await window.Capacitor?.Plugins?.LevelUpSpotify?.disconnect?.().catch(() => {});
        const account = readJson(ACCOUNT_KEY);
        const owner = account?.id || account?.email;
        if (owner && !localStorage.getItem(LOCAL_DATA_OWNER_KEY)) localStorage.setItem(LOCAL_DATA_OWNER_KEY, String(owner));
        clearSession({ requireLogin: true });
        void revokeRequest;
        window.location.reload();
        return;
    }

    await revokeRequest;
    clearSession();
    setMessage("Signed out. Data on this device remains available.");
}

async function deleteAccount() {
    if (!window.confirm("Permanently delete your Level Up account, cloud backup, and this account's app data from this device?")) return;
    if (!window.confirm("This cannot be undone. Delete the cloud account now?")) return;
    try {
        await api("/v1/account", { method: "DELETE" });
        await window.Capacitor?.Plugins?.LevelUpSpotify?.disconnect?.().catch(() => {});
        clearAnalyticsConsent();
        clearSession({ requireLogin: true });
        await clearLocalAppData({ preserveDevicePreferences: true });
        window.location.reload();
    }
    catch (error) { setMessage(error.message, "error"); }
}

function openAccountLogin() {
    localStorage.removeItem(GUEST_MODE_KEY);
    window.location.reload();
}

async function updateAnalyticsChoice(event) {
    const allowed=Boolean(event.currentTarget.checked);
    if(!allowed)setAnalyticsConsent(false);
    try{const saved=await setDetailedChoice(allowed);setAnalyticsConsent(saved);}catch{setText("account-analytics-status","Could not save detailed analytics preference.");}
    void renderAnalyticsChoice(Boolean(getSession()?.token));
}
async function updateBasicActivity(event) {
    const allowed=Boolean(event.currentTarget.checked);
    const box=document.getElementById("account-basic-engagement");
    if(box)box.disabled=true;
    if(!allowed)setAnalyticsConsent(false);
    try{await setBasicChoice(allowed);await renderAnalyticsChoice(Boolean(getSession()?.token));}
    catch{await renderAnalyticsChoice(Boolean(getSession()?.token));setText("account-basic-status","Could not save basic activity preference. Try again.");}
}

async function createTransferCode() {
    const button = document.getElementById("account-cloud-transfer-create");
    try {
        setBusy(button, true, "Generating code…");
        const result = await api("/v1/account/transfer-code", { method: "POST" });
        const code = String(result?.code || "");
        if (!code) throw new Error("A transfer code could not be generated.");
        const panel = document.getElementById("account-cloud-transfer-code");
        if (panel) panel.hidden = false;
        setText("account-cloud-transfer-value", code);
        setTransferMessage("Open the Level Up iPhone app and choose ‘Already use Level Up on the web?’", "success");
    }
    catch (error) { setTransferMessage(error.message, "error"); }
    finally { setBusy(button, false); }
}

async function copyTransferCode() {
    const code = document.getElementById("account-cloud-transfer-value")?.textContent?.trim() || "";
    if (!code) return;
    try {
        await navigator.clipboard.writeText(code);
        setTransferMessage("Transfer code copied.", "success");
    }
    catch { setTransferMessage("Press and hold the code to copy it.", "error"); }
}

function renderSession() {
    const session = getSession();
    const account = readJson(ACCOUNT_KEY);
    const signedIn = Boolean(session?.token && account?.email);
    updateMembershipCard();
    document.getElementById("account-cloud-actions")?.toggleAttribute("hidden", !signedIn);
    document.getElementById("account-cloud-delete-section")?.toggleAttribute("hidden", !signedIn);
    document.getElementById("account-cloud-transfer-section")?.toggleAttribute("hidden", !signedIn || isNativeIOS());
    const googleButton = document.getElementById("account-google-button");
    if (googleButton) googleButton.hidden = signedIn;
    document.getElementById("account-cloud-open-login")?.toggleAttribute("hidden", signedIn);
    setText("account-cloud-name", signedIn ? account.name || "Level Up Member" : "Using without an account");
    setText("account-cloud-email", signedIn
        ? account.email
        : "Sign in or create an account to activate private cloud backup.");
    const autoState = readJson(AUTO_STATE_KEY);
    const badges = { "newer-cloud-backup": "NEWER COPY", "safety-blocked": "BACKUP PAUSED", "auth-required": "SIGN IN NEEDED", "retry-pending": "RETRY PENDING", synced: "AUTO BACKUP" };
    setText("account-cloud-badge", signedIn ? badges[autoState?.status] || "AUTO BACKUP" : "LOCAL ONLY");
    renderAnalyticsChoice(signedIn);

}

async function renderAnalyticsChoice(signedIn) {
    const detailed=document.getElementById("account-analytics-consent"),basic=document.getElementById("account-basic-engagement"),review=document.getElementById("account-basic-review");
    if(!detailed||!basic)return;
    const token=getSession()?.token;
    detailed.disabled=!signedIn;detailed.checked=signedIn&&analyticsAllowed();basic.disabled=true;basic.checked=false;if(review)review.hidden=true;
    setText("account-analytics-status",signedIn?(detailed.checked?"On · detailed activity only.":"Off · basic activity choice is unchanged."):"Sign in to change your preferences.");
    if(!signedIn){setText("account-basic-status","Sign in to change your preferences.");return;}
    const allowed=await loadBasicChoice(),flags=await loadBasicActionChoice(),eventCounts=await loadBasicEventChoice();
    if(!basic.isConnected||getSession()?.token!==token)return;
    basic.checked=allowed===true;basic.disabled=false;
    detailed.disabled=allowed!==true;detailed.checked=allowed===true&&await loadDetailedChoice()&&analyticsAllowed();
    if(review)review.hidden=!(allowed===true&&!eventCounts);
    setText("account-basic-status",allowed===true?(eventCounts?"On · first-party opens and event counts.":flags?"On · app-use times and existing daily indicators. Review to enable new event counts.":"On · existing app-use dates only. Review to enable app-use times and event counts."):"Off · no basic usage reporting.");
}

function updateVisibleBackupStatus(event) {
    if (!document.getElementById("account-cloud-badge")) return;
    renderSession();
    const state = event.detail || {};
    if (state.status === "synced") {
        setMessage(`Automatic cloud backup version ${state.version} is available.`, "success");
        setText("account-cloud-updated", `Updated ${formatDate(state.updatedAt)}`);
    } else {
        const messages = {
            "retry-pending": "Automatic backup failed. Retrying when online.",
            "auth-required": "Sign in again to resume automatic backups.",
            "safety-blocked": "Backup paused to protect your existing history.",
            "newer-cloud-backup": "A newer cloud copy exists. Review before replacing it."
        };
        if (messages[state.status]) setMessage(messages[state.status], "error");
    }
}

function renderRemoteMeta(remote) {
    const autoState = readJson(AUTO_STATE_KEY);
    const backupMessages = {
        "retry-pending": "The last automatic backup failed. Level Up will retry while the app is open and online.",
        "auth-required": "Automatic backup needs you to sign in again.",
        "safety-blocked": "Automatic backup paused because this device appears to have less history. Check Backup History before replacing any copy."
    };
    if (Object.hasOwn(backupMessages, autoState?.status)) {
        setMessage(backupMessages[autoState.status], "error");
        setText("account-cloud-updated", remote ? `Last cloud copy saved ${formatDate(remote.updated_at)}` : "No cloud backup is available.");
        return;
    }
    if (!remote) {
        setMessage("Signed in. Your first automatic backup is being prepared.");
        setText("account-cloud-updated", "You can also use Back Up Now at any time.");
        return;
    }
    if (autoState?.status === "newer-cloud-backup") {
        setMessage("A newer cloud backup is available. Automatic upload is paused.");
        setText("account-cloud-updated", "Download the newer copy, or use Back Up Now after confirming this device should replace it.");
        return;
    }
    setText("account-cloud-state", `Automatic cloud backup version ${remote.version} is available.`);
    setText("account-cloud-updated", `Updated ${formatDate(remote.updated_at)} · ${formatBytes(remote.byte_size)}`);
}

async function api(path, { method = "GET", body, auth = true } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth) {
        const token = getSession()?.token;
        if (!token) throw Object.assign(new Error("Sign in required."), { status: 401 });
        headers.Authorization = `Bearer ${token}`;
    }
    let response;
    try {
        response = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    }
    catch { throw new Error("Level Up cloud could not be reached. Check your connection and try again."); }
    let payload = {};
    try { payload = await response.json(); } catch {}
    if (!response.ok) throw Object.assign(new Error(payload.error || "Cloud request failed."), { status: response.status });
    return payload;
}

function getSession() {
    const session = readJson(SESSION_KEY);
    if (!session?.token) return null;
    return session;
}

function clearSession({ requireLogin = false } = {}) {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new CustomEvent("levelup:cloud-session-ended"));
    localStorage.removeItem(ACCOUNT_KEY);
    clearAnalyticsConsent();
    if (requireLogin) localStorage.removeItem(GUEST_MODE_KEY);
    else localStorage.setItem(GUEST_MODE_KEY, "1");
    renderSession();
    initializeGoogleButton();
}

function saveLastSync(direction, updatedAt, version) {
    const completedAt = new Date().toISOString();
    localStorage.setItem(LAST_SYNC_KEY, JSON.stringify({ direction, updatedAt, version, completedAt }));
    localStorage.setItem(AUTO_STATE_KEY, JSON.stringify({
        version: Number(version),
        updatedAt,
        completedAt,
        status: "synced"
    }));
    window.dispatchEvent(new CustomEvent("levelup:cloud-sync-complete", {
        detail: { direction, updatedAt, version, completedAt }
    }));
}

function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch { return null; }
}

function setMessage(message, type = "") {
    setText("account-cloud-state", message);
    const element = document.getElementById("account-cloud-state");
    if (element) element.dataset.status = type;
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function setTransferMessage(message, type = "") {
    const element = document.getElementById("account-cloud-transfer-message");
    if (!element) return;
    element.textContent = message;
    element.dataset.status = type;
}

function setBusy(button, busy, label = "") {
    if (!button) return;
    if (!button.dataset.defaultLabel) button.dataset.defaultLabel = button.textContent;
    button.disabled = busy;
    button.textContent = busy ? label : button.dataset.defaultLabel;
}

function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "an unknown time" : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

function formatBytes(value) {
    const bytes = Number(value);
    if (!Number.isFinite(bytes) || bytes <= 0) return "size unavailable";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ensureAccountCloudStyles() {
    if (document.querySelector('link[data-level-up-account-cloud]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "css/account-cloud.css?v=membership-card-1";
    link.dataset.levelUpAccountCloud = "true";
    document.head.appendChild(link);
}

async function inspectOnDeviceHistory() {
    const results = document.getElementById("account-sqlite-results");
    if (!results) return;
    results.textContent = "Reading on-device history…";
    const labels = {
        forge_workout_sessions: "Workouts",
        forge_weight_entries: "Weigh-ins",
        level_up_food_log_v1: "Food-log days"
    };
    try {
        const store = window.Capacitor?.Plugins?.LevelUpSQLiteStore;
        if (typeof store?.inspectRecovery !== "function") {
            results.textContent = "This iOS build does not have the SQLite diagnostic. Update Level Up in TestFlight.";
            return;
        }
        const { rows } = await store.inspectRecovery();
        results.textContent = rows.map(row => {
            const copy = row.copy === "Active" ? "Active copy" : `Saved copy ${row.copy} (UTC)`;
            const latest = row.latest ? `, latest ${row.latest}` : "";
            return `${copy} · ${labels[row.key]} · ${row.count}${latest}`;
        }).join("\n") || "No workout, weigh-in, or food-log records were found in SQLite.";
    } catch (error) {
        results.textContent = error.message || "On-device history could not be read.";
    }
}

const displayDate=value=>{
    if(!value)return "";
    const date=new Date(value);
    return Number.isFinite(+date)?date.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"";
};
export function cardInfo({mode,testing,since,expires,product,trial}){
    const end=displayDate(expires), start=displayDate(since);
    const plan=product?.endsWith(".monthly")?"Monthly":product?.endsWith(".annual")?"Annual":"";
    const days=Math.max(1,Math.ceil((expires-Date.now())/86400000));
    const [title,detail,icon]={
        founder:["Founding Member","Lifetime Pro access","M12 3l2.5 5.3 5.5.8-4 4 .9 5.7-4.9-2.7-4.9 2.7.9-5.7-4-4 5.5-.8Z M2 12q0 8 8 10M22 12q0 8-8 10"],
        lifetime:["Lifetime Pro","All Pro features included","M3 6l5 5 4-7 4 7 5-5-2 12H5Z"],
        referral:["Referral Pro",end?"Complimentary until "+end:"Complimentary access","M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C1 8 7-4 12 8C17-4 23 8 12 8"],
        free:["Free","Basic access","M4 18l8-8 8 8M4 12l8-8 8 8"],
        pro:trial?["Pro · Free Trial",end?days+" day"+(days===1?"":"s")+" left · Ends "+end:"Trial active","M12 2a10 10 0 1 0 .01 0M12 6v6l4 2"]:
            [plan?"Pro · "+plan:"Pro",end?"Active through "+end:"Active subscription","M14 2L4 14h7l-1 8 10-12h-7Z"]
    }[mode];
    return {mode,title,detail,icon,caption:[testing?"Sandbox test":"",start?"Member since "+start:""].filter(Boolean).join(" · ")};
}
export function membershipBadge(){
    if(!simulatorAvailable()||!getSession()?.token)return "";
    const {mode,title}=cardInfo(membershipDetails());
    return `<span class="lu-tier lu-${mode}" style="display:inline-block;font-size:11px;margin-left:6px;border:1px solid currentColor;border-radius:20px;padding:2px 7px;font-weight:700">${title}</span>`;
}
function updateMembershipCard(){
    const badge=document.getElementById("more-membership");
    if(badge)badge.innerHTML=membershipBadge();
    const host=document.getElementById("account-membership");
    if(!host)return;
    host.hidden=!simulatorAvailable()||!getSession()?.token;
    if(host.hidden){host.replaceChildren();return}
    const {mode,title,detail,icon,caption}=cardInfo(membershipDetails());
    host.innerHTML=`<section class="lu-pass lu-${mode}">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icon}"/></svg>
        <div><strong>${title}</strong><div>${detail}</div><small>${caption}</small></div>
        </section><div class="lu-links">
        ${mode==="free"?'<button type="button" data-plan="upgrade">Upgrade to Pro</button>':mode==="pro"?'<button type="button" data-plan="manage">Manage Subscription</button>':""}
        <button type="button" data-plan="restore">Restore Purchases</button></div><div role="status"></div>`;
    host.onclick=async event=>{
        const action=event.target.dataset.plan;
        if(!action||host.dataset.busy)return;
        if(action==="upgrade")return openMembershipOffer();
        host.dataset.busy="1";
        const note=text=>{const el=host.querySelector('[role="status"]');if(el)el.textContent=text};
        try{
            if(action==="manage"){await store().manage();await refreshVerifiedMembership()}
            else{note("Checking with Apple…");await restoreSubscription();note("Pro access confirmed.")}
        }catch(error){note(action==="manage"?"Open Settings → Apple Account → Subscriptions.":error.message)}
        finally{delete host.dataset.busy}
    };
}
if(typeof document!=="undefined")document.addEventListener("levelup:membership-details",updateMembershipCard);

