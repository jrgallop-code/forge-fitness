// Coalesce decoration into one animation frame. Release the latch before
// running callbacks so mutations arriving during a flush cannot be lost.
let framePending = false;
const pending = new Set();

export function scheduleIconDecoration(callback) {
    pending.add(callback);
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
        framePending = false;
        const callbacks = [...pending];
        pending.clear();
        for (const decorate of callbacks) {
            try { decorate(); }
            catch (error) { console.error("Icon decoration failed:", error); }
        }
    });
}
