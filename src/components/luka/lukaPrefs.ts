/** Luka's General settings (demo: kept in localStorage, no API). */
export type LukaPrefs = {
  /** How Luka opens: "side" = default window, "full" = expanded */
  size: "side" | "full";
  /** Which mode Luka opens in */
  mode: "threads" | "workspace";
  /** Inside an engagement, set the engagement picker to it automatically */
  autoFilter: boolean;
};

const KEY = "luka-prefs-v1";
/** Luka's remembered window state (see AskLukaOverlay) */
const LAST_KEY = "luka-last-v1";
const DEFAULTS: LukaPrefs = { size: "side", mode: "threads", autoFilter: true };
const listeners = new Set<(p: LukaPrefs) => void>();

export const getLukaPrefs = (): LukaPrefs => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    return { ...DEFAULTS, ...(raw && typeof raw === "object" ? raw : {}) };
  } catch {
    return DEFAULTS;
  }
};

export const setLukaPrefs = (patch: Partial<LukaPrefs>) => {
  const next = { ...getLukaPrefs(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    // A new default size or mode replaces the remembered window state, so the next open uses it
    if ("size" in patch || "mode" in patch) {
      const last = JSON.parse(localStorage.getItem(LAST_KEY) || "null") || {};
      localStorage.setItem(LAST_KEY, JSON.stringify({ ...last, expanded: next.mode === "workspace" || next.size === "full", tab: next.mode }));
    }
  } catch { /* ignore */ }
  listeners.forEach((fn) => fn(next));
};

export const subscribeLukaPrefs = (fn: (p: LukaPrefs) => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};
