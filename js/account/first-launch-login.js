import { backupAccountId, backupFingerprint, prepareBackupUpload, forgetBackupUpload } from "./backup-upload-journal.js?v=1";
import "../core/native-capabilities.js?v=interactive-live-activity-1";
import "../privacy/analytics-consent.js?v=app-review-privacy-1";
import { clearLocalAppData, createBackupSnapshot, restoreBackupSnapshot, verifyBackupSnapshot } from "../core/backup-manager.js?v=reauth-data-safety-1";
import { initializeNativeSQLiteStore } from "../core/native-sqlite-store.js?v=sqlite-safety-store-1-startup-auth-2";
import { withDeadline, requestSignInJson } from "./signin-request.js?v=1";
import { analyticsRuntimeContext } from "../analytics/runtime-context.js?v=platform-analytics-1";

const API_URL = "https://api.leveluphypertrophy.com";
const GOOGLE_CLIENT_ID = "969450620287-gh455asc7c3lh67j7llq6f55rdpla0j3.apps.googleusercontent.com";
const SESSION_KEY = "level_up_cloud_session";
const ACCOUNT_KEY = "level_up_cloud_account";
const LOCAL_DATA_OWNER_KEY = "level_up_local_data_owner";
const LAST_SYNC_KEY = "level_up_cloud_last_sync";
const AUTO_STATE_KEY = "level_up_cloud_auto_backup_state";
const GUEST_MODE_KEY = "level_up_guest_mode";
const RECOVERY_PARAMETER = "local-recovery";

let nativeLoginStorageState = isNativeIOS() ? "checking" : "ready";

// Render the sign-in surface independently of recovery. Never allow a new
// account or guest mode to be selected until the native data ownership check
// has completed; a slow/missing bridge response must not erase device data.
void Promise.resolve().then(() => {
    if (isNativeIOS()) initializeFirstLaunchLogin();
});
const nativeLoginReady = initializeNativeSQLiteStore()
    .then(result => {
        if (isNativeIOS()) nativeLoginStorageState = result?.error ? "error" : "ready";
    })
    .catch(error => {
        console.warn("Native SQLite startup recovery was unavailable:", error);
        if (isNativeIOS()) nativeLoginStorageState = "error";
    })
    .finally(() => initializeFirstLaunchLogin());

function initializeFirstLaunchLogin() {
    ensureStyles();
    if (hasValidSession() || isGuestMode() || isRecoveryLaunch()) {
        document.documentElement.classList.remove("level-up-login-required");
        document.getElementById("level-up-login-gate")?.remove();
        return;
    }
    document.documentElement.classList.add("level-up-login-required");
    const showGate = () => {
        if (document.getElementById("level-up-login-gate")) {
            updateNativeLoginStorageState();
            return;
        }
        document.body.insertAdjacentHTML("afterbegin", renderGate());
        initializeGoogleButton();
        initializeNativeProviders();
        initializeEmailAuth();
        initializeTransferAuth();
        document.getElementById("level-up-login-guest")?.addEventListener("click", continueWithoutAccount);
        document.getElementById("level-up-login-retry")?.addEventListener("click", () => window.location.reload());
        updateNativeLoginStorageState();
    };
    if (document.body) showGate();
    else document.addEventListener("DOMContentLoaded", showGate, { once: true });
}

function updateNativeLoginStorageState() {
    if (!isNativeIOS()) return;
    const gate = document.getElementById("level-up-login-gate");
    if (!gate) return;
    const ready = nativeLoginStorageState === "ready";
    gate.querySelectorAll("button:not(#level-up-login-retry)").forEach(button => {
        button.disabled = !ready;
    });
    const retry = document.getElementById("level-up-login-retry");
    if (retry) {
        retry.hidden = nativeLoginStorageState !== "error";
        retry.style.display = retry.hidden ? "none" : "";
    }
    if (nativeLoginStorageState === "checking") setMessage("Checking your saved device data…");
    else if (nativeLoginStorageState === "error") setMessage("Your saved data could not be checked. Tap Retry to reopen safely. No data was erased.", "error");
    else setMessage("");
}

