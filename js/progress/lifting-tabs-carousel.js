const STRIP_SELECTOR = ".training-progress-tabs";
const TAB_SELECTOR = ".training-progress-tab";

function centerTab(tab, behavior = "smooth") {
    const strip = tab?.closest(STRIP_SELECTOR);
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;

    const desiredLeft = tab.offsetLeft - ((strip.clientWidth - tab.offsetWidth) / 2);
    const maxLeft = Math.max(0, strip.scrollWidth - strip.clientWidth);

    strip.scrollTo({
        left: Math.max(0, Math.min(maxLeft, desiredLeft)),
        behavior
    });
}

function centerActiveTab(behavior = "auto") {
    const strip = document.querySelector(STRIP_SELECTOR);
    centerTab(strip?.querySelector(`${TAB_SELECTOR}.active`), behavior);
}

document.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const tab = target.closest(`${STRIP_SELECTOR} ${TAB_SELECTOR}`);
    if (tab) {
        requestAnimationFrame(() => centerTab(tab));
        return;
    }

    if (target.closest("#lifting-tab")) {
        requestAnimationFrame(() => requestAnimationFrame(() => centerActiveTab()));
    }
});

window.addEventListener("resize", () => centerActiveTab(), { passive: true });

const progressCategoryButtons = {lifting:"lifting-tab",weight:"weight-tab",nutrition:"nutrition-progress-tab",photo:"photo-log-tab",cardio:"cardio-progress-tab",steps:"steps-progress-tab"};
document.addEventListener("change", event => {
    const selector=event.target.closest?.("[data-progress-category]");
    if (!selector) return;
    const strip=selector.closest(".progress-tabs");
    const button=[...strip.querySelectorAll(".progress-tab")].find(tab=>tab.dataset.progressDestinationTab===selector.value||tab.id===progressCategoryButtons[selector.value]);
    button?.click();
});
document.addEventListener("levelup:progress-tab-selected", event => {
    const selector=event.target.querySelector?.("[data-progress-category]");
    if(selector) selector.value=event.detail.name;
});

/* The selects remain the authoritative inputs for routing and chart updates.
   These presentation-only buttons open a theme-aware modal instead of the
   platform picker. No changes to values, availability or entitlements. */
