const FIELD_SELECTOR = ".session-weight,.session-reps";

export function isSetEntryField(input, row) {
    return Boolean(input?.matches?.(FIELD_SELECTOR) && row?.contains(input) && !input.disabled && !input.readOnly);
}

// Never jump to a completed set or cross into the next exercise here.
// Exercise-level navigation remains responsible for completed exercises.
export function nextWorkingSetInput(row) {
    const card = row?.closest(".session-exercise-card[data-tracking-type='reps']");
    if (!card) return null;
    const rows = [...card.querySelectorAll(".session-set-row")];
    const index = rows.indexOf(row);
    if (index < 0) return null;
    for (const next of rows.slice(index + 1)) {
        if (next.classList.contains("completed") || next.hidden) continue;
        const fields = [...next.querySelectorAll(FIELD_SELECTOR)];
        const field = fields.find(input => !input.disabled && !input.readOnly && !input.hidden);
        if (field) return field;
    }
    return null;
}

// Native WebKit keeps the numeric keyboard open when focus is transferred
// during the original trusted tap. Deferred focus is not reliable on iOS.
export function focusNextWorkingSet(row, previousInput) {
    if (!row?.classList.contains("completed") || !isSetEntryField(previousInput, row)) return null;
    const next = nextWorkingSetInput(row);
    if (!next) return null;
    next.focus({ preventScroll: true });
    return next;
}

// Only scroll when the focused field is outside the visible portion of the
// workout shell. This avoids the old completed-row anchor fighting the keyboard.
export function revealWorkingSetField(field, mode, header, viewport = globalThis.visualViewport) {
    if (!field?.isConnected || !mode?.isConnected) return;
    const bounds = mode.getBoundingClientRect();
    const rect = field.getBoundingClientRect();
    const offsetTop = viewport?.offsetTop || 0;
    const viewportBottom = viewport ? offsetTop + viewport.height : globalThis.innerHeight;
    const top = Math.max(bounds.top, offsetTop, header?.getBoundingClientRect().bottom || 0) + 8;
    const bottom = Math.min(bounds.bottom, viewportBottom || bounds.bottom) - 12;
    if (bottom <= top) return;
    if (rect.bottom > bottom) mode.scrollTop += rect.bottom - bottom;
    else if (rect.top < top) mode.scrollTop += rect.top - top;
}