function requireNativeLoginStorageReady() {
    if (isNativeIOS() && nativeLoginStorageState !== "ready") {
        throw new Error("Your saved device data is not ready. Please reopen Level Up and try again.");
    }
}

function renderGate() {
    const nativeIOS = isNativeIOS();
    return `<div class="level-up-login-gate" id="level-up-login-gate" role="dialog" aria-modal="true" aria-labelledby="level-up-login-title">
        <main class="level-up-login-panel">
            <img class="level-up-login-logo" src="assets/home-icons/elevate-gradient.png" alt="Level Up">
            <span class="level-up-login-kicker">LEVEL UP</span>
            <h1 id="level-up-login-title">Your training.<br><span>Your progress.</span></h1>
            <p class="level-up-login-intro">Sign in for private cloud backup, or continue locally without an account.</p>
            ${nativeIOS ? `<button class="level-up-login-provider level-up-login-apple" id="level-up-login-apple" type="button"><span>Continue with Apple</span><small></small></button>
            <button class="level-up-login-provider level-up-login-google-native" id="level-up-login-google-native" type="button"><span>Continue with Google</span><small>G</small></button>` : '<div class="level-up-login-google" id="level-up-login-google"></div>'}
            <button class="level-up-login-provider level-up-login-email-open" id="level-up-login-email-open" type="button" aria-expanded="false" aria-controls="level-up-email-auth">
                <span>Continue with email</span><small>EMAIL</small>
            </button>
            <button class="level-up-login-provider level-up-login-guest" id="level-up-login-guest" type="button">
                <span>Continue without an account</span><small>LOCAL</small>
            </button>
            ${nativeIOS ? '<button class="level-up-login-provider level-up-login-transfer-open" id="level-up-login-transfer-open" type="button" aria-expanded="false" aria-controls="level-up-transfer-auth"><span>Already use Level Up on the web?</span><small>TRANSFER</small></button>' : ""}
            <form class="level-up-email-auth" id="level-up-email-auth" hidden novalidate>
                <div class="level-up-email-auth-header">
                    <button class="level-up-email-back" id="level-up-email-back" type="button" aria-label="Back to sign-in options">←</button>
                    <strong id="level-up-email-title">Sign in with email</strong>
                </div>
                <label>
                    <span>Email address</span>
                    <input id="level-up-email-address" name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required>
                </label>
                <label>
                    <span>Password</span>
                    <input id="level-up-email-password" name="password" type="password" autocomplete="current-password" minlength="10" maxlength="128" required>
                </label>
                <label class="level-up-email-confirm" id="level-up-email-confirm-row" hidden>
                    <span>Confirm password</span>
                    <input id="level-up-email-confirm" name="confirmPassword" type="password" autocomplete="new-password" minlength="10" maxlength="128" disabled>
                </label>
                <button class="level-up-email-submit" id="level-up-email-submit" type="submit">Sign in</button>
                <button class="level-up-email-mode" id="level-up-email-mode" type="button">New to Level Up? Create an account</button>
                <p class="level-up-email-help" id="level-up-email-help">Forgot your password? <a href="mailto:support@leveluphypertrophy.com">Contact Support</a>.</p>
            </form>
            ${nativeIOS ? `<form class="level-up-email-auth level-up-transfer-auth" id="level-up-transfer-auth" hidden novalidate>
                <div class="level-up-email-auth-header">
                    <button class="level-up-email-back" id="level-up-transfer-back" type="button" aria-label="Back to sign-in options">←</button>
                    <strong>Move your web account</strong>
                </div>
                <p>On the Level Up website, open <strong>More → Account & Cloud</strong> and generate a transfer code.</p>
                <label><span>One-time transfer code</span><input id="level-up-transfer-code" name="code" type="text" inputmode="text" autocomplete="one-time-code" autocapitalize="characters" maxlength="9" placeholder="ABCD-EFGH" required></label>
                <button class="level-up-email-submit" id="level-up-transfer-submit" type="submit">Connect Existing Account</button>
            </form>` : ""}
            <p class="level-up-login-message" id="level-up-login-message" aria-live="polite"></p>
            <button class="level-up-login-provider" id="level-up-login-retry" type="button" hidden>Retry loading Level Up</button>
            <p class="level-up-login-legal">Level Up is for adults 18+. Basic app-use dates and detailed analytics have separate privacy choices. Read our <a href="https://leveluphypertrophy.com/privacy.html" target="_blank" rel="noopener">Privacy Policy</a> or contact <a href="mailto:support@leveluphypertrophy.com">Support</a>.</p>
        </main>
    </div>`;
}

