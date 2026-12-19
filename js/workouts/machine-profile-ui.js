import { getExerciseById } from "./exercise-library.js?v=exercise-library-catalogue-2";
import {
    DEFAULT_EQUIPMENT_PROFILE,
    deleteEquipmentProfile,
    getEquipmentProfile,
    getEquipmentProfiles,
    rememberEquipmentProfile,
    saveEquipmentProfile,
    supportsEquipmentProfiles
} from "./equipment-profiles.js?v=machine-profile-sheet-1";

const machineProfileStyles = document.createElement("link");
machineProfileStyles.rel = "stylesheet";
machineProfileStyles.href = new URL(
    "../../css/machine-profile.css?v=machine-profile-sheet-ios-1",
    import.meta.url
).href;
if (!document.querySelector('link[href*="machine-profile.css"]')) {
    document.head.append(machineProfileStyles);
}

const machineProfileIosFixStyles = document.createElement("link");
machineProfileIosFixStyles.rel = "stylesheet";
machineProfileIosFixStyles.href = new URL(
    "../../css/machine-profile-ios-fix.css?v=machine-profile-ios-fix-1",
    import.meta.url
).href;
if (!document.querySelector('link[href*="machine-profile-ios-fix.css"]')) {
    document.head.append(machineProfileIosFixStyles);
}

let activeSheet = null;


function scan(root = document) {
    const logger =
        root.id === "workout-session-logger"
            ? root
            : root.querySelector?.("#workout-session-logger") ||
                document.getElementById("workout-session-logger");
    if (!logger) return;

    logger
        .querySelectorAll('.session-exercise-card[data-tracking-type="reps"]')
        .forEach(card => addMachineButton(logger, card));
}


function addMachineButton(logger, card) {
    const exerciseId = card.dataset.exerciseId;
    const exercise = getExerciseById(exerciseId);
    if (!supportsEquipmentProfiles(exercise)) return;

    // The machine selector belongs to the action group, never alongside the
    // guide thumbnail. Moving it relative to the thumbnail made the observer
    // alternate between the two parents on every animation frame.
    const actions = card.querySelector(".compact-exercise-actions");
    if (!actions) return;
    let button = card.querySelector(".logger-machine-profile-btn");
    if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "logger-form-guide-btn logger-machine-profile-btn";
        button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V3h16v18M2 21h20M12 3v5"/><rect x="8" y="8" width="8" height="3" rx=".7"/><rect x="8" y="11" width="8" height="3" rx=".7"/><rect x="8" y="14" width="8" height="3" rx=".7"/><rect x="8" y="17" width="8" height="3" rx=".7"/><path d="M12 12.5h6"/><circle cx="18.5" cy="12.5" r=".65"/></svg>';
        button.addEventListener("click", () => openMachineSheet(logger, card));
    }

    const profile = getEquipmentProfile(
        exerciseId,
        card.dataset.equipmentProfileId || "default"
    );
    button.classList.toggle("has-machine-profile", profile.id !== "default");
    const label = profile.id === "default"
        ? `Identify the machine used for ${exercise?.name || "this exercise"}`
        : `Machine: ${profile.name}. Tap to change.`;
    if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);
    if (button.title !== profile.name) button.title = profile.name;

    if (button.parentElement !== actions) actions.prepend(button);
}


