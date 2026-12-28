import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger, LukaTip } from "@/components/luka/LukaTooltip";
import { getLukaDev, setLukaDev, subscribeLukaDev, lukaDevEnabled, setLukaIntroSeen, type LukaButtonPreview, type LukaRole, type LukaModeSwitch } from "./lukaDev";
import { setLukaFeature, useLukaFeature, type LukaFeature } from "./featureFlags";
import { LukaThemeRow } from "./demo/themeSwitch"; // DEMO ONLY: not for handover

/** Dev-only review controls (bottom left): decisions still open (theme, Threads/Workspaces switch) and previews (Ask Luka
 *  button state, role, first-time intro), and features hidden for now (featureFlags.ts). Share is parked: forced off in lukaDev.ts, so it has no row. */
// Hidden (chip) or shown (panel), remembered per browser
const HIDDEN_KEY = "luka-dev-hidden-v1";
const readHidden = () => { try { return localStorage.getItem(HIDDEN_KEY) === "1"; } catch { return false; } };
const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function LukaDevToggles() {
  const [s, setS] = useState(getLukaDev);
  const [hidden, setHidden] = useState(readHidden);
  const reduce = useReducedMotion();
  const readAloud = useLukaFeature("readAloud");
  const connectors = useLukaFeature("connectors");
  const attentionBadge = useLukaFeature("attentionBadge");
  const moveFocus = useRef(false);
  // The chip and the × mount after the other one's exit animation: focus them as they mount
  const focusOnMount = (el: HTMLButtonElement | null) => { if (el && moveFocus.current) { moveFocus.current = false; el.focus(); } };
  useEffect(() => subscribeLukaDev(setS), []);
  const toggle = (next: boolean, fromKeyboard = false) => {
    // Keep focus with the control when it swaps (only if focus was on it, or the user clicked it)
    moveFocus.current = fromKeyboard ? !!document.activeElement?.closest(".luka-dev") : true;
    setHidden(next);
    try { localStorage.setItem(HIDDEN_KEY, next ? "1" : "0"); } catch { /* ignore */ }
  };
  // Shift + D toggles panel ↔ chip (not while typing)
  useEffect(() => {
    if (!lukaDevEnabled()) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.code !== "KeyD" || isTyping(e.target)) return;
      e.preventDefault();
      setHidden((h) => { const next = !h; try { localStorage.setItem(HIDDEN_KEY, next ? "1" : "0"); } catch { /* ignore */ } return next; });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  if (!lukaDevEnabled()) return null;
  // Fade + scale from the bottom-left corner, 150ms; instant under reduced motion
  const anim = { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.96 }, transition: { duration: reduce ? 0 : 0.15, ease: [0.2, 0, 0, 1] }, style: { transformOrigin: "bottom left" } } as const;
  // One row of options; each option's tooltip says what it shows
  const group = <T extends string>(label: string, value: T, opts: [T, string, string][], set: (v: T) => void) => (
    <div className="luka-dev-row" role="radiogroup" aria-label={label}>
      <span className="luka-dev-label">{label}</span>
      {opts.map(([v, t, tip]) => (
        <LukaTip key={v} label={`${t}: ${tip}`}>
          <button type="button" role="radio" aria-checked={value === v} className={value === v ? "is-on" : ""} onClick={() => set(v)}>{t}</button>
        </LukaTip>
      ))}
    </div>
  );
  const onOff = (label: string, feature: LukaFeature, on: boolean, tip: string) => group<"off" | "on">(label, on ? "on" : "off", [
    ["off", "Off", "hidden, as in the current design"],
    ["on", "On", tip],
  ], (v) => setLukaFeature(feature, v === "on"));
  const OWN_USAGE = "Settings › Usage shows only their own usage; no team list or Manage billing";
  return (
    <AnimatePresence initial={false} mode="wait">
    {hidden ? (
      <motion.div key="chip" className="luka-dev-pos" {...anim}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button ref={focusOnMount} type="button" className="luka-dev-chip" aria-label="Show review controls" aria-keyshortcuts="Shift+D" onClick={() => toggle(false)}>
              <SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />Review
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" align="start">Show review controls</TooltipContent>
        </Tooltip>
      </motion.div>
    ) : (
    <motion.div key="panel" className="luka-dev luka-dev-pos" aria-label="Dev preview" role="group" {...anim}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button ref={focusOnMount} type="button" className="luka-dev-x" aria-label="Hide review controls" aria-keyshortcuts="Shift+D" onClick={() => toggle(true)}>
            <X size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" align="end">Hide review controls</TooltipContent>
      </Tooltip>
      <div className="luka-dev-title">Review controls</div>
      <div className="luka-dev-group" role="group" aria-labelledby="luka-dev-g1">
        <div className="luka-dev-glabel" id="luka-dev-g1">Needs your decision</div>
        <LukaThemeRow />
        {group<LukaModeSwitch>("Threads/Workspaces", s.mode, [
          ["a", "Icon toggle", "Threads and Workspaces as two icons at the top of the left menu, each with a tooltip"],
          ["b", "Menu with descriptions", "Threads and Workspaces in a dropdown with a one-line definition each"],
        ], (mode) => setLukaDev({ mode }))}
      </div>
      <div className="luka-dev-group" role="group" aria-labelledby="luka-dev-g2">
        <div className="luka-dev-glabel" id="luka-dev-g2">Preview</div>
        {group<LukaButtonPreview>("Ask Luka button", !attentionBadge && s.button === "attention" ? "live" : s.button, [
          ["live", "Live", attentionBadge ? "follows real usage (open, working, needs attention)" : "follows real usage (open, working)"],
          ["off", "Closed", "the button at rest, Luka closed"],
          ["on", "Open", "the button while Luka is open"],
          ["working", "Working", "the button while a thread is working"],
          ...(attentionBadge ? [["attention", "Needs attention", "the button when a thread needs your input"] as [LukaButtonPreview, string, string]] : []),
        ], (button) => setLukaDev({ button }))}
        {group<LukaRole>("View as", s.role, [
          ["super-admin", "Super admin", "Settings › Usage shows the team list and Manage billing"],
          ["admin", "Admin", OWN_USAGE],
          ["general", "General", OWN_USAGE],
          ["basic", "Basic", OWN_USAGE],
          ["cms", "CMS", OWN_USAGE],
        ], (role) => setLukaDev({ role }))}
        <div className="luka-dev-row">
          <span className="luka-dev-label">First-time intro</span>
          <LukaTip label="Show again: the one-time intro under the Ask Luka button shows again">
            <button type="button" onClick={() => setLukaIntroSeen(false)}>Show again</button>
          </LukaTip>
        </div>
      </div>
      <div className="luka-dev-group" role="group" aria-labelledby="luka-dev-g3">
        <div className="luka-dev-glabel" id="luka-dev-g3">Hidden for now</div>
        {onOff("Read aloud", "readAloud", readAloud, "Read aloud on Luka's replies, and its setting in Settings › General")}
        {onOff("Connectors", "connectors", connectors, "the list of apps to connect in the attach menu")}
        {onOff("Needs-attention badge", "attentionBadge", attentionBadge, "the amber dot on the Ask Luka button, and its preview above")}
      </div>
    </motion.div>
    )}
    </AnimatePresence>
  );
}
