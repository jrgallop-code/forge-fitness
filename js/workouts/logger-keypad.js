import { massUnit, distanceUnit, UNIT_KINDS } from "../core/unit-system.js?v=granular-units-1";

const SELECTOR = "input:is(.session-weight,.session-reps,.session-duration[data-hold-time],.session-warmup-weight,.session-warmup-reps,.drop-set-weight,.drop-set-reps,.session-cardio-duration,.session-cardio-distance,.session-cardio-rpe)";
const ROW = ".session-set-row,.session-warmup-row,.drop-set-row";
export function fieldKind(field) {
    if (field.matches(".session-cardio-duration")) return "cardio-minutes";
    if (field.matches(".session-cardio-distance")) return "cardio-distance";
    if (field.matches(".session-cardio-rpe")) return "cardio-rpe";
    return field.matches(".session-weight,.session-warmup-weight,.drop-set-weight") ? "weight"
        : field.matches(".session-duration") ? "duration" : "reps";
}
export function parseCardioDistance(value) {
    const text = String(value ?? "").trim();
    if (!text) return { amount: "", unit: "" };
    const match = /^(\d+(?:\.\d*)?|\.\d+)\s*(km|mi|m)?$/i.exec(text);
    return match ? { amount: match[1], unit: (match[2] || "").toLowerCase() } : null;
}
const isCardioKind = kind => kind.startsWith("cardio-");
const allowsDecimal = kind => kind === "weight" || isCardioKind(kind);
export function defaultStep(kind, unit) {
    if (kind === "cardio-minutes") return 1;
    if (kind === "cardio-rpe") return 0.5;
    if (kind === "cardio-distance") return unit === "m" ? 100 : 0.1;
    return kind === "weight" ? (unit === "kg" ? 2.5 : 5) : kind === "duration" ? 5 : 1;
}
export function editBuffer(buffer, key, kind, replace = false) {
    if (key === "delete") return replace ? "" : buffer.slice(0, -1);
    if (key === ".") {
        if (!allowsDecimal(kind)) return buffer;
        if (replace || !buffer) return "0.";
        return buffer.includes(".") ? buffer : buffer + ".";
    }
    if (!/^\d$/.test(key)) return buffer;
    const next = replace ? key : (buffer === "0" ? key : buffer + key);
    return /^\d{1,6}(?:\.\d{0,2})?$/.test(next) ? next : buffer;
}
export function adjustBuffer(buffer, delta, min = 0, max = 999999) {
    const n = Number(buffer);
    return String(Math.round(Math.min(max, Math.max(min, (Number.isFinite(n) ? n : 0) + delta)) * 100) / 100);
}

