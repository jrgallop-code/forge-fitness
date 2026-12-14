import {canTestPurchases,testingPurchases,setPurchaseTest,hasVerifiedPro} from "../core/referral-membership.js";
import { renderInviteFriends, initializeInviteFriends } from "./invite-friends.js?v=1";
import { simulatorAvailable, membershipMode, openMembershipOffer, openSubscriptionSettings, renderFounderCard, openFounderWelcome } from "../core/membership-simulator.js";
import { renderProgressiveOverloadSettings, initializeProgressiveOverloadSettings } from "./progressive-overload-settings.js?v=progressive-overload-toggle-1";
import { openWhatsNew } from "../dashboard/whats-new.js?v=theme-sync-20261120";
import { supportCardMarkup, initializeSupportControls } from "./contact-support.js?v=help-navigation-2";
import { navigate } from "../core/router.js?v=native-navigation-stability-1";
import { renderExportBackup } from "./export-backup-ui.js?v=full-data-export-1";
import { initializeBackupManager } from "../core/backup-manager.js?v=backup-complete-7";
import { initializeGoogleDriveSync } from "../core/google-drive-sync-v2.js?v=visible-drive-backup-3";
import { initializeDataSpreadsheetExport } from "../core/data-spreadsheet-export.js?v=full-data-export-1";
import { renderBmiCard, initializeBmiCard } from "./bmi-card.js?v=bmi-medical-sources-1";
import { renderAccountCloud, initializeAccountCloud, membershipBadge } from "./account-cloud-ui.js?v=sqlite-history-diagnostic-2";
import { renderUnitSettings, initializeUnitSettings } from "./unit-settings.js?v=more-units-miles-1";
import { renderProfileAppearance, initializeProfileAppearance } from "./profile-appearance.js?v=profile-display-name-1";
import { renderDynamicWarmupSettings, initializeDynamicWarmupSettings } from "./dynamic-warmup-settings.js?v=dynamic-warmup-settings-1";
import { openLessonLibrary } from "./learn-level-up.js?v=food-log-macro-bars-1";
import { openExploreResearch } from "./explore-research.js?v=food-log-macro-bars-1";
import { appearanceMenuIcon, renderAppearanceSettings, initializeAppearanceSettings } from "./appearance-settings.js?v=home-icons-1";
import { renderAppFeatureSettings, initializeAppFeatureSettings } from "./app-feature-settings.js?v=nutrition-feature-choice-1";
import { renderHomeScreenWidgets, initializeHomeScreenWidgets } from "./home-screen-widgets.js?v=home-widget-live-3";
import { isNativeIOS } from "../core/home-screen-widgets.js?v=home-widget-live-3";
import { renderRestTimerGameSettings, initializeRestTimerGameSettings } from "./rest-timer-game-settings.js?v=protein-run-1";

