/**
 * Dev-only review toggles (prototype): preview the platform Luka button states, the signed-in role, the mode switch and Share.
 * Shown in dev builds, or on any build with ?lukaDev in the URL (kept for the session once seen).
 */
export type LukaButtonPreview = "live" | "off" | "on" | "working" | "attention";
/** Platform roles. CMS is treated like Admin for Luka usage (to be confirmed) */
export type LukaRole = "super-admin" | "admin" | "general" | "basic" | "cms";
const ROLES: LukaRole[] = ["super-admin", "admin", "general", "basic", "cms"];
export type LukaModeSwitch = "a" | "b";
export type LukaShare = "on" | "off";
type DevState = { button: LukaButtonPreview; role: LukaRole; mode: LukaModeSwitch; share: LukaShare };

const KEY = "luka-dev-v1";
const FLAG = "luka-dev-on";
const listeners = new Set<(s: DevState) => void>();
let state: DevState = (() => {
  const base: DevState = { button: "live", role: "super-admin", mode: "a", share: "off" };
  try {
    // Share is parked: always off (the code stays; an older session's "on" is ignored)
    const s = { ...base, ...JSON.parse(sessionStorage.getItem(KEY) || "{}"), share: "off" as LukaShare };
    // An older session may hold a role that no longer exists ("user")
    return ROLES.includes(s.role) ? s : { ...s, role: "super-admin" };
  } catch { return base; }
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

/** One-time intro (coachmark) under the new Luka button: shown until "Try it" or "Dismiss" (demo: localStorage). */
const INTRO_KEY = "luka-intro-seen-v1";
const introListeners = new Set<(seen: boolean) => void>();
export const getLukaIntroSeen = () => { try { return localStorage.getItem(INTRO_KEY) === "1"; } catch { return true; } };
export const setLukaIntroSeen = (seen: boolean) => {
  try { if (seen) localStorage.setItem(INTRO_KEY, "1"); else localStorage.removeItem(INTRO_KEY); } catch { /* ignore */ }
  introListeners.forEach((l) => l(seen));
};
export const subscribeLukaIntro = (l: (seen: boolean) => void) => { introListeners.add(l); return () => { introListeners.delete(l); }; };