function install() {
    const root = document.documentElement;
    if (root.dataset.levelupLoggerKeypadReady === "1") return;
    if (window.Capacitor?.getPlatform?.() !== "ios" && !root.classList.contains("levelup-native-ios")) return;
    const panel = document.createElement("section");
    panel.dataset.levelupLoggerKeypad = "";
    panel.dataset.unitTextIgnore = "";
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "Workout number keypad");
    panel.hidden = true;
    panel.innerHTML = `
        <div class="lu-keypad-bar">
            <div class="lu-keypad-entry"><span data-lu-field></span><strong data-lu-value></strong></div>
            <button type="button" data-lu-key="step" class="lu-keypad-step" aria-label="Change weight increment"></button>
            <button type="button" data-lu-key="collapse" class="lu-keypad-collapse" aria-label="Hide keypad"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="12" rx="3"/><path d="M7 7h.1M12 7h.1M17 7h.1M7 11h.1M12 11h.1M17 11h.1M9 18l3 3 3-3"/></svg></button>
        </div>
        <div class="lu-keypad-grid" data-lu-grid>
            ${["1","2","3","rir","4","5","6","plus","7","8","9","minus",".","0","delete","next"].map(key => {
                const labels = {rir:"Reps in reserve",plus:"Increase value",minus:"Decrease value",delete:"Backspace",next:"Next field",".":"Decimal point"};
                const glyphs = {rir:"RIR",plus:"+",minus:"−",delete:"⌫",next:"→"};
                return `<button type="button" data-lu-key="${key}" aria-label="${labels[key] || key}" class="${["rir","plus","minus","next"].includes(key) ? "lu-keypad-action" : ""}">${glyphs[key] || key}</button>`;
            }).join("")}
        </div>
        <div class="lu-keypad-choices" data-lu-choices hidden></div>`;
    document.body.append(panel);
    const grid = panel.querySelector("[data-lu-grid]");
    const choices = panel.querySelector("[data-lu-choices]");
    const stepButton = panel.querySelector('[data-lu-key="step"]');
    const rirButton = panel.querySelector('[data-lu-key="rir"]');
    let field = null, buffer = "", replace = true, screen = "numbers", writing = false;
    let selectedDistanceUnit = "";
    const manualDistance = new WeakSet();
    const loggerFor = el => el?.closest?.("#workout-session-logger");
    const eligible = el => Boolean(el?.matches?.(SELECTOR) && loggerFor(el) && !loggerFor(el).dataset.editingSessionId && !el.disabled && !el.readOnly
        && (!el.matches(".session-cardio-distance") || (!manualDistance.has(el) && parseCardioDistance(el.value))));
    const visible = el => eligible(el) && el.isConnected && el.getClientRects().length > 0 && !el.closest("[hidden]");
    function prepare(el) {
        if (eligible(el) && el.getAttribute("inputmode") !== "none") el.setAttribute("inputmode", "none");
        else if (el?.matches?.(".session-cardio-distance") && loggerFor(el) && el.getAttribute("inputmode") === "none" && !eligible(el)) el.setAttribute("inputmode", "text");
    }
    function prepareTree(node) {
        if (node.nodeType !== 1) return;
        prepare(node);
        node.querySelectorAll?.(SELECTOR).forEach(prepare);
    }
    const kind = () => fieldKind(field);
    function readField(resetUnit = false) {
        if (kind() !== "cardio-distance") { buffer = field.value; return; }
        const parsed = parseCardioDistance(field.value);
        buffer = parsed?.amount ?? "";
        if (parsed?.unit) selectedDistanceUnit = parsed.unit;
        else if (resetUnit) selectedDistanceUnit = parseCardioDistance(field.placeholder)?.unit || distanceUnit();
    }
    const unit = () => field.dataset.levelUpRenderedUnit === "metric" ? "kg"
        : field.dataset.levelUpRenderedUnit === "imperial" ? "lb" : massUnit(UNIT_KINDS.LIFTING_WEIGHT);
    const presets = () => unit() === "kg" ? [0.5,1,2.5,5,10] : [1,2.5,5,10,25];
    function step() {
        const base = defaultStep(kind(), kind() === "cardio-distance" ? selectedDistanceUnit : unit());
        if (kind() !== "weight") return base;
        try {
            const n = Number(localStorage.getItem("level_up_keypad_step_" + unit()));
            return presets().includes(n) ? n : base;
        } catch { return base; }
    }
    function rowForRir() {
        if (!field || isCardioKind(kind())) return null;
        const row = field.closest(".session-set-row");
        const card = row?.closest(".session-exercise-card");
        const set = loggerFor(row)?.__levelUpSession?.exercises?.[Number(card?.dataset.exerciseIndex)]?.sets?.[Number(row?.dataset.setIndex)];
        return set ? { row, set } : null;
    }
    function currentRir() {
        const value = rowForRir()?.set.rir;
        return value != null && value !== "" && Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 4 ? Number(value) : null;
    }
    function updateHeader() {
        if (!field) return;
        const type = kind();
        const cardio = isCardioKind(type);
        const distance = type === "cardio-distance";
        const cardioLabel = { "cardio-minutes": "Time · min", "cardio-distance": "Distance · " + selectedDistanceUnit, "cardio-rpe": "Effort · RPE" };
        panel.querySelector("[data-lu-field]").textContent = cardio ? cardioLabel[type] : type === "weight" ? "Weight · " + unit() : type === "duration" ? "Hold · sec" : "Reps";
        panel.querySelector("[data-lu-value]").textContent = buffer || "—";
        stepButton.hidden = type !== "weight" && !distance;
        stepButton.textContent = distance ? selectedDistanceUnit + " ▾" : "± " + step() + " " + unit();
        stepButton.setAttribute("aria-label", distance ? "Choose distance unit or text keyboard" : "Change weight increment");
        grid.classList.toggle("lu-keypad-cardio", cardio);
        rirButton.hidden = cardio;
        const rir = currentRir();
        rirButton.disabled = !rowForRir();
        rirButton.textContent = rir == null ? "RIR" : "RIR " + (rir === 4 ? "4+" : rir);
        rirButton.setAttribute("aria-expanded", String(screen === "rir" || screen === "rir-info"));
        panel.querySelector('[data-lu-key="."]').disabled = !allowsDecimal(type);
    }
    function layout() {
        if (panel.hidden || !field) return;
        root.style.setProperty("--lu-keypad-height", Math.ceil(panel.getBoundingClientRect().height) + "px");
        const mode = field.closest("#levelup-workout-mode");
        if (!mode || !visible(field)) return;
        const rect = field.getBoundingClientRect(), bounds = mode.getBoundingClientRect();
        const header = mode.querySelector(".logger-compact-workout-header");
        const top = Math.max(bounds.top, header?.getBoundingClientRect().bottom || 0) + 8;
        const dock = document.getElementById("level-up-rest-alarm-banner");
        const dockVisible = dock && dock.getClientRects().length && getComputedStyle(dock).visibility !== "hidden" && !dock.classList.contains("dock-outside");
        const bottom = Math.min(bounds.bottom, panel.getBoundingClientRect().top, dockVisible ? dock.getBoundingClientRect().top : Infinity) - 12;
        if (bottom <= top) return;
        if (rect.bottom > bottom) mode.scrollTop += rect.bottom - bottom;
        else if (rect.top < top) mode.scrollTop += rect.top - top;
    }
    function numbers() {
        screen = "numbers";
        choices.hidden = true;
        grid.hidden = false;
        updateHeader();
    }
    function open(el) {
        if (!visible(el)) return;
        if (field !== el || panel.hidden) {
            field?.classList.remove("lu-keypad-active-field");
            field = el;
            readField(true);
            replace = true;
            field.classList.add("lu-keypad-active-field");
            numbers();
            // Other trusted logger buttons briefly convert kg to canonical lb.
            // Read the restored display value after those microtasks complete.
            queueMicrotask(() => {
                if (field === el && replace) { readField(); updateHeader(); }
            });
        }
        panel.hidden = false;
        document.body.classList.add("lu-keypad-open");
        layout();
    }
    function close(blur = false) {
        if (!field) return;
        const previous = field;
        field = null;
        previous.classList.remove("lu-keypad-active-field");
        panel.hidden = true;
        document.body.classList.remove("lu-keypad-open");
        root.style.removeProperty("--lu-keypad-height");
        if (blur && document.activeElement === previous) previous.blur();
        if (blur) loggerFor(previous)?.__levelUpFlushWorkoutDraft?.();
    }
    function write(next) {
        buffer = next;
        replace = false;
        // Number inputs cannot display a trailing decimal; retain it in the keypad
        // buffer and header while committing only the valid numeric portion.
        const numeric = next === "" ? "" : kind() === "cardio-distance"
            ? String(Number(next)) + " " + selectedDistanceUnit : String(Number(next));
        if (field.value !== numeric) {
            writing = true;
            field.value = numeric;
            field.dispatchEvent(new Event("input", { bubbles: true }));
            writing = false;
        }
        updateHeader();
    }
    function nextField() {
        const row = field.closest(ROW);
        const card = field.closest(".session-exercise-card");
        if (isCardioKind(kind())) {
            const fields = [...(card?.querySelectorAll(SELECTOR) || [])].filter(visible);
            const next = fields[fields.indexOf(field) + 1];
            if (!next) { close(true); return; }
            prepare(next); next.focus({ preventScroll: true }); open(next);
            return;
        }
        const within = [...(row?.querySelectorAll(SELECTOR) || [])].filter(visible);
        const after = within.slice(within.indexOf(field) + 1)[0];
        const rows = [...(card?.querySelectorAll(ROW) || [])];
        const following = rows.slice(rows.indexOf(row) + 1).filter(r => !r.classList.contains("completed"))
            .flatMap(r => [...r.querySelectorAll(SELECTOR)]).find(visible);
        const next = after || following;
        if (!next) { close(true); return; }
        prepare(next);
        next.focus({ preventScroll: true });
        open(next);
    }
    function showChoices(type) {
        screen = type;
        grid.hidden = true;
        choices.hidden = false;
        if (type === "rir") {
            const selected = currentRir();
            choices.innerHTML = `<div class="lu-keypad-choice-head"><div class="lu-keypad-choice-title"><strong>Reps in reserve</strong><button type="button" class="lu-keypad-info" data-lu-key="rir-info" aria-label="What is RIR?" title="What is RIR?"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg></button></div><button type="button" data-lu-key="back">Back</button></div>
                <p>Optional · How many good-form reps were left?</p>
                <div class="set-rir-options">${[0,1,2,3,4].map(n => `<button type="button" data-lu-key="rir-${n}" data-rir-tone="${n}" aria-pressed="${selected === n}" class="${selected === n ? "selected" : ""}">${n === 4 ? "4+" : n}</button>`).join("")}</div>
                <button type="button" data-lu-key="clear-rir"${selected === null ? " disabled" : ""}>Clear RIR</button>`;
        } else if (type === "rir-info") {
            choices.innerHTML = `<div class="lu-keypad-choice-head"><strong>What is RIR?</strong><button type="button" data-lu-key="rir-info-back">Back</button></div>
                <div class="lu-keypad-rir-help"><p><strong>RIR (reps in reserve)</strong> is your estimate of how many more reps you could have completed with good form at the end of a set.</p><p><strong>0 RIR:</strong> no more good-form reps left. <strong>2 RIR:</strong> you could have done about two more reps.</p><p>Logging RIR is completely optional. You can leave it blank and still complete your set.</p></div>`;
        } else if (type === "distance") {
            choices.innerHTML = `<div class="lu-keypad-choice-head"><strong>Distance unit</strong><button type="button" data-lu-key="back">Back</button></div><p>Choose the unit for the entered number.</p><div class="lu-keypad-increments lu-keypad-distance-units">${["m","km","mi"].map(u => `<button type="button" data-lu-key="distance-${u}" aria-pressed="${selectedDistanceUnit === u}">${u}</button>`).join("")}</div><button type="button" data-lu-key="distance-text">Use text keyboard</button>`;
        } else {
            choices.innerHTML = `<div class="lu-keypad-choice-head"><strong>Weight increment · ${unit()}</strong><button type="button" data-lu-key="back">Back</button></div><div class="lu-keypad-increments">${presets().map(n => `<button type="button" data-lu-key="step-${n}" aria-pressed="${step() === n}">${n}</button>`).join("")}</div>`;
        }
        updateHeader();
        layout();
    }
    panel.addEventListener("pointerdown", event => {
        if (event.target.closest("button")) event.preventDefault();
    });
    panel.addEventListener("mousedown", event => {
        if (event.target.closest("button")) event.preventDefault();
    });
    panel.addEventListener("click", event => {
        // RIR help and Back replace the choice DOM during this click. Stop
        // propagation before the old target gets detached and is mistaken for
        // an outside tap by the logger.
        event.stopPropagation();
        const key = event.target.closest("[data-lu-key]")?.dataset.luKey;
        if (!key || !visible(field)) return;
        if (key === "collapse") { close(true); return; }
        if (key === "next") { nextField(); return; }
        if (key === "rir") { if (rowForRir()) showChoices("rir"); return; }
        if (key === "step") {
            if (kind() === "weight") showChoices("step");
            else if (kind() === "cardio-distance") showChoices("distance");
            return;
        }
        if (key === "distance-text" && kind() === "cardio-distance") {
            const target = field;
            close(true);
            manualDistance.add(target);
            target.setAttribute("inputmode", "text");
            target.focus({ preventScroll: true });
            return;
        }
        if (/^distance-(m|km|mi)$/.test(key) && kind() === "cardio-distance") {
            selectedDistanceUnit = key.slice(9);
            if (buffer) write(buffer);
            numbers(); layout(); return;
        }
        if (key === "rir-info") { if (rowForRir()) showChoices("rir-info"); return; }
        if (key === "rir-info-back") { if (rowForRir()) showChoices("rir"); return; }
        if (key === "back") { numbers(); layout(); return; }
        if (key === "clear-rir" || /^rir-[0-4]$/.test(key)) {
            rowForRir()?.row.dispatchEvent(new CustomEvent("levelup:keypad-set-rir", { bubbles:true, detail:{value:key === "clear-rir" ? null : Number(key.slice(4))}}));
            numbers();
            return;
        }
        if (key.startsWith("step-")) {
            const value = Number(key.slice(5));
            if (presets().includes(value)) {
                try { localStorage.setItem("level_up_keypad_step_" + unit(), String(value)); } catch {}
            }
            numbers();
            return;
        }
        if (key === "plus" || key === "minus") {
            const min = field.min === "" ? 0 : Math.max(0, Number(field.min));
            const max = field.max === "" ? 999999 : Number(field.max);
            const placeholder = kind() === "cardio-distance" ? parseCardioDistance(field.placeholder)?.amount || "" : field.placeholder;
            write(adjustBuffer(buffer || (/^\d+(\.\d+)?$/.test(placeholder) ? placeholder : "0"), step() * (key === "plus" ? 1 : -1), min, max));
        } else write(editBuffer(buffer,key,kind(),replace));
    });
    // The actual workout field retains focus, preserving trusted set-completion
    // focus transfers and the existing draft, unit and timer handlers.
    let completionTap = null;
    let fieldTap = null;
    function activateField(el) {
        if (!visible(el)) return;
        prepare(el);
        if (document.activeElement !== el) el.focus({ preventScroll:true });
        open(el);
    }
    function nearTap(tap, event) {
        return Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= 10;
    }
    document.addEventListener("pointerdown", event => {
        prepare(event.target);
        completionTap = null;
        fieldTap = null;
        if (event.isPrimary !== false && event.button === 0 && visible(event.target)) {
            // Suppress WebKit's early native focus. Opening the custom keypad
            // during pointerdown/focusin changes the scroll area before the
            // original touch is released and can turn it into an outside tap.
            fieldTap = { input:event.target, id:event.pointerId, x:event.clientX, y:event.clientY, released:false, activated:false };
            if (event.cancelable) event.preventDefault();
            return;
        }
        const button = event.target.closest?.(".complete-warmup-btn,.drop-set-complete,.complete-set-btn");
        const row = button?.closest(ROW);
        // The custom keypad can stay open even when the user completes a row
        // other than the focused one in the same exercise. Never advance on undo.
        if (field && row && field.closest(".session-exercise-card") === row.closest(".session-exercise-card") && !row.classList.contains("completed")) {
            completionTap = { row, previous: field };
            event.preventDefault();
        }
    }, true);
    document.addEventListener("pointermove", event => {
        if (fieldTap?.id === event.pointerId && !fieldTap.released && !nearTap(fieldTap,event)) fieldTap = null;
    }, {capture:true,passive:true});
    document.addEventListener("pointercancel", event => {
        if (fieldTap?.id === event.pointerId) fieldTap = null;
    }, true);
    document.addEventListener("pointerup", event => {
        const tap = fieldTap;
        if (!tap || tap.id !== event.pointerId) return;
        if (!nearTap(tap,event) || !visible(tap.input)) { fieldTap = null; return; }
        tap.released = true;
        // Normal clicks open in capture after the hit-test is settled. If
        // WebKit suppresses its follow-up click, release still opens the
        // custom keypad on the very first tap (not on a scroll gesture).
        requestAnimationFrame(() => {
            if (fieldTap !== tap || tap.activated) return;
            tap.activated = true;
            activateField(tap.input);
        });
    }, true);
    document.addEventListener("click", event => {
        if (event.composedPath().includes(panel)) return;
        const tap = fieldTap;
        if (tap?.released && event.detail > 0 && nearTap(tap,event)) {
            fieldTap = null;
            // A delayed synthetic click may hit a different element after
            // the release fallback changed layout. It still belongs to the
            // input the user tapped, never to a checkmark or outside area.
            if (event.target !== tap.input) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
            if (!tap.activated) activateField(tap.input);
            return;
        }
        if (eligible(event.target)) {
            fieldTap = null;
            activateField(event.target);
        }
    }, true);
    document.addEventListener("mousedown", event => {
        if (fieldTap?.input === event.target) event.preventDefault();
        if (completionTap?.row.contains(event.target) && event.target.closest(".complete-warmup-btn,.drop-set-complete,.complete-set-btn")) event.preventDefault();
    }, true);
    document.addEventListener("focusin", event => {
        if (eligible(event.target)) {
            prepare(event.target);
            if (fieldTap?.input === event.target && !fieldTap.activated) return;
            open(event.target);
        } else if (!panel.contains(event.target)) close();
    });
    document.addEventListener("focusout", event => {
        if (manualDistance.delete(event.target)) prepare(event.target);
    });
    document.addEventListener("input", event => {
        if (event.target === field && !writing) {
            readField(); replace = false; updateHeader();
        }
    });
    document.addEventListener("click", event => {
        if (event.composedPath().includes(panel)) return;
        const focused = field;
        if (focused) queueMicrotask(() => {
            if (field === focused && !buffer.endsWith(".")) { readField(); updateHeader(); }
        });
        if (completionTap?.row.contains(event.target) && event.target.closest(".complete-warmup-btn,.drop-set-complete,.complete-set-btn")) {
            const { row: completed, previous } = completionTap;
            completionTap = null;
            queueMicrotask(() => {
                if (!field || !completed.classList.contains("completed")) return;
                // The original logger may already have handed focus to the next
                // set. Otherwise advance from the row actually checked off.
                if (field === previous || completed.contains(field)) {
                    const rows = [...(completed.closest(".session-exercise-card")?.querySelectorAll(ROW) || [])];
                    const next = rows.slice(rows.indexOf(completed) + 1).filter(row => !row.classList.contains("completed"))
                        .flatMap(row => [...row.querySelectorAll(SELECTOR)]).find(visible);
                    loggerFor(completed)?.__levelUpCancelSetScrollRestore?.();
                    if (!next) { close(true); return; }
                    prepare(next); next.focus({ preventScroll:true }); open(next);
                }
                const target = field;
                const reveal = () => { if (field === target) layout(); };
                reveal(); requestAnimationFrame(reveal);
                // Rest timer DOM may appear just after completion.
                setTimeout(reveal, 140);
            });
            return;
        }
        if (eligible(event.target)) return; // handled in capture, including drop-set fields
        if (!field) return;
        if (event.target.closest(".drop-set-menu-trigger,.drop-set-menu") || !loggerFor(event.target) && !event.target.closest("#level-up-rest-alarm-banner")) close(true);
    });
    document.addEventListener("keydown", event => {
        if (!field || event.key !== "Escape") return;
        event.preventDefault(); event.stopImmediatePropagation(); close(true);
    }, true);
    const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) if (!panel.contains(node)) prepareTree(node);
        if (field && !visible(field)) close();
    });
    observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:["hidden","data-exercise-collapsed"] });
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(layout).observe(panel);
    window.addEventListener("resize", layout);
    root.dataset.levelupLoggerKeypadReady = "1";
    prepareTree(document.body);
}
if (typeof document !== "undefined") {
    if (document.body) install();
    else document.addEventListener("DOMContentLoaded", install, { once:true });
}