const ICONS = {
    appearance: appearanceMenuIcon(),
    progression: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h2v16h16v2H3V3Zm4 12 5-5 3 3 4-5h-3V6h6v6h-2V9l-5 7-3-3-3.6 3.4L7 15Z"/></svg>',
    profile: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 10c4.4 0 8 2.3 8 5.2V21H4v-2.8C4 15.3 7.6 13 12 13Zm-5.9 6h11.8v-.8c0-1.3-2.4-3.2-5.9-3.2s-5.9 1.9-5.9 3.2v.8Z"/></svg>',
    history: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 1-7.2 4.5H2l3.6-3.6L9.2 8.5H6.8A6 6 0 1 0 12 6v3l2.8 1.7-1 1.7L10 10V4h2Z"/></svg>',
    reports: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16v18H4V3Zm2 2v14h12V5H6Zm2 9h2v3H8v-3Zm3-4h2v7h-2v-7Zm3-3h2v10h-2V7ZM8 7h4v2H8V7Z"/></svg>',
    water: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2s6 6.7 6 12a6 6 0 1 1-12 0c0-5.3 6-12 6-12Zm0 16a4 4 0 0 0 4-4c0-2.4-2.2-5.7-4-7.9-1.8 2.2-4 5.5-4 7.9a4 4 0 0 0 4 4Z"/></svg>',
    sleep: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z"/></svg>',
    measurements: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.5 8.5 3 21 15.5 15.5 21 3 8.5Zm5-2.7L5.8 8 16 18.2l2.2-2.2L8 5.8Zm2.1 2.1 1.4-1.4 1.4 1.4-1.4 1.4-1.4-1.4Zm3 3 1.4-1.4 1.4 1.4-1.4 1.4-1.4-1.4Z"/></svg>',
    bmi: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18a8 8 0 1 1 16 0h-2a6 6 0 1 0-12 0H4Zm8-9 1.8 5.2-1.9.6L10.2 10 12 9Zm-6 9h12v2H6v-2Z"/></svg>',
    backup: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a5 5 0 0 1 4.8 3.6A4.5 4.5 0 0 1 17.5 15H14v-2h3.5a2.5 2.5 0 1 0-.6-4.9l-1.1.3-.2-1.1A3 3 0 0 0 9.8 7L9.5 8.2l-1.2-.1H8a3 3 0 0 0 0 6h2v2H8A5 5 0 0 1 7.9 6a5 5 0 0 1 4.1-3Zm-1 8h2v6.2l2.1-2.1 1.4 1.4-4.5 4.5-4.5-4.5 1.4-1.4 2.1 2.1V11Z"/></svg>',
    account: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM4 21v-2.5C4 15.5 7.6 13 12 13s8 2.5 8 5.5V21H4Zm2-2h12v-.5c0-1.5-2.5-3.5-6-3.5s-6 2-6 3.5v.5Z"/></svg>',
    units: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4V5Zm2 2v10h12V7H6Zm2 2h2v3H8V9Zm3 0h2v5h-2V9Zm3 0h2v3h-2V9Z"/></svg>',
    features: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v2H5V5Zm0 12h14v2H5v-2Zm4-7h10v2H9v-2Zm-4 5h10v-2H5v2Zm2-6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm10 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/></svg>',
    warmup: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a8 8 0 0 1 7.7 5.8l-1.9.5A6 6 0 0 0 7.1 6H10v2H4V2h2v2.6A8 8 0 0 1 12 2Zm8 14v6h-2v-2.6A8 8 0 0 1 4.3 16.2l1.9-.5A6 6 0 0 0 16.9 18H14v-2h6Z"/></svg>',
    learn: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7c1.1 0 2 .9 2 2v14c-.6-.6-1.4-1-2.4-1H4V4Zm2 2v11h4.6c.1 0 .3 0 .4.1V6H6Zm7 0c0-1.1.9-2 2-2h5v15h-4.6c-1 0-1.8.4-2.4 1V6Zm2 0v11.1c.1-.1.3-.1.4-.1H18V6h-3Z"/></svg>',
    research: '<svg class="app-silhouette-icon more-research-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="5"/><path d="m14 14 5 5M10 7v6M7 10h6"/></svg>',
    widgets: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h8v8H3V3Zm2 2v4h4V5H5Zm8-2h8v5h-8V3Zm2 2v1h4V5h-4Zm-2 5h8v11h-8V10Zm2 2v7h4v-7h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5Z"/></svg>'
    ,game: '<svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10a5 5 0 0 1 4.8 6.4l-1.2 4A3.5 3.5 0 0 1 14.8 19l-1.4-1.6h-2.8L9.2 19a3.5 3.5 0 0 1-5.8-1.6l-1.2-4A5 5 0 0 1 7 7Zm0 2a3 3 0 0 0-2.9 3.9l1.2 4a1.5 1.5 0 0 0 2.5.7l2-2.2h4.6l2 2.2a1.5 1.5 0 0 0 2.5-.7l1.2-4A3 3 0 0 0 17 9H7Zm1 2h2v2h2v2h-2v2H8v-2H6v-2h2v-2Zm8 .5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm2 3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"/></svg>'
};