const progressChoiceSelector = "[data-progress-category], [data-exercise-metric-select], [data-exercise-range-select], [data-lifting-range-select], [data-strength-range]";
const progressChoiceTriggers = new WeakMap();
const progressCheckMark = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const progressChevron = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function syncProgressChoice(select) {
    const trigger = progressChoiceTriggers.get(select);
    if (!trigger) return;
    const option = select.selectedOptions[0];
    const name = option?.textContent?.trim() || select.getAttribute("aria-label");
    trigger.querySelector(".progress-choice-value").textContent = name;
    trigger.setAttribute("aria-label", select.getAttribute("aria-label") + ": " + name);
    trigger.disabled = select.disabled;
}
function openProgressChoice(select, trigger) {
    if (!select.isConnected || !trigger.isConnected || document.querySelector(".progress-choice-sheet[open]")) return;
    const dialog = document.createElement("dialog");
    if (typeof dialog.showModal !== "function") return;
    const isCategory = select.hasAttribute("data-progress-category");
    dialog.className = "progress-choice-sheet";
    dialog.setAttribute("aria-labelledby", "progress-choice-title");
    dialog.innerHTML = '<button type="button" class="progress-choice-handle" aria-label="Dismiss options"><span></span></button><header class="progress-choice-heading"><h3 id="progress-choice-title"></h3><button type="button" class="progress-choice-close" aria-label="Close options">×</button></header><div class="progress-choice-options"></div>';
    dialog.querySelector("h3").textContent = isCategory ? "Progress category" : select.matches("[data-exercise-range-select],[data-lifting-range-select],[data-strength-range]") ? "Chart timeframe" : "Chart metric";
    const list = dialog.querySelector(".progress-choice-options");
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", isCategory ? "Progress categories" : select.matches("[data-exercise-range-select],[data-lifting-range-select],[data-strength-range]") ? "Chart timeframes" : "Exercise metrics");
    let selectedRow;
    for (const option of select.options) {
        if (option.hidden) continue;
        const row = document.createElement("button");
        row.type = "button";
        row.className = "progress-choice-row";
        row.dataset.progressChoice = option.value;
        row.disabled = option.disabled;
        row.setAttribute("aria-pressed", String(option.selected));
        const label = document.createElement("span");
        label.textContent = option.textContent.trim();
        row.append(label);
        if (option.selected) {
            row.insertAdjacentHTML("beforeend", progressCheckMark);
            selectedRow = row;
        }
        row.addEventListener("click", () => {
            const changed = select.value !== option.value;
            dialog.close();
            if (changed && select.isConnected) {
                select.value = option.value;
                select.dispatchEvent(new Event("change", { bubbles: true }));
                syncProgressChoice(select);
            }
        });
        list.append(row);
    }
    dialog.querySelector(".progress-choice-close").addEventListener("click", () => dialog.close());
    const handle = dialog.querySelector(".progress-choice-handle");
    handle.addEventListener("click", () => dialog.close());
    let dragStart = null;
    handle.addEventListener("pointerdown", event => {dragStart = event.clientY;handle.setPointerCapture?.(event.pointerId);});
    handle.addEventListener("pointerup", event => {if (dragStart !== null && event.clientY-dragStart > 45) dialog.close();dragStart=null;});
    handle.addEventListener("pointercancel", () => {dragStart=null;});
    dialog.addEventListener("click", event => {if (event.target === dialog) dialog.close();});
    dialog.addEventListener("close", () => {
        dialog.remove();
        trigger.setAttribute("aria-expanded", "false");
        if (trigger.isConnected) trigger.focus({preventScroll:true});
    }, {once:true});
    document.body.append(dialog);
    trigger.setAttribute("aria-expanded", "true");
    dialog.showModal();
    (selectedRow || list.querySelector("button:not(:disabled)") || handle).focus({preventScroll:true});
}
function enhanceProgressChoice(select) {
    if (progressChoiceTriggers.has(select) || typeof HTMLDialogElement === "undefined" || typeof HTMLDialogElement.prototype.showModal !== "function") return;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "progress-choice-trigger";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = '<span class="progress-choice-value"></span>' + progressChevron;
    const categoryLabel = select.closest(".progress-category-selector");
    (categoryLabel || select).after(trigger);
    progressChoiceTriggers.set(select, trigger);
    select.dataset.progressChoiceEnhanced = "true";
    if (categoryLabel) categoryLabel.classList.add("progress-choice-native");
    syncProgressChoice(select);
    trigger.addEventListener("click", () => openProgressChoice(select, trigger));
}
function mountProgressChoices(root) {
    if (root.matches?.(progressChoiceSelector)) enhanceProgressChoice(root);
    root.querySelectorAll?.(progressChoiceSelector).forEach(enhanceProgressChoice);
}
document.addEventListener("change", event => {
    if (event.target.matches?.(progressChoiceSelector)) syncProgressChoice(event.target);
});
document.addEventListener("progress:selector-sync", event => {
    if (event.target.matches?.(progressChoiceSelector)) syncProgressChoice(event.target);
});
document.addEventListener("levelup:progress-tab-selected", event => {
    const select = event.target.querySelector?.("[data-progress-category]");
    if (select) syncProgressChoice(select);
});
const progressChoiceContent = document.getElementById("content");
if (progressChoiceContent) {
    mountProgressChoices(progressChoiceContent);
    new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) {
            if (node.nodeType !== 1 || node.matches?.(".progress-choice-trigger")) continue;
            mountProgressChoices(node);
        }
        const openSheet = document.querySelector(".progress-choice-sheet:not(.ep-options-sheet)[open]");
        if (openSheet && !progressChoiceContent.querySelector(".progress-choice-trigger[aria-expanded=true]")) openSheet.close();
    }).observe(progressChoiceContent, {childList:true, subtree:true});
}
