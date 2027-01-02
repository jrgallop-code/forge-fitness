import {loadBasicChoice,setBasicChoice,loadDetailedChoice,setDetailedChoice} from "../privacy/basic-engagement.js";
import {setAnalyticsConsent} from "../privacy/analytics-consent.js";
import { backupAccountId, backupFingerprint, prepareBackupUpload, forgetBackupUpload } from "../account/backup-upload-journal.js?v=1";
import {
    createBackupSnapshot,
    restoreBackupSnapshot,
    verifyBackupSnapshot
} from "../core/backup-manager.js?v=backup-complete-7";
import { analyticsRuntimeContext } from "../analytics/runtime-context.js?v=platform-analytics-1";
import { renderCoachProgramInbox, initializeCoachProgramInbox } from "./coach-assigned-programs.js?v=coach-assignments-2";

const API_URL = "https://api.leveluphypertrophy.com";
const GOOGLE_CLIENT_ID = "969450620287-gh455asc7c3lh67j7llq6f55rdpla0j3.apps.googleusercontent.com";
const SESSION_KEY = "level_up_cloud_session";
const ACCOUNT_KEY = "level_up_cloud_account";
const LAST_SYNC_KEY = "level_up_cloud_last_sync";
const AUTO_STATE_KEY = "level_up_cloud_auto_backup_state";
const LOCAL_DATA_OWNER_KEY = "level_up_local_data_owner";

ensureAccountCloudStyles();