function isNativeIOS() {
    return window.Capacitor?.getPlatform?.() === "ios";
}

let nativeGoogleRedemptionInProgress = false;

async function handleNativeGoogleAuthReturn(rawUrl) {
    let url;
    try { url = new URL(rawUrl); } catch { return; }
    if (url.protocol !== "leveluphypertrophy:" || url.hostname !== "auth") return;
    if (nativeGoogleRedemptionInProgress) return;
    if (nativeLoginStorageState === "checking") {
        // The app's initial URL is replayed after native restore completes.
        // Keep the one-time credential unused until that check has finished.
        void nativeLoginReady.then(() => handleNativeGoogleAuthReturn(rawUrl));
        return;
    }
    if (nativeLoginStorageState !== "ready") return;
    nativeGoogleRedemptionInProgress = true;
    const code = url.searchParams.get("code") || "";
    try {
        await window.Capacitor?.Plugins?.Browser?.close?.();
        if (!code) {
            setMessage(url.searchParams.get("error") || "Google sign-in could not be completed.", "error");
            return;
        }
        await redeemTransferCode(code, "Google account connected. Restoring your data…");
    } catch (error) {
        setMessage(error?.message || "Google sign-in could not be completed.", "error");
    } finally {
        nativeGoogleRedemptionInProgress = false;
    }
}

function initializeNativeProviders() {
    if (!isNativeIOS()) return;
    document.getElementById("level-up-login-apple")?.addEventListener("click", completeAppleLogin);
    document.getElementById("level-up-login-google-native")?.addEventListener("click", openNativeGoogleLogin);
    const app = window.Capacitor?.Plugins?.App;
    try {
        void Promise.resolve(app?.addListener?.("appUrlOpen", event =>
            handleNativeGoogleAuthReturn(event?.url || ""))).catch(error =>
            console.warn("Native Google sign-in callback listener unavailable:", error));
        // iOS can deliver a redirect before the JavaScript listener is installed,
        // particularly following process restoration after the browser returns.
        void Promise.resolve(app?.getLaunchUrl?.()).then(result => {
            if (result?.url) return handleNativeGoogleAuthReturn(result.url);
        }).catch(error => console.warn("Could not inspect initial sign-in URL:", error));
    } catch (error) {
        console.warn("Native Google sign-in callback listener unavailable:", error);
    }
}

async function openNativeGoogleLogin() {
    const button = document.getElementById("level-up-login-google-native");
    if (button?.disabled) return;
    if (button) button.disabled = true;
    setMessage("Opening secure Google sign-in…");
    try {
        const browser = window.Capacitor?.Plugins?.Browser;
        const app = window.Capacitor?.Plugins?.App;
        if (typeof browser?.open !== "function" || typeof app?.addListener !== "function") {
            throw new Error("Secure Google sign-in is unavailable in this app build. Please update Level Up or use email sign-in.");
        }
        const context = await analyticsRuntimeContext();
        const params = new URLSearchParams({ platform: "ios" });
        if (context.appVersion) params.set("appVersion", context.appVersion);
        if (context.appBuild) params.set("appBuild", context.appBuild);
        await browser.open({
            url: `https://app.leveluphypertrophy.com/ios-auth.html?${params.toString()}`,
            presentationStyle: "popover"
        });
    } catch (error) {
        setMessage(error?.message || "Google sign-in could not be opened. Use email sign-in instead.", "error");
    } finally {
        if (button) button.disabled = false;
    }
}

