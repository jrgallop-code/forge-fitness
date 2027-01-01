import { mountEquipmentPicker } from "./equipment-visual-picker.js?v=round-1";
import { exerciseThumbnail } from './exercise-thumbnails.js';
import { exerciseKind } from './routine-builder-model.js';
import { getSelectableExercises, getExerciseById } from "./exercise-library.js?v=exercise-library-catalogue-2";
import { matchesExerciseBrowser, renderMuscleCarousel } from "./exercise-browser.js?v=isolated-carousel-1";

let active = false;
let picker = null;
let bypassAdd = false;
let customDay = null;
let patchQueued = false;

const css = `
#plan-builder.manual-catalogue .exercise-select{display:none!important}
#plan-builder.manual-catalogue .exercise-builder-row{display:grid;gap:10px;padding:15px;border:1px solid var(--line,rgba(255,255,255,.11));border-radius:17px;background:var(--card,rgba(255,255,255,.025));color:var(--text)}
.manual-ex-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.manual-ex-copy{display:grid;gap:3px;min-width:0}.manual-ex-copy strong{color:var(--heading,#f7f7f8)}.manual-ex-copy small{color:var(--muted,#92929c);font-size:.76rem}.manual-ex-head button{padding:6px 9px;min-height:32px;font-size:.75rem}
#plan-builder.manual-catalogue .add-exercise-btn{width:100%;min-height:46px;border-style:dashed}
.manual-day-empty{padding:14px;margin:4px 0 12px;border:1px dashed var(--line,rgba(255,255,255,.12));border-radius:14px;background:var(--surface-raised);color:var(--muted,#8f8f98);text-align:center;font-size:.82rem}
.manual-picker{display:grid;gap:12px;min-height:60vh}
.manual-picker-head{display:flex;justify-content:space-between;gap:12px}.manual-picker-head h3{margin:4px 0;color:var(--heading)}.manual-picker-head p{margin:4px 0 0;color:var(--muted,#94949d);font-size:.84rem}
.manual-picker-count{display:grid;place-items:center;min-width:38px;height:38px;padding:0 10px;border-radius:999px;background:var(--accent-soft,rgba(255,49,95,.14));color:var(--accent-text,#ff315f);font-weight:800}
.manual-picker-search,.manual-picker select{width:100%;min-height:44px;border:1px solid var(--line,rgba(255,255,255,.13));border-radius:12px;background:var(--input-bg,#111114);color:var(--text,#f4f4f6);padding:0 12px}
.manual-picker-search{min-height:48px;font-size:16px}.manual-picker-filters{display:grid;grid-template-columns:1fr 1fr;gap:8px}.manual-picker-tools{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--muted,#8f8f98);font-size:.8rem}
.manual-picker-list{display:grid;gap:8px;padding-bottom:calc(112px + env(safe-area-inset-bottom))}
.manual-pick{width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:8px;padding:12px 13px;border:1px solid var(--line,rgba(255,255,255,.1));border-radius:14px;background:var(--surface-raised,#101012);color:var(--text,#f5f5f7);text-align:left}
.manual-pick-copy{display:grid;gap:3px;min-width:0;padding:0;border:0;background:transparent;color:inherit;text-align:left}.manual-pick-copy strong{display:block;color:var(--heading);font-size:.86rem;line-height:1.3;white-space:normal;overflow-wrap:anywhere}.manual-pick-copy small{color:var(--muted,#8d8d97);font-size:.72rem;line-height:1.35;white-space:normal;overflow-wrap:anywhere}
.manual-pick-guide{min-height:32px;padding:6px 8px;border:1px solid var(--line,rgba(255,255,255,.15));border-radius:9px;background:var(--surface);color:var(--text-secondary,#d7d7dc);font:inherit;font-size:.64rem;font-weight:850;letter-spacing:.025em}.manual-pick-guide:active{border-color:var(--accent);background:var(--accent-soft);color:var(--accent-text)}
.manual-pick-mark{display:grid;place-items:center;min-width:32px;height:32px;padding:0 7px;border:1px solid var(--line,rgba(255,255,255,.17));border-radius:9px;background:var(--surface);color:inherit;font:inherit;font-weight:800}
.manual-pick.selected{border-color:var(--accent);background:var(--accent-soft)}.manual-pick.selected .manual-pick-mark{background:var(--accent);border-color:var(--accent);color:var(--accent-contrast)}
.manual-pick.added .manual-pick-copy,.manual-pick.added .manual-pick-mark{opacity:.45}.manual-pick.added .manual-pick-mark{font-size:.7rem}
.manual-picker-footer{position:fixed;bottom:calc(8px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(760px,calc(100% - 24px));box-sizing:border-box;z-index:30;display:grid;grid-template-columns:auto 1fr;gap:8px;padding:9px;border:1px solid var(--nav-border,rgba(255,255,255,.13));border-radius:15px;background:var(--nav-bg,rgba(15,15,18,.96));box-shadow:var(--shadow);backdrop-filter:blur(14px)}
.manual-picker-footer .primary-btn{width:100%}.manual-picker-empty{padding:24px;color:var(--muted,#8f8f98);text-align:center}
@media(max-width:520px){.manual-picker-filters{grid-template-columns:1fr}.manual-picker-tools{align-items:flex-start}}
body.manual-picker-open .bottom-nav{display:none!important}
body:has(.exercise-guide-screen) .manual-picker-footer{display:none}
`;

