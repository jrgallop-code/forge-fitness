import { requestAnalytics } from "./analytics-request-cache.js?v=1";
const SESSION_KEY = "level_up_owner_session";
const PANEL_ID = "admin-daily-user-query";
let selectedDate = localToday();
let weightOnly = false;
let opensOnly = false;

let requestSequence = 0;
let todayPayload = null;

export function initializeDailyUserQuery() {
  ensureStyles();
  attachPanel();
  // Day-by-day queries scan historical records; load only when requested.
}

function attachPanel() {
  const grid = document.querySelector(".admin-analytics-page");
  if (!grid || document.getElementById(PANEL_ID)) return;
  selectedDate = localToday();
  todayPayload = null;
  const panel = document.createElement("details");
  panel.id = PANEL_ID;
  panel.className = "admin-analytics-card admin-analytics-wide admin-daily-user-query";
  panel.innerHTML = `<summary>Daily active users · app opens and logging</summary>` + panelShell("Choose a date to see its users.");
  grid.appendChild(panel);
  bindPanel(panel);
  panel.addEventListener("toggle", () => { if (panel.open) void loadSelectedDay(); });

}

function panelShell(status) {
  return `<div class="admin-analytics-card-head"><div><span class="eyebrow">DAILY ENGAGEMENT</span><h3>Who was active on a specific day?</h3><p>See confirmed app activity and authorized account records; a missing record does not prove inactivity.</p></div></div>
    <section class="admin-daily-new-today" aria-live="polite"><h4>Weight logging today</h4><div data-weight-today>Loading weigh-ins…</div></section><section class="admin-daily-new-today" aria-live="polite"><h4>New users today</h4><div data-new-today>Loading new accounts…</div></section>
    <form class="admin-daily-user-form"><label for="admin-user-date">Date</label><div><input id="admin-user-date" type="date" max="${localToday()}" required value="${escapeHtml(selectedDate)}"><button type="submit">View users</button></div><div><button type="button" data-day-offset="-1">Previous day</button><button type="button" data-today>Today</button></div></form>
    <div class="admin-daily-user-results" aria-live="polite"><p class="admin-daily-user-status">${escapeHtml(status)}</p></div>`;
}

function bindPanel(panel) {
  const input = panel.querySelector("#admin-user-date");
  const refresh = () => {
    if (!input?.value || !input.validity.valid) return;
    selectedDate = input.value;
    weightOnly = false;
    opensOnly = false;

    void loadSelectedDay();
  };
  input?.addEventListener("change", refresh);

  panel.querySelector("[data-day-offset]")?.addEventListener("click",()=>{const d=new Date((input.value||localToday())+"T12:00:00Z");d.setUTCDate(d.getUTCDate()-1);input.value=d.toISOString().slice(0,10);refresh();});
  panel.querySelector("[data-today]")?.addEventListener("click",()=>{input.value=localToday();refresh();});
  panel.querySelector("form")?.addEventListener("submit", event => {
    event.preventDefault();
    refresh();
  });
}

async function fetchDay(date, token) {
  const payload = await requestAnalytics("/v1/admin/daily-activity?date=" + encodeURIComponent(date), token);
  const day = payload.selectedDay;
  if (!day || day.date !== date || !("activeUsers" in day)) throw new Error("Activity service did not return the requested date.");
  return day;
}

function renderNewToday(panel, day) {
  const weightTarget = panel.querySelector("[data-weight-today]");
  const weightUsers = (day.users || []).filter(user => Number(user.weight_logs) > 0);
  if (weightTarget) weightTarget.innerHTML = `<div class="admin-daily-user-summary"><div><span>Users logging weight today</span><strong>${day.weightUsers == null ? "—" : number(day.weightUsers)}</strong></div></div><div class="admin-daily-user-list">${weightUsers.map(user => `<div class="admin-daily-user-row"><div><strong>${escapeHtml(personName(user))}</strong></div><div><span class="is-active">${number(user.weight_logs)} weigh-in record(s)</span></div></div>`).join("") || '<p class="admin-daily-user-status">No reported synced weigh-ins today.</p>'}</div><p class="admin-daily-user-status">Includes accounts permitting engagement reporting. Unsynced entries may be missing.</p>`;
  const target = panel.querySelector("[data-new-today]");
  if (!target) return;
  const users = (day.users || []).filter(user => Number(user.is_new) === 1);
  target.innerHTML = '<p class="admin-daily-user-status">' + number(users.length) + ' new accounts · ' + escapeHtml(day.date) + ' (Atlantic time)</p><div class="admin-daily-user-list">' +
    (users.map(user => '<div class="admin-daily-user-row"><div><strong>' + escapeHtml(personName(user)) + ' ' + platformBadge(user.signup_platform) + '</strong><small>' + escapeHtml(user.email || "") + '</small><em>Joined ' + escapeHtml(formatTime(user.created_at)) + '</em></div></div>').join("") || '<p class="admin-daily-user-status">No new accounts today.</p>') + '</div>';
}

