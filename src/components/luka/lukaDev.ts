/**
 * Dev-only review toggles (prototype): preview the platform Luka button states, the signed-in role, the mode switch, the report icon and Share.
 * Shown in dev builds, or on any build with ?lukaDev in the URL (kept for the session once seen).
 */
export type LukaButtonPreview = "live" | "off" | "on" | "working" | "attention";
export type LukaRole = "super-admin" | "user";
export type LukaModeSwitch = "a" | "b";
export type LukaReportIcon = "flag" | "message" | "circle";
export type LukaShare = "on" | "off";
type DevState = { button: LukaButtonPreview; role: LukaRole; mode: LukaModeSwitch; report: LukaReportIcon; share: LukaShare };

const KEY = "luka-dev-v1";
const FLAG = "luka-dev-on";
const listeners = new Set<(s: DevState) => void>();
let state: DevState = (() => {
  try { return { button: "live", role: "super-admin", mode: "a", report: "flag", share: "on", ...JSON.parse(sessionStorage.getItem(KEY) || "{}") }; } catch { return { button: "live", role: "super-admin", mode: "a", report: "flag", share: "on" }; }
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