export function renderAccountCloud() {
    const nativeIOS = isNativeIOS();
    return `<section class="dashboard-welcome account-cloud-heading"><div><button class="nutrition-planner-back" id="account-cloud-back" type="button">← More</button><span class="eyebrow">BETA ACCOUNT</span><h2>Account & Cloud</h2><p>Keep a private automatic Level Up backup available across your devices.</p></div></section>
    <section class="section-card account-cloud-card">
        <div class="account-cloud-profile" id="account-cloud-profile">
            <div><span class="eyebrow">ACCOUNT</span><h3 id="account-cloud-name">Not signed in</h3><p id="account-cloud-email">${nativeIOS ? "Sign in with your Level Up email account to activate beta cloud storage." : "Sign in with Google to activate beta cloud storage."}</p></div>
            <span class="account-cloud-badge" id="account-cloud-badge">LOCAL ONLY</span>
        </div>
        ${nativeIOS ? "" : '<div id="account-google-button" class="account-google-button"></div>'}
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
    <section class="section-card account-cloud-privacy" id="account-cloud-privacy" hidden>
        <h3>Usage analytics</h3><p>Share account-linked basic usage to help improve Level Up. No advertising tracking. Changing this setting does not affect your workouts, membership, or backup.</p>
        <label><input type="checkbox" id="account-usage-sharing" disabled> Share usage analytics</label>
        <label><input type="checkbox" id="account-extra-sharing" disabled> Additional detailed analytics</label>
        <p role="status" id="account-usage-status"></p>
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
    ${renderCoachProgramInbox()}
    <section class="section-card account-cloud-safety">
        <span class="eyebrow">BETA SAFETY</span><h3>Automatic backup with version protection</h3>
        <p>Level Up backs up signed-in app data after changes. If another device has a newer cloud version, automatic upload pauses instead of overwriting it. You can still back up or restore manually here.</p>\n        <div class="account-cloud-links"><a href="https://leveluphypertrophy.com/privacy.html" target="_blank" rel="noopener">Privacy Policy ↗</a><a href="mailto:support@leveluphypertrophy.com">Contact Support</a></div>
    </section>
    <section class="section-card account-cloud-delete" id="account-cloud-delete-section" hidden>
        <span class="eyebrow">ACCOUNT CONTROL</span><h3>Delete cloud account</h3>
        <p>This permanently removes your Level Up account and its cloud backup. Data currently stored on this device is not deleted.</p>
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
    document.getElementById("account-usage-sharing")?.addEventListener("change",async e=>{
        const allowed=e.currentTarget.checked;if(!allowed)setAnalyticsConsent(false);
        try{await setBasicChoice(allowed);}catch{setText("account-usage-status","Could not save usage preference.");return;}
        void renderUsageSharing();
    });
    document.getElementById("account-extra-sharing")?.addEventListener("change",async e=>{
        const allowed=e.currentTarget.checked;if(!allowed)setAnalyticsConsent(false);
        try{setAnalyticsConsent(await setDetailedChoice(allowed));}catch{setText("account-usage-status","Could not save detailed preference.");return;}
        void renderUsageSharing();
    });
    renderSession();
    window.removeEventListener("levelup:cloud-backup-state-changed", updateVisibleBackupStatus);
    window.addEventListener("levelup:cloud-backup-state-changed", updateVisibleBackupStatus);
    initializeCoachProgramInbox();
    if (getSession()?.token) refreshAccount();
    else initializeGoogleButton();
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
        if (!incoming || (owner && owner !== incoming && owner.toLowerCase() !== String(session.user?.email || "").toLowerCase()) || (!owner && previous?.id && String(previous.id) !== incoming)) {
            throw new Error("This device belongs to another Level Up account. Sign in with the original account. Your data has not been erased.");
        }
        if (!owner) localStorage.setItem(LOCAL_DATA_OWNER_KEY, incoming);
        localStorage.setItem(SESSION_KEY, JSON.stringify({ token: session.token, expiresAt: session.expiresAt }));
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(session.user));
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
    try {
        const [{ user }, meta] = await Promise.all([api("/v1/me"), api("/v1/backup/meta")]);
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(user));
        renderSession();
        renderRemoteMeta(meta.backup);
    }
    catch (error) {
        if (error.status === 401) clearSession();
        setMessage(error.message, "error");
    }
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
    const account = readJson(ACCOUNT_KEY);
    const owner = account?.id || account?.email;
    if (owner && !localStorage.getItem(LOCAL_DATA_OWNER_KEY)) localStorage.setItem(LOCAL_DATA_OWNER_KEY, String(owner));
    try { await api("/v1/session", { method: "DELETE" }); }
    catch (error) { console.warn("Cloud sign-out request failed:", error); }
    clearSession();
    setMessage("Signed out. Data on this device remains available.");
}

async function deleteAccount() {
    if (!window.confirm("Permanently delete your Level Up cloud account and cloud backup?\n\nData stored on this device will remain here.")) return;
    if (!window.confirm("This cannot be undone. Delete the cloud account now?")) return;
    try {
        await api("/v1/account", { method: "DELETE" });
        clearSession();
        setMessage("Cloud account deleted. Local device data was not removed.", "success");
    }
    catch (error) { setMessage(error.message, "error"); }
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

async function renderUsageSharing(){
    const basic=document.getElementById("account-usage-sharing"),detail=document.getElementById("account-extra-sharing");
    if(!basic||!detail)return;
    const token=getSession()?.token;
    document.getElementById("account-cloud-privacy")?.toggleAttribute("hidden",!token);
    basic.disabled=true;detail.disabled=true;
    if(!token)return;
    const allowed=await loadBasicChoice(),extra=await loadDetailedChoice();
    if(!basic.isConnected||getSession()?.token!==token)return;
    basic.checked=allowed===true;basic.disabled=false;detail.checked=extra===true;detail.disabled=allowed!==true;
    setText("account-usage-status",allowed===true?"Usage sharing on.":"Usage sharing off or not yet enabled.");
}
function renderSession() {
    void renderUsageSharing();
    const session = getSession();
    const account = readJson(ACCOUNT_KEY);
    const signedIn = Boolean(session?.token && account?.email);
    document.getElementById("account-cloud-actions")?.toggleAttribute("hidden", !signedIn);
    document.getElementById("account-cloud-delete-section")?.toggleAttribute("hidden", !signedIn);
    document.getElementById("account-cloud-transfer-section")?.toggleAttribute("hidden", !signedIn || isNativeIOS());
    const googleButton = document.getElementById("account-google-button");
    if (googleButton) googleButton.hidden = signedIn;
    setText("account-cloud-name", signedIn ? account.name || "Level Up Beta Member" : "Not signed in");
    setText("account-cloud-email", signedIn
        ? account.email
        : isNativeIOS()
            ? "Sign in with your Level Up email account to activate beta cloud storage."
            : "Sign in with Google to activate beta cloud storage.");
    const autoState = readJson(AUTO_STATE_KEY);
    const badges = { "newer-cloud-backup": "NEWER COPY", "safety-blocked": "BACKUP PAUSED", "auth-required": "SIGN IN NEEDED", "retry-pending": "RETRY PENDING", synced: "AUTO BACKUP" };
    setText("account-cloud-badge", signedIn ? badges[autoState?.status] || "AUTO BACKUP" : "LOCAL ONLY");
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

function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ACCOUNT_KEY);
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
    link.href = "css/account-cloud.css?v=account-transfer-1";
    link.dataset.levelUpAccountCloud = "true";
    document.head.appendChild(link);
}
