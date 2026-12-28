import { useEffect, useState } from "react";
import { lukaDevEnabled } from "./lukaDev";

/**
 * Features hidden for now (Dec 20 feedback). The code stays in place: false = not rendered at all, true = back exactly as it was.
 * This is the one place to restore them.
 */
export const LUKA_FEATURES = {
  /** Read aloud on Luka's replies, and Settings › General › Show Read aloud */
  readAloud: false,
  /** Attach menu: "Available connectors" and its Connect rows (upload and repository always stay) */
  connectors: false,
  /** Ask Luka button: the amber needs-attention dot, and its option in the review panel */
  attentionBadge: false,
};
export type LukaFeature = keyof typeof LUKA_FEATURES;

// DEMO ONLY: the review panel's "Hidden for now" rows override the flags for the session. Ignored outside dev / ?lukaDev.
const KEY = "luka-features-demo-v1";
const listeners = new Set<() => void>();
let overrides: Partial<Record<LukaFeature, boolean>> = (() => {
  try { return JSON.parse(sessionStorage.getItem(KEY) || "{}") || {}; } catch { return {}; }
})();

export const lukaFeatureOn = (f: LukaFeature): boolean => (lukaDevEnabled() ? overrides[f] : undefined) ?? LUKA_FEATURES[f];
export const setLukaFeature = (f: LukaFeature, on: boolean) => {
  overrides = { ...overrides, [f]: on };
  try { sessionStorage.setItem(KEY, JSON.stringify(overrides)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
};
export const useLukaFeature = (f: LukaFeature): boolean => {
  const [on, setOn] = useState(() => lukaFeatureOn(f));
  useEffect(() => {
    const sync = () => setOn(lukaFeatureOn(f));
    sync();
    listeners.add(sync);
    return () => { listeners.delete(sync); };
  }, [f]);
  return on;
};
