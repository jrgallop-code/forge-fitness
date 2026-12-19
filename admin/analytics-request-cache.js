// In-memory only: never persist owner activity data or credentials to browser storage.
const API_URL = "https://api.leveluphypertrophy.com";
const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 32;
let ownerToken = "";
const entries = new Map();

export function clearAnalyticsCache() {
    entries.clear();
    ownerToken = "";
}

export function requestAnalytics(path, token) {
    if (!token) return Promise.reject(new Error("Owner sign-in required."));
    if (token !== ownerToken) {
        clearAnalyticsCache();
        ownerToken = token;
    }
    const now = Date.now();
    const previous = entries.get(path);
    if (previous && (previous.pending || previous.expiresAt > now)) return previous.promise;
    const entry = { pending: true, expiresAt: 0, promise: null };
    entry.promise = Promise.resolve().then(async () => {
        const response = await fetch(API_URL + path, {
            headers: { Authorization: "Bearer " + token },
            cache: "no-store"
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Analytics could not be loaded.");
        entry.pending = false;
        entry.expiresAt = Date.now() + TTL_MS;
        return data;
    }).catch(error => {
        if (entries.get(path) === entry) entries.delete(path);
        throw error;
    });
    entries.delete(path);
    entries.set(path, entry);
    while (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value);
    return entry.promise;
}
