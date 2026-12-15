/**
 * Dev-only review toggles (prototype): preview the platform Luka button states, the signed-in role, the mode switch, the report icon and Share.
 * Shown in dev builds, or on any build with ?lukaDev in the URL (kept for the session once seen).
 */
export type LukaButtonPreview = "live" | "off" | "on" | "working" | "attention";
export type LukaRole = "super-admin" | "user";
export type LukaModeSwitch = "a" | "b";
export type LukaReportIcon = "flag" | "message" | "circle";
export type LukaShare = "on" | "off";
export type LukaButtonStyle = "current" | "new";
type DevState = { button: LukaButtonPreview; role: LukaRole; mode: LukaModeSwitch; report: LukaReportIcon; share: LukaShare; btnStyle: LukaButtonStyle };

const KEY = "luka-dev-v1";
const FLAG = "luka-dev-on";
const listeners = new Set<(s: DevState) => void>();
let state: DevState = (() => {
  try { return { button: "live", role: "super-admin", mode: "a", report: "flag", share: "on", btnStyle: "new", ...JSON.parse(sessionStorage.getItem(KEY) || "{}") }; } catch { return { button: "live", role: "super-admin", mode: "a", report: "flag", share: "on", btnStyle: "new" }; }
})();

export const lukaDevEnabled = () => {
  if (import.meta.env.DEV) return true;
  try {
    if (new URLSearchParams(window.location.search).has("lukaDev")) sessionStorage.setItem(FLAG, "1");
    return sessionStorage.getItem(FLAG) === "1";
  } catch { return false; }
};
export const getLukaDev = () => state;
export const setLukaDev = (patch: Partial<DevState>) => {
  state = { ...state, ...patch };
  try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach((l) => l(state));
};
export const subscribeLukaDev = (l: (s: DevState) => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Platform top bar: the Luka button style for review. Outside dev builds it is always the new pill. */
export const lukaButtonStyle = (s: DevState = state): LukaButtonStyle => (lukaDevEnabled() ? s.btnStyle : "new");

/** One-time intro (coachmark) under the new Luka button: shown until "Try it" or "Dismiss" (demo: localStorage). */
const INTRO_KEY = "luka-intro-seen-v1";
const introListeners = new Set<(seen: boolean) => void>();
export const getLukaIntroSeen = () => { try { return localStorage.getItem(INTRO_KEY) === "1"; } catch { return true; } };
export const setLukaIntroSeen = (seen: boolean) => {
  try { if (seen) localStorage.setItem(INTRO_KEY, "1"); else localStorage.removeItem(INTRO_KEY); } catch { /* ignore */ }
  introListeners.forEach((l) => l(seen));
};
export const subscribeLukaIntro = (l: (seen: boolean) => void) => { introListeners.add(l); return () => { introListeners.delete(l); }; };