async function loadSelectedDay() {
  const panel = document.getElementById(PANEL_ID);
  const target = panel?.querySelector(".admin-daily-user-results");
  const token = sessionToken();
  if (!panel || !panel.open || !target || !token) return;
  const sequence = ++requestSequence;
  const date = selectedDate;
  const today = localToday();
  target.innerHTML = '<p class="admin-daily-user-status">Loading activity for ' + escapeHtml(date) + '…</p>';
  try {
    const day = await fetchDay(date, token);
    if (sequence !== requestSequence || !target.isConnected) return;
    renderResults(target, day);
    if (date === today) {
      todayPayload = day;
      renderNewToday(panel, day);
    } else if (todayPayload?.date === today) {
      renderNewToday(panel, todayPayload);
    } else {
      try {
        const current = await fetchDay(today, token);
        if (!panel.isConnected) return;
        todayPayload = current;
        renderNewToday(panel, current);
      } catch (error) {
        if (panel.isConnected) { panel.querySelector("[data-new-today]").textContent = "Today's accounts could not be loaded: " + error.message; panel.querySelector("[data-weight-today]").textContent = "Today’s weigh-ins could not be loaded."; }
      }
    }
  } catch (error) {
    if (sequence !== requestSequence || !target.isConnected) return;
    target.textContent = "Could not load " + date + ": " + error.message;
    if (todayPayload?.date === today) renderNewToday(panel, todayPayload);
    else panel.querySelector("[data-weight-today]").textContent = "Today’s weigh-ins could not be loaded.";
  }
}

function renderResults(target, data) {
  const allUsers = (Array.isArray(data.users) ? data.users : []).filter(user=>Number(user.is_active)===1);
  const users = allUsers.filter(user=>(!weightOnly||Number(user.weight_logs)>0)&&(!opensOnly||Number(user.open_reported)===1));
  users.sort((a,b)=>String(b.last_observed_at||"").localeCompare(String(a.last_observed_at||""))||personName(a).localeCompare(personName(b)));
  target.innerHTML = `<div class="admin-daily-user-summary" style="grid-template-columns:repeat(auto-fit,minmax(115px,1fr))"><div><span>Confirmed active</span><strong>${number(allUsers.length)}</strong></div><div><span>Confirmed opens</span><strong>${data.openedUsers==null?"—":number(data.openedUsers)}</strong></div><div><span>Opened · no log reported</span><strong>${data.openedWithoutReportedLog==null?"—":number(data.openedWithoutReportedLog)}</strong></div><div><span>No confirmed record</span><strong>${data.coverage?.no_confirmed_record==null?"—":number(data.coverage.no_confirmed_record)}</strong></div><div><span>Logged weight</span><strong>${data.weightUsers == null ? "—" : number(data.weightUsers)}</strong></div><div><span>Completed workouts</span><strong>${number(data.workoutUsers)}</strong></div><div><span>Logged food</span><strong>${number(data.foodUsers)}</strong></div><div><span>New accounts</span><strong>${number(data.newUsers)}</strong></div></div>
    <label class="admin-daily-user-filter"><input type="checkbox" data-weight-only ${weightOnly?"checked":""}> Show weight loggers only</label><label class="admin-daily-user-filter"><input type="checkbox" data-opens-only ${opensOnly?"checked":""}> Show confirmed app opens only</label><h4 style="margin:12px 0 6px">Active on ${escapeHtml(data.date)}</h4>
    <div class="admin-daily-user-list">${users.map(user=>`<div class="admin-daily-user-row"><div><strong>${escapeHtml(personName(user))}</strong><small>${escapeHtml(user.email||"")}</small><em>${user.membership_tier==="pro"?"Pro":user.membership_tier==="free"?"Free":"Membership unknown"}</em><em>${user.last_observed_at?"Last observed "+escapeHtml(formatTime(user.last_observed_at)):"Date only"}${user.first_basic_activity_at?" · First activity "+escapeHtml(formatTime(user.first_basic_activity_at)):""}</em></div><div><span class="is-active">${Number(user.open_reported)===1?"App opened":Number(user.log_reported)===1?"Activity logged":Number(user.basic_activity)||Number(user.analytics_activity)?"Usage confirmed":"Account activity"}</span>${Number(user.weight_logs)>0?'<span class="is-active">Weight logged</span>':""}${Number(user.workout_logs)>0?'<span class="is-workout">Workout</span>':""}${Number(user.food_logs)>0?'<span class="is-food">Food</span>':""}</div></div>`).join("") || '<p class="admin-daily-user-status">No confirmed activity records for this date.</p>'}</div>
    <p class="admin-daily-user-status">Atlantic time. Includes existing account sign-ins and authorized activity records. Accounts not listed have unknown activity, not necessarily inactivity.</p>
    <details><summary>Reporting coverage</summary><p class="admin-daily-user-status">Basic engagement enabled by ${number(data.coverage?.basic_enabled)} of ${number(data.coverage?.total)} registered accounts; ${number(data.coverage?.basic_actions_enabled)} have explicitly enabled basic action indicators. ${number(data.coverage?.basic_declined)} declined and ${number(data.coverage?.basic_unset)} have no recorded choice. Historical sign-in records may be incomplete. Weight activity is reconstructed from currently available synced entry dates for accounts permitting engagement reporting. A recorded date may differ from the actual logging time.</p></details>`;
  target.querySelector("[data-weight-only]")?.addEventListener("change",event=>{weightOnly=event.target.checked;renderResults(target,data);});
  target.querySelector("[data-opens-only]")?.addEventListener("change",event=>{opensOnly=event.target.checked;renderResults(target,data);});
}

