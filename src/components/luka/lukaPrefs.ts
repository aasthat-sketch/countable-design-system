/** Luka's General settings (demo: kept in localStorage, no API). */
export type LukaPrefs = {
  /** How Luka opens: "side" = default window, "full" = expanded */
  size: "side" | "full";
  /** Which mode Luka opens in */
  mode: "threads" | "workspace";
  /** Inside an engagement, set the engagement picker to it automatically */
  autoFilter: boolean;
  /** Left panel when Luka opens (until pinned or unpinned in the session) */
  rail: "open" | "collapsed";
  /** Right (file) panel default width */
  panelWidth: "narrow" | "medium" | "wide";
  /** Open files Luka makes in the right panel automatically (stored; demo) */
  autoOpenFiles: boolean;
  /** Message box: Enter sends, or Cmd/Ctrl+Enter sends (Enter adds a line) */
  sendKey: "enter" | "mod-enter";
  /** Show suggestions after Luka replies (stored; demo) */
  suggestions: boolean;
  /** Appearance: theme (drives the platform's existing light/dark theme) */
  theme: "light" | "dark" | "system";
  /** Appearance: Luka accent, for review: current purple or the original blue-to-magenta gradient */
  accent: "purple" | "gradient";
};

const KEY = "luka-prefs-v1";
/** Luka's remembered window state (see AskLukaOverlay) */
const LAST_KEY = "luka-last-v1";
const DEFAULTS: LukaPrefs = {
  size: "side", mode: "threads", autoFilter: true,
  rail: "collapsed", panelWidth: "medium", autoOpenFiles: true, sendKey: "enter", suggestions: true,
  theme: "light", accent: "purple",
};
/** Chat share of Luka's width beside the file panel, per default width (the panel never goes under 320px) */
export const panelChatPct = (w: LukaPrefs["panelWidth"]) => (w === "narrow" ? 100 : w === "wide" ? 35 : 45);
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
    // Luka no longer remembers its window size (every open uses the default size); drop any old remembered size
    if ("size" in patch || "mode" in patch) {
      const last = JSON.parse(localStorage.getItem(LAST_KEY) || "null") || {};
      delete last.expanded; delete last.tab;
      localStorage.setItem(LAST_KEY, JSON.stringify(last));
    }
  } catch { /* ignore */ }
  listeners.forEach((fn) => fn(next));
};

export const subscribeLukaPrefs = (fn: (p: LukaPrefs) => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};