async function completeAppleLogin() {
    const button = document.getElementById("level-up-login-apple");
    try {
        if (button) button.disabled = true;
        setMessage("Connecting securely with Apple…");
        const credential = await withDeadline(
            () => window.Capacitor?.Plugins?.LevelUpNativeAuth?.signInWithApple?.(),
            135000, "Apple sign-in did not respond. Please try again."
        );
        if (!credential?.identityToken || !credential?.authorizationCode || !credential?.nonce) {
            throw new Error("Apple sign-in did not return complete credentials. Please try again.");
        }
        setMessage("Verifying your Apple account…");
        // Analytics metadata is optional and must never block authentication.
        const context = await withDeadline(analyticsRuntimeContext, 800, "App metadata was unavailable.").catch(() => ({}));
        const { response, payload } = await requestSignInJson(`${API_URL}/v1/session/apple`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...credential, ...context, platform: "ios" })
        }, { timeoutMs: 30000, timeoutMessage: "Apple account verification timed out. Check your connection and try again." });
        if (!response.ok || !payload?.token) throw new Error(payload.error || "Apple sign-in could not be completed.");
        setMessage("Apple verified. Safely restoring your account…");
        await activateSession(payload);
        setMessage("Signed in with Apple. Opening Level Up…", "success");
        window.location.reload();
    } catch (error) { setMessage(error?.message || "Apple sign-in could not be completed.", "error"); }
    finally { if (button) button.disabled = false; }
}