export function renderMore() {
    const widgetCard = isNativeIOS() ? `<button class="more-menu-card" type="button" data-more-page="home-widgets"><span class="more-menu-icon">${ICONS.widgets}</span><span><strong>Home Screen Widgets</strong><small>See daily nutrition and workout stats at a glance.</small></span></button>` : "";
    const gameCard = isNativeIOS() ? `<button class="more-menu-card" type="button" data-more-page="rest-game"><span class="more-menu-icon">${ICONS.game}</span><span><strong>Rest Timer Games</strong><small>Show or hide Protein Run and Gym Chopper.</small></span></button>` : "";
    return `<section class="more-compact-header"><span class="eyebrow">SETTINGS & TOOLS</span><h2>More</h2></section>
    ${purchaseTestCard()}
    ${renderFounderCard()}
    <section class="more-menu-grid" aria-label="More tools">
    <div class="more-menu-group" data-more-group="explore"><h3>Science &amp; learning</h3>
    <button class="more-menu-card" type="button" data-more-page="explore"><span class="more-menu-icon">${ICONS.research}</span><span><strong>Explore Research</strong><small>New muscle-growth and nutrition science, summarized with context and direct study links.</small></span></button>
    </div>
    <div class="more-menu-group" data-more-group="account"><h3>Account &amp; app</h3>
    <button class="more-menu-card" type="button" data-more-page="invite-friends"><span class="more-menu-icon" style="background:linear-gradient(135deg,#ffe2a0,#bd8834)!important;color:#30210c!important;border:0!important;border-radius:50%"><svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:#30210c;stroke-width:1.7;stroke-linejoin:round"><path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C4 9 5 2 9 4l3 5Zm0 0c8 0 7-7 3-5l-3 5Z"/></svg></span><span><strong>Give friends 30 days of Pro</strong><small>Unlock Lifetime Pro · Coming soon</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="referral-code"><span class="more-menu-icon"><svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.8"><path d="M3 3h8l10 10-8 8L3 11Z"/><circle cx="7.5" cy="7.5" r="1"/></svg></span><span><strong>Referral code</strong><small>Coming soon</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="account-cloud"><span class="more-menu-icon">${ICONS.account}</span><span><strong>Account & Cloud</strong><span id="more-membership">${membershipBadge()}</span><small>Sign in for private cloud backup and device transfer.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="appearance"><span class="more-menu-icon">${ICONS.appearance}</span><span><strong>Appearance</strong><small>Choose from light, dark and system-aware Level Up themes.</small></span></button>
    ${simulatorAvailable() ? `<button class="more-menu-card" type="button" data-more-page="membership"><span class="more-menu-icon">${ICONS.account}</span><span><strong>Level Up Pro</strong><small>${membershipMode()==="free"?"Compare plans or restore purchases":"Manage membership"}</small></span></button>` : ""}
    ${widgetCard}
    ${gameCard}
    <button class="more-menu-card" type="button" data-more-page="units"><span class="more-menu-icon">${ICONS.units}</span><span><strong>Units</strong><small>Choose body weight, workout weight, distance and measurement units separately.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="progressive-overload"><span class="more-menu-icon">${ICONS.progression}</span><span><strong>Progressive Overload</strong><small>Turn suggested weight and rep targets on or off.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="dynamic-warmups"><span class="more-menu-icon">${ICONS.warmup}</span><span><strong>Dynamic Warm-Ups</strong><small>Turn optional video-guided movement preparation on or off.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="profile-setup"><span class="more-menu-icon">${ICONS.profile}</span><span><strong>Body Profile</strong><small>Update your name, personal details, training experience and anatomy appearance.</small></span></button>
    </div>
    <div class="more-menu-group" data-more-group="health"><h3>Health &amp; records</h3>
    <button class="more-menu-card" type="button" data-more-page="app-features"><span class="more-menu-icon">${ICONS.features}</span><span><strong>Nutrition Tracking</strong><small>Turn nutrition tracking on or off without deleting your data.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="history"><span class="more-menu-icon">${ICONS.history}</span><span><strong>Workout History</strong><small>Review completed workouts, summaries and training details.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="monthly-reports"><span class="more-menu-icon">${ICONS.reports}</span><span><strong>Monthly Reports</strong><small>Open your current report and previous monthly performance reports.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="bmi"><span class="more-menu-icon">${ICONS.bmi}</span><span><strong>BMI</strong><small>View BMI calculated from your Body Profile height and weight.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="sleep"><span class="more-menu-icon">${ICONS.sleep}</span><span><strong>Sleep</strong><small>Track sleep duration, quality and recovery notes.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="measurements"><span class="more-menu-icon">${ICONS.measurements}</span><span><strong>Measurements</strong><small>Track body measurements and directional changes over time.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="water"><span class="more-menu-icon">${ICONS.water}</span><span><strong>Water Log</strong><small>Record daily water and review recent entries.</small></span></button>
    </div>
    <div class="more-menu-group" data-more-group="app-data"><h3>Support &amp; data</h3>
    ${window.Capacitor?.getPlatform?.() === "ios" ? `<button class="more-menu-card" type="button" data-more-page="whats-new-release"><span class="more-menu-icon"><svg class="app-silhouette-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2Z"/></svg></span><span><strong>What’s New</strong><small>See the latest iOS updates · Version 1.0.7</small></span></button>` : ""}
    <button class="more-menu-card" type="button" data-more-page="learn"><span class="more-menu-icon">${ICONS.learn}</span><span><strong>Tutorials</strong><small>Restart in-app tutorials and open walkthroughs for workouts, nutrition and progress.</small></span></button>
    <button class="more-menu-card" type="button" data-more-page="exports-backup"><span class="more-menu-icon">${ICONS.backup}</span><span><strong>Exports & Backup</strong><small>Export, restore and transfer your Level Up data with Google Drive.</small></span></button>
    </div>
    <div class="more-menu-group" data-more-group="help-support"><h3>Help &amp; Support</h3>${supportCardMarkup()}</div>
    </section>`;
}