if (!document.getElementById("manual-builder-catalogue-css")) {
  const style = document.createElement("style");
  style.id = "manual-builder-catalogue-css";
  style.textContent = css;
  document.head.appendChild(style);
}

const planBuilder = () => document.getElementById("plan-builder");
const dayCards = () => [...document.querySelectorAll("#workout-days>.workout-day-card")];
const dayCard = i => dayCards()[i] || null;
const editor = () => document.getElementById("workout-days");
const exercises = () => getSelectableExercises()
  .filter(x => x?.id && x?.name)
  .sort((a,b) => String(a.muscleGroup || "").localeCompare(String(b.muscleGroup || "")) || a.name.localeCompare(b.name));
const esc = v => String(v ?? "")
  .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
  .replace(/"/g,"&quot;").replace(/'/g,"&#039;");
const setText = (el, value) => {
  const next = String(value ?? "");
  if (el && el.textContent !== next) el.textContent = next;
};

function queuePatch() {
  if (patchQueued) return;
  patchQueued = true;
  requestAnimationFrame(() => {
    patchQueued = false;
    patchRows();
  });
}

function patchRows() {
  const root = planBuilder();
  if (!active || picker || !root || root.hidden) return;
  root.classList.add("manual-catalogue");

  dayCards().forEach((card, di) => {
    const add = card.querySelector(".add-exercise-btn");
    setText(add, "+ Add Exercises");

    const list = card.querySelector(".exercise-builder-list");
    const empty = card.querySelector(".manual-day-empty");
    if (list && !list.children.length && !empty) {
      list.insertAdjacentHTML("afterend", '<div class="manual-day-empty">No exercises yet. Browse the catalogue and select everything you want for this day.</div>');
    } else if (list?.children.length && empty) {
      empty.remove();
    }

    [...card.querySelectorAll(".exercise-builder-row")].forEach((row, ei) => {
      const ex = getExerciseById(row.querySelector(".exercise-select")?.value);
      if (!ex) return;

      let head = row.querySelector(":scope>.manual-ex-head");
      if (!head) {
        head = document.createElement("div");
        head.className = "manual-ex-head";
        head.innerHTML = '<span class="manual-ex-copy"><strong></strong><small></small></span><button class="secondary-btn" type="button" data-manual-replace>Replace</button>';
        row.insertAdjacentElement("afterbegin", head);
      }
      setText(head.querySelector("strong"), ex.name);
      setText(head.querySelector("small"), `${ex.muscleGroup || "Other"} · ${ex.equipment || "Equipment not specified"}`);
      const replace = head.querySelector("[data-manual-replace]");
      if (replace.dataset.day !== String(di)) replace.dataset.day = String(di);
      if (replace.dataset.index !== String(ei)) replace.dataset.index = String(ei);
    });
  });
}

function existingIds(di, ignore = null) {
  return new Set(
    [...dayCard(di)?.querySelectorAll(".exercise-builder-row") || []]
      .map((row, i) => i === ignore ? "" : row.querySelector(".exercise-select")?.value)
      .filter(Boolean)
  );
}

function hideEditor(value) {
  const e = editor();
  if (e) e.hidden = value;
  const footer = planBuilder()?.querySelector(":scope>.builder-footer");
  if (footer) footer.hidden = value;
}

function openPicker(di, mode = "add", ei = null) {
  if (!active || picker || !dayCard(di)) return;
  picker = { di, mode, ei, selected: new Set(), q: "", muscle: "", equipment: "", category: "all", limit: 60 };
  document.dispatchEvent(new CustomEvent("levelup:routine-day-selected",{detail:{dayIndex:di}}));
  hideEditor(true);
  renderPicker();
  planBuilder()?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closePicker(apply = false) {
  const state = picker;
  document.querySelector("[data-manual-picker]")?.remove();
  picker = null;
  document.querySelector(".manual-picker-footer")?.remove();
  document.body.classList.remove("manual-picker-open");
  hideEditor(false);
  if (apply && state) applySelection(state);
  queuePatch();
  dayCard(state?.di ?? 0)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderPicker() {
  const e = editor();
  const state = picker;
  if (!e || !state) return;

  const all = exercises();
  const equipment = [...new Set(all.map(x => x.equipment).filter(Boolean))].sort();
  const replace = state.mode === "replace";
  const section = document.createElement("section");
  section.className = "manual-picker";
  section.dataset.manualPicker = "";
  const dayName = dayCard(state.di)?.querySelector(".day-name-input")?.value || `Day ${state.di + 1}`;

  section.innerHTML = `
    <div class="manual-picker-head">
      <div><span class="eyebrow">EXERCISE CATALOGUE</span><h3>${replace ? "Replace Exercise" : `Choose Exercises · ${esc(dayName)}`}</h3><p>${replace ? "Choose one replacement." : "Select your exercises first. Adjust sets and reps afterward."}</p></div>
      <span class="manual-picker-count" data-manual-count>0</span>
    </div>
    <input class="manual-picker-search" type="search" placeholder="Search exercises" data-manual-search>
    <div class="routine-picker-types" aria-label="Exercise type">${[["all","All"],["strength","Strength"],["cardio","Cardio"]].map(([id,label])=>`<button type="button" data-picker-type="${id}" aria-pressed="${state.category===id}">${label}</button>`).join("")}</div>
    ${renderMuscleCarousel(state.muscle, "data-manual-muscle")}
    <div class="manual-picker-filters">
      <select data-manual-equipment><option value="">All equipment</option>${equipment.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join("")}</select>
    </div>
    <div class="manual-picker-tools"><span>Tap exercises to ${replace ? "choose a replacement" : "build your day"}.</span></div>
    <div class="manual-picker-list" data-manual-list></div>
    <div class="manual-picker-footer"><button class="secondary-btn" type="button" data-manual-back>Back</button><button class="primary-btn" type="button" data-manual-confirm disabled>${replace ? "Replace Exercise" : "Add Exercises"}</button></div>
  `;

  e.insertAdjacentElement("beforebegin", section);
  section.querySelector("[data-manual-search]").oninput = ev => { state.q = ev.target.value; renderList(); };
  section.querySelectorAll("[data-manual-muscle]").forEach(button => button.onclick = () => {
    state.muscle = button.dataset.manualMuscle || "";
    section.querySelectorAll("[data-manual-muscle]").forEach(item => {
      const selected = item === button;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", String(selected));
    });
    renderList();
  });
  section.querySelector("[data-manual-equipment]").onchange = ev => { state.equipment = ev.target.value; state.limit=60; renderList(); };
  mountEquipmentPicker(section.querySelector("[data-manual-equipment]"));
  section.querySelectorAll("[data-picker-type]").forEach(button => button.onclick = () => { state.category=button.dataset.pickerType; state.limit=60; section.querySelectorAll("[data-picker-type]").forEach(b=>b.setAttribute("aria-pressed",String(b===button))); renderList(); });
  section.querySelector("[data-manual-back]").onclick = () => closePicker();
  section.querySelector("[data-manual-confirm]").onclick = () => closePicker(true);
  section.querySelector("[data-exercise-browser-custom]").onclick = () => startCustom(state.di);
  document.body.appendChild(section.querySelector(".manual-picker-footer"));
  document.body.classList.add("manual-picker-open");
  renderList();
}

function renderList() {
  const state = picker;
  const list = document.querySelector("[data-manual-list]");
  if (!state || !list) return;

  const used = existingIds(state.di, state.mode === "replace" ? state.ei : null);
  const q = state.q.trim().toLowerCase();
  const matches = exercises().filter(x => (state.category === "all" || (state.category === "cardio" ? exerciseKind(x) === "cardio" : exerciseKind(x) !== "cardio")) && matchesExerciseBrowser(x, {
    muscle: state.muscle,
    equipment: state.equipment,
    query: q
  }));

  list.innerHTML = matches.length
    ? matches.slice(0,state.limit).map(x => {
        const added = used.has(x.id);
        const selected = state.selected.has(x.id);
        return `<div class="manual-pick ${selected ? "selected" : ""} ${added ? "added" : ""}"><button class="manual-pick-guide" type="button" data-manual-guide data-exercise-id="${esc(x.id)}" aria-label="Open form guide for ${esc(x.name)}">${exerciseThumbnail(x)}</button><button class="manual-pick-copy" type="button" data-manual-select data-id="${esc(x.id)}" ${added ? "disabled" : ""}><strong>${esc(x.name)}</strong><small>${esc(x.muscleGroup || "Other")} · ${esc(x.equipment || "Equipment not specified")}</small></button><button class="manual-pick-mark" type="button" data-manual-select data-id="${esc(x.id)}" aria-label="${added ? `${esc(x.name)} already added` : `Select ${esc(x.name)}`}" ${added ? "disabled" : ""}>${added ? "Added" : selected ? "✓" : "+"}</button></div>`;
      }).join("")
    : '<div class="manual-picker-empty">No exercises match those filters.</div>';

  if(matches.length > state.limit) { const more=document.createElement("button"); more.type="button"; more.textContent="Show more exercises"; more.onclick=()=>{state.limit+=60;renderList();};list.append(more); }
  list.querySelectorAll("[data-manual-select]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      if (state.mode === "replace") state.selected = new Set([id]);
      else state.selected.has(id) ? state.selected.delete(id) : state.selected.add(id);
      renderList();
    };
  });

  list.querySelectorAll("[data-manual-guide]").forEach(button => {
    button.onclick = () => {
      document.dispatchEvent(new CustomEvent("levelup:open-exercise-guide", {
        detail: {
          exerciseId: button.dataset.exerciseId,
          sourceSelector: "#plan-builder",
          backLabel: "← Exercise Catalogue",
          focusGuideStart: true
        }
      }));
    };
  });

  const n = state.selected.size;
  setText(document.querySelector("[data-manual-count]"), n);
  const confirm = document.querySelector("[data-manual-confirm]");
  if (confirm) {
    confirm.disabled = !n;
    setText(confirm, state.mode === "replace" ? "Replace Exercise" : n === 1 ? "Add 1 Exercise" : `Add ${n} Exercises`);
  }
}

function applySelection(state) {
  if (state.mode === "replace") {
    const id = [...state.selected][0];
    const select = dayCard(state.di)?.querySelectorAll(".exercise-builder-row")[state.ei]?.querySelector(".exercise-select");
    if (select && id) {
      select.value = id;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return;
  }

  [...state.selected].forEach(id => {
    const add = dayCard(state.di)?.querySelector(".add-exercise-btn");
    if (!add) return;
    bypassAdd = true;
    add.click();
    bypassAdd = false;
    const rows = [...dayCard(state.di)?.querySelectorAll(".exercise-builder-row") || []];
    const select = rows.at(-1)?.querySelector(".exercise-select");
    if (select) {
      select.value = id;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
}

function startCustom(di) {
  customDay = di;
  closePicker();
  const add = dayCard(di)?.querySelector(".add-exercise-btn");
  if (!add) return;
  bypassAdd = true;
  add.click();
  bypassAdd = false;
  const rows = [...dayCard(di)?.querySelectorAll(".exercise-builder-row") || []];
  const select = rows.at(-1)?.querySelector(".exercise-select");
  if (select) {
    select.value = "__add_custom__";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function capture(ev) {
  const t = ev.target.closest?.("button,.preset-plan-card");
  if (!t) return;

  if (t.matches(".nav-btn") || t.id === "save-plan-btn" || t.id === "close-plan-builder-btn" || t.hasAttribute("data-manual-one-off")) {
    if (picker) closePicker();
    active = false;
    return;
  }

  if (t.id === "new-plan-btn") {
    active = true;
    queueMicrotask(() => requestAnimationFrame(() => {
      queuePatch();
      if (dayCards().length) openPicker(0);
    }));
    return;
  }

  if (t.matches(".preset-plan-card[data-plan-id]")) {
    active = false;
    planBuilder()?.classList.remove("manual-catalogue");
    return;
  }

  if (t.matches("[data-custom-plan-id] button") && /edit plan/i.test(t.textContent || "")) {
    active = true;
    queueMicrotask(queuePatch);
    return;
  }

  if (t.matches("[data-custom-plan-id] button") && /log a workout/i.test(t.textContent || "")) {
    active = false;
    return;
  }

  if (!active) return;

  if (t.matches(".add-exercise-btn") && !bypassAdd) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    openPicker(Number(t.dataset.dayIndex));
    return;
  }

  if (t.id === "add-day-btn") {
    if (picker || !existingIds(0).size) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    const before = dayCards().length;
    requestAnimationFrame(() => {
      if (dayCards().length > before) openPicker(dayCards().length - 1);
    });
    return;
  }

  if (t.matches("[data-manual-replace]")) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    openPicker(Number(t.dataset.day), "replace", Number(t.dataset.index));
  }
}

function bubble(ev) {
  if (!active || customDay === null) return;

  if (ev.target.closest?.("#cancel-custom-exercise-btn")) {
    const di = customDay;
    customDay = null;
    queueMicrotask(() => {
      const rows = [...dayCard(di)?.querySelectorAll(".exercise-builder-row") || []];
      const last = rows.at(-1);
      if (last?.querySelector(".exercise-select")?.value === "") last.querySelector(".remove-exercise-btn")?.click();
      queuePatch();
    });
  }

  if (ev.target.closest?.("#save-custom-exercise-btn")) {
    queueMicrotask(() => {
      if (document.getElementById("custom-exercise-form")?.hidden) {
        customDay = null;
        queuePatch();
      }
    });
  }
}

document.addEventListener("levelup:plan-builder-opened", () => {
  active = true;
  picker = null;
  document.querySelector(".manual-picker-footer")?.remove();
  document.body.classList.remove("manual-picker-open");
  customDay = null;
  planBuilder()?.classList.add("manual-catalogue");
  queuePatch();
});
document.addEventListener("levelup:plan-builder-rendered", queuePatch);

document.addEventListener("click", capture, true);
document.addEventListener("click", bubble);

const content = document.getElementById("content");
if (content) {
  new MutationObserver(mutations => {
    if (!active || picker) return;
    if (mutations.some(m => m.addedNodes.length || m.removedNodes.length)) queuePatch();
  }).observe(content, { childList: true, subtree: true });
}
