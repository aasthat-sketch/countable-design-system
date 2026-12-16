import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import { getLukaDev, setLukaDev, subscribeLukaDev, lukaDevEnabled, setLukaIntroSeen, type LukaButtonPreview, type LukaRole, type LukaModeSwitch, type LukaShare } from "./lukaDev";
import { LukaThemeRow } from "./demo/themeSwitch"; // DEMO ONLY: not for handover

/** Dev-only: a small fixed panel to preview the Luka button states, switch role (super admin / user) and the mode switch (A / B) and Share. */
// Hidden (chip) or shown (panel), remembered per browser
const HIDDEN_KEY = "luka-dev-hidden-v1";
const readHidden = () => { try { return localStorage.getItem(HIDDEN_KEY) === "1"; } catch { return false; } };
const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function LukaDevToggles() {
  const [s, setS] = useState(getLukaDev);
  const [hidden, setHidden] = useState(readHidden);
  const reduce = useReducedMotion();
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
  const group = <T extends string>(label: string, value: T, opts: [T, string][], set: (v: T) => void) => (
    <div className="luka-dev-row" role="radiogroup" aria-label={label}>
      <span className="luka-dev-label">{label}</span>
      {opts.map(([v, t]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? "is-on" : ""} onClick={() => set(v)}>{t}</button>
      ))}
    </div>
  );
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
      <div className="luka-dev-row">
        <span className="luka-dev-label">Intro</span>
        <button type="button" onClick={() => setLukaIntroSeen(false)}>Reset intro</button>
      </div>
      {group<LukaButtonPreview>("State", s.button, [["live", "Live"], ["off", "Off"], ["on", "On"], ["working", "Working"], ["attention", "Attention"]], (button) => setLukaDev({ button }))}
      {group<LukaRole>("Role", s.role, [["super-admin", "Super admin"], ["admin", "Admin"], ["general", "General"], ["basic", "Basic"], ["cms", "CMS"]], (role) => setLukaDev({ role }))}
      {group<LukaModeSwitch>("Mode switch", s.mode, [["a", "A"], ["b", "B"]], (mode) => setLukaDev({ mode }))}
      <LukaThemeRow />
      {group<LukaShare>("Share", s.share, [["on", "On"], ["off", "Off"]], (share) => setLukaDev({ share }))}
    </motion.div>
    )}
    </AnimatePresence>
  );
}