// The dedicated internal build shows the entry immediately, even while offline.
// This flag controls discoverability only. Native sandbox and admin checks still apply.
const showTestEntry = false;
function purchaseTestCard(){
    const active=testingPurchases();
    const visible=showTestEntry||active;
    if(!visible&&!simulatorAvailable())return "";
    return `<section data-test-entry style="margin:12px 0;${visible?"":"display:none"}">
      <button class="more-menu-card" style="width:100%;border:1px solid var(--accent)" type="button" data-purchase-test>
        <span class="more-menu-icon">${ICONS.account}</span>
        <span><strong>${active?"End Subscription Test":"Test Apple Purchases"}</strong>
        <small aria-live="polite">${active?"TestFlight · "+(hasVerifiedPro()?"Sandbox Pro":"Free")+" · Restore normal access":"TestFlight · Use Apple’s sandbox on this iPhone. No charge."}</small></span>
      </button></section>`;
}
function installPurchaseTest(){
    const entry=document.querySelector("[data-test-entry]");
    if(!entry)return;
    const button=entry.querySelector("[data-purchase-test]");
    const note=button.querySelector("small");
    if(entry.style.display==="none")void canTestPurchases().then(ok=>{if(ok)entry.style.display=""});
    button.onclick=async()=>{
        const active=testingPurchases();
        button.disabled=true;
        note.textContent=active?"Ending test…":"Checking TestFlight and owner access…";
        try{
            await setPurchaseTest(!active);
            navigate("more");
            if(!active&&!hasVerifiedPro())openMembershipOffer();
        }catch(error){
            note.textContent=error.status===401?"Level Up session expired. Sign in with your original account.":error.message||"Unable to verify your account. Tap to retry.";
            button.disabled=false;
        }
    };
}