async function redeemTransferCode(code, message = "Connecting your existing account…") {
    setMessage(message);
    const result = await fetch(`${API_URL}/v1/session/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, ...await analyticsRuntimeContext() })
    });
    const payload = await result.json().catch(() => ({}));
    if (!result.ok || !payload?.token) throw new Error(payload.error || "This account could not be connected.");
    await activateSession(payload);
    window.location.reload();
}

function initializeEmailAuth() {
    const openButton = document.getElementById("level-up-login-email-open");
    const backButton = document.getElementById("level-up-email-back");
    const modeButton = document.getElementById("level-up-email-mode");
    const form = document.getElementById("level-up-email-auth");
    if (!openButton || !backButton || !modeButton || !form) return;

    openButton.addEventListener("click", () => {
        form.hidden = false;
        openButton.setAttribute("aria-expanded", "true");
        document.querySelector(".level-up-login-panel")?.classList.add("email-auth-open");
        setEmailMode("signin");
        setMessage("");
        requestAnimationFrame(() => document.getElementById("level-up-email-address")?.focus());
    });
    backButton.addEventListener("click", () => {
        form.hidden = true;
        openButton.setAttribute("aria-expanded", "false");
        document.querySelector(".level-up-login-panel")?.classList.remove("email-auth-open");
        form.reset();
        setMessage("");
    });
    modeButton.addEventListener("click", () => {
        setEmailMode(form.dataset.mode === "signup" ? "signin" : "signup");
        setMessage("");
    });
    form.addEventListener("submit", completeEmailLogin);
}

function initializeTransferAuth() {
    const openButton = document.getElementById("level-up-login-transfer-open");
    const backButton = document.getElementById("level-up-transfer-back");
    const form = document.getElementById("level-up-transfer-auth");
    const input = document.getElementById("level-up-transfer-code");
    if (!openButton || !backButton || !form || !input) return;
    openButton.addEventListener("click", () => {
        document.getElementById("level-up-email-auth")?.setAttribute("hidden", "");
        form.hidden = false;
        document.querySelector(".level-up-login-panel")?.classList.add("email-auth-open");
        setMessage("");
        requestAnimationFrame(() => input.focus());
    });
    backButton.addEventListener("click", () => {
        form.hidden = true;
        form.reset();
        document.querySelector(".level-up-login-panel")?.classList.remove("email-auth-open");
        setMessage("");
    });
    input.addEventListener("input", () => {
        const raw = input.value.toUpperCase().replace(/[^A-Z2-9]/g, "").slice(0, 8);
        input.value = raw.length > 4 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw;
    });
    form.addEventListener("submit", completeTransferLogin);
}

async function completeTransferLogin(event) {
    event.preventDefault();
    const code = document.getElementById("level-up-transfer-code")?.value.trim() || "";
    const submit = document.getElementById("level-up-transfer-submit");
    if (code.replace(/[^A-Z2-9]/gi, "").length !== 8) return setMessage("Enter the complete transfer code.", "error");
    try {
        if (submit) submit.disabled = true;
        setMessage("Connecting your existing account…");
        await redeemTransferCode(code, "Account connected. Restoring your Level Up data…");
    }
    catch (error) { setMessage(error?.message || "This account could not be transferred.", "error"); }
    finally { if (submit) submit.disabled = false; }
}

async function restoreNativeAccountBackup(token) {
    const { response, payload } = await requestSignInJson(`${API_URL}/v1/backup`, {
        headers: { Authorization: `Bearer ${token}` }
    }, { timeoutMs: 45000, timeoutMessage: "Cloud backup restoration timed out. Your account is signed in; restore from More → Account & Cloud." });
    if (response.status === 404) return false;
    if (!response.ok || !payload?.backup) {
        throw new Error(payload.error || "Your account data could not be loaded.");
    }
    verifyBackupSnapshot(payload.backup);
    await restoreBackupSnapshot(payload.backup, { removeNullValues: true });
    localStorage.setItem("level_up_cloud_last_sync", JSON.stringify({
        direction: "download",
        updatedAt: payload.updatedAt,
        version: payload.version,
        completedAt: new Date().toISOString()
    }));
    return true;
}

async function activateSession(payload) {
    requireNativeLoginStorageReady();
    if (!isNativeIOS()) {
        saveSession(payload);
        return false;
    }

    const previousAccount = readJson(ACCOUNT_KEY);
    const previousOwner = localStorage.getItem(LOCAL_DATA_OWNER_KEY);
    const localDataPresent = hasMeaningfulLocalData();
    const sameAccount = !previousOwner && accountsMatch(previousAccount, payload.user);
    const sameOwner = ownerMatches(previousOwner, payload.user);
    if (!payload.user?.id) throw new Error("The server did not return a verified account identity. Your local data is unchanged.");

    // Reauthentication must never erase newer offline-first data. Legacy iOS
    // installs may not have an owner marker yet, so an unowned local history
    // is treated as belonging to the account the member just chose.
    if (localDataPresent && (sameAccount || sameOwner || (!previousAccount && !previousOwner))) {
        saveSession(payload);
        localStorage.setItem(LOCAL_DATA_OWNER_KEY, String(payload.user?.id || payload.user?.email || "signed-in"));
        try {
            await uploadPreservedLocalData(payload.token);
        }
        catch (error) {
            console.warn("Newer on-device data was preserved but could not be backed up during sign-in:", error);
            localStorage.setItem("level_up_cloud_restore_warning", JSON.stringify({
                message: "Your on-device data was preserved, but cloud backup needs attention. Open More → Account & Cloud and tap Back Up Now.",
                createdAt: new Date().toISOString()
            }));
        }
        finally {
            saveSession(payload);
        }
        return false;
    }

    if (localDataPresent && !sameAccount && !sameOwner && (previousAccount || previousOwner)) {
        throw new Error("This iPhone contains Level Up data for another account. It was not erased. Sign in with the original account to recover and back it up.");
    }

    await clearLocalAppData({ preserveDevicePreferences: true });
    saveSession(payload);
    try {
        const restored = await restoreNativeAccountBackup(payload.token);
        localStorage.setItem(LOCAL_DATA_OWNER_KEY, String(payload.user?.id || payload.user?.email || "signed-in"));
        return restored;
    }
    catch (error) {
        console.warn("Cloud backup could not be restored during sign-in:", error);
        localStorage.setItem("level_up_cloud_restore_warning", JSON.stringify({
            message: error?.message || "Cloud backup could not be restored automatically.",
            createdAt: new Date().toISOString()
        }));
        return false;
    }
    finally {
        saveSession(payload);
    }
}

async function uploadPreservedLocalData(token) {
    const accountId = backupAccountId();
    const { response: metaResponse, payload: meta } = await requestSignInJson(`${API_URL}/v1/backup/meta`, {
        headers: { Authorization: `Bearer ${token}` }
    }, { timeoutMs: 20000, timeoutMessage: "Cloud backup status check timed out." });
    if (!metaResponse.ok) throw new Error(meta.error || "Cloud backup status could not be checked.");

    const backup = await createBackupSnapshot();
    verifyBackupSnapshot(backup);
    const fingerprint = await backupFingerprint(backup);
    if (readJson(SESSION_KEY)?.token !== token || backupAccountId() !== accountId) return;
    const expectedVersion = meta.backup ? Number(meta.backup.version) : null;
    // Reauthentication must not silently overwrite a cloud version we have not seen.
    if (meta.backup && Number(readJson(AUTO_STATE_KEY)?.version || 0) !== expectedVersion && Number(readJson(LAST_SYNC_KEY)?.version || 0) !== expectedVersion) return;
    const attempt = prepareBackupUpload({ backup, expectedVersion, accountId, fingerprint });
    const { response, payload: result } = await requestSignInJson(`${API_URL}/v1/backup`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            backup,
            expectedVersion,
            uploadMode: "automatic"
        })
    }, { timeoutMs: 45000, timeoutMessage: "Cloud backup confirmation timed out. Your existing data is still on this device." });
    if (!response.ok) throw new Error(result.error || "Your preserved device data could not be backed up.");
    if (readJson(SESSION_KEY)?.token !== token || backupAccountId() !== accountId) return;
    if (Number(result.version) !== (expectedVersion ?? 0) + 1) throw new Error("Backup confirmation was incomplete; it will be verified automatically.");
    if (Math.max(Number(readJson(AUTO_STATE_KEY)?.version) || 0, Number(readJson(LAST_SYNC_KEY)?.version) || 0) > Number(result.version)) {
        forgetBackupUpload(attempt);
        return;
    }

    const completedAt = new Date().toISOString();
    localStorage.setItem(LAST_SYNC_KEY, JSON.stringify({
        direction: "reauth-preserved-upload",
        updatedAt: result.updatedAt,
        version: result.version,
        completedAt
    }));
    localStorage.setItem(AUTO_STATE_KEY, JSON.stringify({
        version: Number(result.version),
        updatedAt: result.updatedAt,
        completedAt,
        status: "synced"
    }));
    forgetBackupUpload(attempt);
}

function hasMeaningfulLocalData() {
    const nonEmptyArray = key => {
        const value = readJson(key);
        return Array.isArray(value) && value.length > 0;
    };
    const nonEmptyObject = key => {
        const value = readJson(key);
        return value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length > 0;
    };
    return [
        "forge_workout_sessions",
        "forge_weight_entries",
        "forge_workout_plans",
        "level_up_body_measurements",
        "level_up_sleep_entries",
        "level_up_nutrition_phases"
    ].some(nonEmptyArray) || nonEmptyObject("level_up_food_log_v1");
}

function accountsMatch(left, right) {
    if (!left || !right) return false;
    if (left.id && right.id) return String(left.id) === String(right.id);
    return Boolean(left.email && right.email && String(left.email).toLowerCase() === String(right.email).toLowerCase());
}

function ownerMatches(owner, account) {
    if (!owner || !account) return false;
    const savedOwner = String(owner);
    return savedOwner === String(account.id || "") ||
        (savedOwner.includes("@") && savedOwner.toLowerCase() === String(account.email || "").toLowerCase());
}

function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch { return null; }
}

function setEmailMode(mode) {
    const form = document.getElementById("level-up-email-auth");
    const title = document.getElementById("level-up-email-title");
    const submit = document.getElementById("level-up-email-submit");
    const toggle = document.getElementById("level-up-email-mode");
    const confirmationRow = document.getElementById("level-up-email-confirm-row");
    const confirmation = document.getElementById("level-up-email-confirm");
    const password = document.getElementById("level-up-email-password");
    const help = document.getElementById("level-up-email-help");
    if (!form || !title || !submit || !toggle || !confirmationRow || !confirmation || !password || !help) return;

    const creating = mode === "signup";
    form.dataset.mode = creating ? "signup" : "signin";
    title.textContent = creating ? "Create your account" : "Sign in with email";
    submit.textContent = creating ? "Create account" : "Sign in";
    toggle.textContent = creating ? "Already have an account? Sign in" : "New to Level Up? Create an account";
    confirmationRow.hidden = !creating;
    confirmation.required = creating;
    confirmation.disabled = !creating;
    if (!creating) confirmation.value = "";
    password.autocomplete = creating ? "new-password" : "current-password";
    help.hidden = creating;
}

async function completeEmailLogin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = document.getElementById("level-up-email-address")?.value.trim() || "";
    const password = document.getElementById("level-up-email-password")?.value || "";
    const confirmation = document.getElementById("level-up-email-confirm")?.value || "";
    const creating = form.dataset.mode === "signup";
    const submit = document.getElementById("level-up-email-submit");

    if (!email) return setMessage("Enter your email address.", "error");
    if (password.length < 10) return setMessage("Password must be at least 10 characters.", "error");
    if (creating && password !== confirmation) return setMessage("Passwords do not match.", "error");

    try {
        if (submit) submit.disabled = true;
        setMessage(creating ? "Creating your Level Up account…" : "Signing in…");
        const endpoint = creating ? "/v1/account/email" : "/v1/session/email";
        const result = await fetch(`${API_URL}${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, ...await analyticsRuntimeContext() })
        });
        let payload = {};
        try { payload = await result.json(); } catch {}
        if (!result.ok || !payload?.token) throw new Error(payload.error || "Email sign-in could not be completed.");
        await activateSession(payload);
        setMessage("Signed in. Opening Level Up…", "success");
        window.location.reload();
    }
    catch (error) {
        setMessage(error?.message || "Email sign-in could not be completed.", "error");
    }
    finally {
        if (submit) submit.disabled = false;
    }
}