function openMachineSheet(logger, card) {
    activeSheet?.remove();
    const exerciseId = card.dataset.exerciseId;
    const exerciseIndex = Number(card.dataset.exerciseIndex);
    const exercise = getExerciseById(exerciseId);
    const profiles = getEquipmentProfiles(exerciseId);
    const selectedId = card.dataset.equipmentProfileId || "default";
    let editingId = selectedId === "default" ? "" : selectedId;

    const sheet = document.createElement("section");
    sheet.className = "machine-profile-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", "machine-profile-title");
    sheet.innerHTML = `
        <button class="machine-profile-backdrop" type="button" aria-label="Close machine profile"></button>
        <div class="machine-profile-panel">
            <div class="machine-profile-handle"></div>
            <header>
                <div>
                    <span class="eyebrow">EQUIPMENT PROFILE</span>
                    <h2 id="machine-profile-title">Which machine is this?</h2>
                    <p>${escapeHtml(exercise?.name || "Exercise")}</p>
                </div>
                <button class="machine-profile-close" type="button" aria-label="Close">×</button>
            </header>

            <div class="machine-profile-explanation">
                <strong>Why Level Up asks</strong>
                <p>Two machines can show the same weight but feel different because of pulley ratios, cable routing, friction and lever arms. Identifying the machine keeps your previous sets, estimated 1RM, PRs and progression suggestions comparable.</p>
            </div>

            ${profiles.length > 1 ? `
                <section class="machine-profile-saved">
                    <div class="machine-profile-section-heading"><strong>Saved for this exercise</strong><button data-new-machine type="button">+ New</button></div>
                    <div class="machine-profile-chips">
                        ${profiles.filter(profile => profile.id !== "default").map(profile => `
                            <button type="button" data-saved-profile="${escapeHtml(profile.id)}" aria-pressed="${profile.id === selectedId}">${escapeHtml(profile.name)}</button>
                        `).join("")}
                    </div>
                </section>
            ` : ""}

            <form class="machine-profile-form">
                <label class="machine-profile-field machine-profile-location-field">
                    <span>Which gym or location is it at? <small>Optional</small></span>
                    <input name="gymName" type="text" maxlength="80" autocomplete="organization" autocapitalize="words" enterkeyhint="next" placeholder="e.g. GoodLife Penhorn">
                    <input name="gymAddress" type="text" maxlength="120" placeholder="Address (optional)">
                </label>

                <div class="machine-profile-two-column">
                    <label class="machine-profile-field">
                        <span>Who made it? <small>Optional</small></span>
                        <input name="brand" type="text" maxlength="50" list="machine-brand-options" placeholder="Life Fitness, Matrix…">
                    </label>
                    <label class="machine-profile-field">
                        <span>Model or product line? <small>Optional</small></span>
                        <input name="model" type="text" maxlength="60" placeholder="Insignia, Axiom…">
                    </label>
                </div>

                <label class="machine-profile-field">
                    <span>Where in the gym is it? <small>Optional</small></span>
                    <input name="area" type="text" maxlength="80" placeholder="Upstairs cable area, back wall…">
                </label>

                <label class="machine-profile-field">
                    <span>What is it near? <small>Optional</small></span>
                    <input name="landmark" type="text" maxlength="100" placeholder="Next to the squat racks">
                </label>

                <label class="machine-profile-field">
                    <span>How can you recognize this specific machine? <small>Optional</small></span>
                    <input name="identifier" type="text" maxlength="100" placeholder="Left cable tower, black handles, #2…">
                </label>

                <label class="machine-profile-field">
                    <span>Any setup details to remember? <small>Optional</small></span>
                    <textarea name="setupNotes" maxlength="240" placeholder="Seat 4, pulley at shoulder height, attachment used…"></textarea>
                </label>

                <label class="machine-profile-field">
                    <span>Short label <small>Optional</small></span>
                    <input name="label" type="text" maxlength="50" placeholder="Automatically created if blank">
                </label>

                <datalist id="machine-brand-options">
                    <option value="Life Fitness"><option value="Matrix"><option value="Technogym"><option value="Precor"><option value="Hammer Strength"><option value="Nautilus"><option value="Cybex"><option value="Inspire"><option value="Hoist">
                </datalist>

                <p class="machine-profile-message" aria-live="polite"></p>
                <div class="machine-profile-actions">
                    <button class="secondary-btn" data-default-machine type="button">Use default</button>
                    <button class="primary-btn" type="submit">Save machine</button>
                </div>
                <button class="machine-profile-delete" data-delete-machine type="button" ${editingId ? "" : "hidden"}>Delete this machine profile</button>
            </form>
        </div>`;

    document.body.appendChild(sheet);
    activeSheet = sheet;
    document.body.classList.add("machine-profile-open");

    const form = sheet.querySelector(".machine-profile-form");
    const gymInput = form.elements.gymName;

    const close = () => {
        sheet.remove();
        if (activeSheet === sheet) activeSheet = null;
        document.body.classList.remove("machine-profile-open");
    };

    const fillProfile = profile => {
        editingId = profile?.id === "default" ? "" : profile?.id || "";
        ["gymName", "gymAddress", "brand", "model", "area", "landmark", "identifier", "setupNotes", "label"].forEach(name => {
            form.elements[name].value = profile?.[name] || "";
        });
        sheet.querySelector("[data-delete-machine]").hidden = !editingId;
        sheet.querySelectorAll("[data-saved-profile]").forEach(button =>
            button.setAttribute("aria-pressed", String(button.dataset.savedProfile === editingId))
        );
    };

    const selectProfile = profile => {
        rememberEquipmentProfile(exerciseId, profile.id);
        logger.dispatchEvent(new CustomEvent("levelup:equipment-profile-selected", {
            detail: { exerciseIndex, profile }
        }));
        close();
    };

    fillProfile(getEquipmentProfile(exerciseId, selectedId));

    sheet.querySelectorAll("[data-saved-profile]").forEach(button => {
        button.addEventListener("click", () =>
            fillProfile(getEquipmentProfile(exerciseId, button.dataset.savedProfile))
        );
    });
    sheet.querySelector("[data-new-machine]")?.addEventListener("click", () => fillProfile(null));
    sheet.querySelector("[data-default-machine]").addEventListener("click", () =>
        selectProfile(rememberEquipmentProfile(exerciseId, DEFAULT_EQUIPMENT_PROFILE.id))
    );
    sheet.querySelector("[data-delete-machine]").addEventListener("click", () => {
        if (!editingId) return;
        if (!window.confirm("Delete this saved machine profile? Logged workouts will keep their existing machine label.")) return;
        deleteEquipmentProfile(exerciseId, editingId);
        selectProfile(DEFAULT_EQUIPMENT_PROFILE);
    });
    form.addEventListener("submit", event => {
        event.preventDefault();
        const profile = saveEquipmentProfile(exerciseId, {
            id: editingId,
            gymName: form.elements.gymName.value,
            gymAddress: form.elements.gymAddress.value,
            brand: form.elements.brand.value,
            model: form.elements.model.value,
            area: form.elements.area.value,
            landmark: form.elements.landmark.value,
            identifier: form.elements.identifier.value,
            setupNotes: form.elements.setupNotes.value,
            label: form.elements.label.value
        });
        selectProfile(profile);
    });
    sheet.querySelector(".machine-profile-backdrop").addEventListener("click", close);
    sheet.querySelector(".machine-profile-close").addEventListener("click", close);
    window.setTimeout(() => gymInput.focus(), 60);
}


function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


let scanQueued = false;
const observer = new MutationObserver(mutations => {
    const loggerChanged = mutations.some(mutation =>
        [...mutation.addedNodes].some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (
                node.matches?.("#workout-session-logger, .session-exercise-card, .compact-exercise-actions") ||
                node.querySelector?.("#workout-session-logger, .session-exercise-card, .compact-exercise-actions")
            )
        )
    );
    if (!loggerChanged || scanQueued) return;
    scanQueued = true;
    window.requestAnimationFrame(() => {
        scanQueued = false;
        scan();
    });
});

// Active workouts are mounted in #levelup-workout-mode directly under body,
// while saved-workout editing remains inside #content. Observe both surfaces
// through body, but the callback above ignores unrelated sheet mutations.
observer.observe(document.body, {
    childList: true,
    subtree: true
});

scan();