function sessionToken() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null")?.token || ""; }
  catch { return ""; }
}

function localToday() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Halifax", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function formatTime(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Halifax", hour: "numeric", minute: "2-digit" }).format(date);
}

function personName(user) { return user.display_name || String(user.email || "User").split("@")[0] || "User"; }
function platformBadge(platform) { const value = platform === "ios" ? "ios" : platform === "pwa" ? "pwa" : "unknown"; const label = value === "ios" ? "iOS" : value === "pwa" ? "PWA" : "Unknown"; return `<span class="admin-daily-platform is-${value}">${label}</span>`; }
function number(value) { return Number(value || 0).toLocaleString(); }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>\"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[character])); }

function ensureStyles() {
  if (document.getElementById("admin-daily-user-query-styles")) return;
  const style = document.createElement("style");
  style.id = "admin-daily-user-query-styles";
  style.textContent = `
    .admin-daily-user-query{grid-column:1/-1}.admin-daily-new-today{margin:14px 0 20px;padding:12px;border:1px solid var(--line);border-radius:12px}.admin-daily-new-today h4{margin:0 0 8px}.admin-daily-new-today .admin-daily-user-list{margin-top:8px}.admin-daily-user-form{display:grid;gap:7px;margin-top:14px}.admin-daily-user-form label{font-size:11px;font-weight:850}.admin-daily-user-form>div{display:grid;grid-template-columns:minmax(0,260px) auto;gap:8px;justify-content:start}.admin-daily-user-form input,.admin-daily-user-form button{min-height:44px;border:1px solid var(--line);border-radius:11px;font:inherit}.admin-daily-user-form input{padding:0 12px;background:var(--surface);color:var(--text);color-scheme:dark}.admin-daily-user-form button{padding:0 17px;background:var(--accent);color:var(--accent-contrast);font-weight:850}.admin-daily-user-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:15px 0}.admin-daily-user-summary>div{display:grid;gap:4px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface-raised)}.admin-daily-user-summary span{color:var(--muted);font-size:10px}.admin-daily-user-summary strong{font-size:24px}.admin-daily-user-list{display:grid;gap:7px}.admin-daily-user-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface-raised)}.admin-daily-user-row>div:first-child{display:grid;gap:2px;min-width:0}.admin-daily-user-row strong{display:flex;align-items:center;gap:6px;font-size:13px}.admin-daily-platform{display:inline-flex;padding:2px 6px;border-radius:999px;font-size:8px;font-style:normal;letter-spacing:.04em}.admin-daily-platform.is-ios{background:rgba(59,130,246,.15);color:#8dc8ff}.admin-daily-platform.is-pwa{background:rgba(16,185,129,.15);color:#80e2bd}.admin-daily-platform.is-unknown{background:rgba(148,163,184,.12);color:#aaaab3}.admin-daily-user-row small,.admin-daily-user-row em{overflow:hidden;color:var(--muted);font-size:9px;font-style:normal;text-overflow:ellipsis}.admin-daily-user-row>div:last-child{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:5px}.admin-daily-user-row>div:last-child span{padding:5px 8px;border-radius:999px;font-size:9px;font-weight:800}.admin-daily-user-filter{display:flex;align-items:center;gap:8px;margin:10px 0}.admin-daily-user-filter select{background:var(--surface);color:var(--text);padding:8px;border:1px solid var(--line);border-radius:8px}.admin-daily-user-row .is-active{background:rgba(16,185,129,.15);color:#80e2bd}.admin-daily-user-row .is-food{background:rgba(59,130,246,.14);color:#75aaff}.admin-daily-user-row .is-workout{background:rgba(239,68,68,.14);color:#ff7676}.admin-daily-user-row .is-none{background:rgba(148,163,184,.12);color:var(--muted)}.admin-daily-user-status{margin:14px 0 0;color:var(--muted);font-size:11px}.admin-daily-user-status.is-error{color:#ff7676}@media(max-width:640px){.admin-daily-user-form>div{grid-template-columns:1fr}.admin-daily-user-summary{grid-template-columns:1fr 1fr}.admin-daily-user-row{align-items:flex-start;display:grid}.admin-daily-user-row>div:last-child{justify-content:flex-start}.admin-daily-user-form input{font-size:16px}}
  `;
  document.head.appendChild(style);
}