export function initializeMore() {
    installPurchaseTest();
    initializeSupportControls();
    document.querySelectorAll("[data-more-page]").forEach(button => button.addEventListener("click", () => {
        const page = button.dataset.morePage;
        if (page === "founder-membership") { openFounderWelcome(); return; }
        if (page === "membership") { openSubscriptionSettings(); return; }
        if (page === "whats-new-release") { openWhatsNew({ force: true }); return; }
        if (page === "explore") {
            openExploreResearch();
            return;
        }
        if (page === "learn") {
            openLessonLibrary();
            return;
        }
        if (page === "invite-friends" || page === "referral-code") {
            const content = document.getElementById("content");
            if (!content) return;
            content.innerHTML = renderInviteFriends();
            initializeInviteFriends({onBack:()=>{content.innerHTML=renderMore();initializeMore();window.scrollTo(0,0);}});
            window.scrollTo(0,0);
            if(page === "referral-code") content.querySelector("[data-invite-terms]")?.scrollIntoView({block:"nearest"});
            return;
        }
        if (page === "appearance") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => { content.innerHTML = renderMore(); initializeMore(); window.scrollTo({ top: 0, behavior: "smooth" }); };
            content.innerHTML = renderAppearanceSettings();
            initializeAppearanceSettings({ onBack: showMore });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "home-widgets") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => { content.innerHTML = renderMore(); initializeMore(); window.scrollTo({ top: 0, behavior: "smooth" }); };
            content.innerHTML = renderHomeScreenWidgets(); initializeHomeScreenWidgets({ onBack: showMore }); window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "rest-game") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => { content.innerHTML = renderMore(); initializeMore(); window.scrollTo({ top: 0, behavior: "smooth" }); };
            content.innerHTML = renderRestTimerGameSettings();
            initializeRestTimerGameSettings({ onBack: showMore });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "monthly-reports") {
            localStorage.setItem("level_up_monthly_report_open_hub_v1", "1");
            navigate("progress");
            return;
        }
        if (page === "app-features") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => { content.innerHTML = renderMore(); initializeMore(); window.scrollTo({ top: 0, behavior: "smooth" }); };
            content.innerHTML = renderAppFeatureSettings();
            initializeAppFeatureSettings({ onBack: showMore });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "profile-setup") {
            const content = document.getElementById("content");
            if (!content) return;
            if (!document.querySelector('link[href*="profile-appearance.css"]')) { const link=document.createElement("link");link.rel="stylesheet";link.href="css/profile-appearance.css?v=profile-display-name-1";document.head.appendChild(link); }
            const showMore=()=>{content.innerHTML=renderMore();initializeMore();window.scrollTo({top:0,behavior:"smooth"});};
            content.innerHTML=renderProfileAppearance();initializeProfileAppearance({onBack:showMore});window.scrollTo({top:0,behavior:"smooth"});
            return;
        }
        if (page === "bmi") {
            const content = document.getElementById("content");
            if (!content) return;
            content.innerHTML = `<section class="dashboard-welcome"><div><button class="nutrition-planner-back" id="bmi-back-more" type="button">← More</button><span class="eyebrow">BODY PROFILE</span><h2>BMI</h2><p>An adult screening measure calculated from the height and weight saved in Body Profile.</p></div></section>${renderBmiCard()}`;
            initializeBmiCard();
            document.getElementById("bmi-back-more")?.addEventListener("click", () => { content.innerHTML = renderMore(); initializeMore(); window.scrollTo({ top: 0, behavior: "smooth" }); });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "exports-backup") {
            const content = document.getElementById("content");
            if (!content) return;
            content.innerHTML = renderExportBackup();
            initializeBackupManager();
            initializeDataSpreadsheetExport();
            initializeGoogleDriveSync();
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "units") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => {
                content.innerHTML = renderMore();
                initializeMore();
                window.scrollTo({ top: 0, behavior: "smooth" });
            };
            content.innerHTML = renderUnitSettings();
            initializeUnitSettings({ onBack: showMore });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "progressive-overload") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => { content.innerHTML = renderMore(); initializeMore(); window.scrollTo({ top: 0, behavior: "smooth" }); };
            content.innerHTML = renderProgressiveOverloadSettings();
            initializeProgressiveOverloadSettings({ onBack: showMore });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "dynamic-warmups") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => {
                content.innerHTML = renderMore();
                initializeMore();
                window.scrollTo({ top: 0, behavior: "smooth" });
            };
            content.innerHTML = renderDynamicWarmupSettings();
            initializeDynamicWarmupSettings({ onBack: showMore });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (page === "account-cloud") {
            const content = document.getElementById("content");
            if (!content) return;
            const showMore = () => {
                content.innerHTML = renderMore();
                initializeMore();
                window.scrollTo({ top: 0, behavior: "smooth" });
            };
            content.innerHTML = renderAccountCloud();
            initializeAccountCloud({ onBack: showMore });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        navigate(page);
    }));
}
