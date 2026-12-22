import "../analytics/product-state.js?v=platform-analytics-1";

export const APPEARANCE_STORAGE_KEY = "level_up_appearance_settings";

export const APPEARANCE_THEMES = [
    { id: "elevate-dark", name: "Elevate Dark", description: "Near-black · Silver · Electric blue", mode: "dark" },
    { id: "elevate-light", name: "Elevate Light", description: "White · Electric blue", mode: "light" }
];

const THEME_IDS = new Set(APPEARANCE_THEMES.map(theme => theme.id));
const THEME_COLORS = {
    "level-up": "#09090b",
    obsidian: "#000000",
    arctic: "#f3f7fc",
    pure: "#f4f4f2",
    ocean: "#edf8ff",
    midnight: "#050b17",
    slate: "#0d1117",
    elevate: "#101114",
    "elevate-light": "#ffffff",
    "elevate-dark": "#0b0b0d",
    pulse: "#120912"
};

export const SYSTEM_DAY_START_HOUR = 7;
export const SYSTEM_NIGHT_START_HOUR = 19;

let clockTimer = 0;
let clockListenersBound = false;

export function normalizeAppearanceTheme(theme) {
    if (THEME_IDS.has(theme)) return theme;
    if (theme === "system") return getSystemTheme();
    return ["arctic", "pure", "ocean"].includes(theme) ? "elevate-light" : "elevate-dark";
}

export function getAppearanceTheme() {
    try {
        const parsed = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || "null");
        const theme = String(parsed?.theme || parsed || "level-up");
        return normalizeAppearanceTheme(theme);
    } catch {
        return "elevate-dark";
    }
}

export function resolveAppearanceTheme(theme = getAppearanceTheme()) {
    return normalizeAppearanceTheme(theme);
}

export function applyAppearanceTheme(theme, { persist = true, announce = true } = {}) {
    const selected = normalizeAppearanceTheme(theme);
    if (persist) {
        try {
            localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: selected }));
        } catch {
            // Keep the visual change working when browser storage is unavailable.
        }
    }
    const effective = resolveAppearanceTheme(selected);
    const mode = APPEARANCE_THEMES.find(item => item.id === effective)?.mode || "dark";
    const root = document.documentElement;
    root.dataset.themePreference = selected;
    root.dataset.theme = effective;
    root.dataset.themeMode = mode;
    root.style.colorScheme = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[effective] || THEME_COLORS["level-up"]);
    if (announce) {
        window.dispatchEvent(new CustomEvent("levelup:appearance-change", { detail: { theme: selected, effective, mode } }));
        requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    }
    return { theme: selected, effective, mode };
}

export function initializeAppearanceTheme() {
    applyAppearanceTheme(getAppearanceTheme(), { persist: true, announce: false });
    scheduleClockRefresh();
    if (clockListenersBound) return;
    document.addEventListener("visibilitychange", handleAppResume);
    window.addEventListener("focus", handleAppResume);
    window.addEventListener("pageshow", handleAppResume);
    clockListenersBound = true;
}

export function resolveSystemThemeForHour(hour) {
    const localHour = Number(hour);
    return localHour >= SYSTEM_DAY_START_HOUR && localHour < SYSTEM_NIGHT_START_HOUR ? "elevate-light" : "elevate-dark";
}

function getSystemTheme(now = new Date()) {
    return resolveSystemThemeForHour(now.getHours());
}

function millisecondsUntilBoundary(now = new Date()) {
    const next = new Date(now);
    const hour = now.getHours();
    if (hour < SYSTEM_DAY_START_HOUR) {
        next.setHours(SYSTEM_DAY_START_HOUR, 0, 0, 0);
    } else if (hour < SYSTEM_NIGHT_START_HOUR) {
        next.setHours(SYSTEM_NIGHT_START_HOUR, 0, 0, 0);
    } else {
        next.setDate(next.getDate() + 1);
        next.setHours(SYSTEM_DAY_START_HOUR, 0, 0, 0);
    }
    return Math.max(1000, next.getTime() - now.getTime() + 1000);
}

function scheduleClockRefresh() {
    if (clockTimer) window.clearTimeout(clockTimer);
    clockTimer = window.setTimeout(handleSystemClockChange, millisecondsUntilBoundary());
}

function handleSystemClockChange() {
    if (getAppearanceTheme() === "system") applyAppearanceTheme("system", { persist: false });
    scheduleClockRefresh();
}

function handleAppResume() {
    if (document.visibilityState === "hidden") return;
    handleSystemClockChange();
}

initializeAppearanceTheme();