function saveSession(payload) {
    localStorage.removeItem(GUEST_MODE_KEY);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: payload.token, expiresAt: payload.expiresAt }));
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(payload.user));
}

function continueWithoutAccount() {
    if (isNativeIOS() && nativeLoginStorageState !== "ready") return;
    localStorage.setItem(GUEST_MODE_KEY, "1");
    document.documentElement.classList.remove("level-up-login-required");
    document.getElementById("level-up-login-gate")?.remove();
    window.location.reload();
}

function isGuestMode() {
    return localStorage.getItem(GUEST_MODE_KEY) === "1";
}

function initializeGoogleButton(attempt = 0) {
    const target = document.getElementById("level-up-login-google");
    if (!target || hasValidSession()) return;
    if (!window.google?.accounts?.id) {
        if (attempt < 40) {
            setTimeout(() => initializeGoogleButton(attempt + 1), 200);
            return;
        }
        setMessage("Google sign-in did not load. Check your connection and reopen Level Up.", "error");
        return;
    }
    window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: completeGoogleLogin,
        auto_select: false,
        cancel_on_tap_outside: true
    });
    target.innerHTML = "";
    window.google.accounts.id.renderButton(target, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: Math.min(340, Math.max(240, target.clientWidth || 300))
    });
}

async function completeGoogleLogin(response) {
    try {
        setMessage("Connecting your Level Up account…");
        const result = await fetch(`${API_URL}/v1/session/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: response?.credential, ...await analyticsRuntimeContext() })
        });
        let payload = {};
        try { payload = await result.json(); } catch {}
        if (!result.ok || !payload?.token) throw new Error(payload.error || "Google sign-in could not be completed.");
        await activateSession(payload);
        setMessage("Signed in. Opening Level Up…", "success");
        window.location.reload();
    }
    catch (error) {
        setMessage(error?.message || "Google sign-in could not be completed.", "error");
    }
}

function hasValidSession() {
    try {
        const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
        if (!session?.token) return false;
        // Server-side revocation is authoritative. Older app builds stored a
        // short client expiry even after server sessions became persistent.
        return true;
    }
    catch { return false; }
}

function isRecoveryLaunch() {
    return new URLSearchParams(window.location.search).get(RECOVERY_PARAMETER) === "1";
}

function setMessage(message, status = "") {
    const element = document.getElementById("level-up-login-message");
    if (!element) return;
    element.textContent = message;
    element.dataset.status = status;
}

function ensureStyles() {
    if (document.querySelector('link[data-level-up-login]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "css/first-launch-login.css?v=app-review-login-1";
    link.dataset.levelUpLogin = "true";
    document.head.appendChild(link);
}
