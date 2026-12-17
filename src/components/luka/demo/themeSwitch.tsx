// DEMO ONLY: not for handover.
// "Theme: Purple / Blue–magenta gradient" review switch (theme A / B). A = today's purple (the base CSS, untouched). B = the original
// Luka gradient #1C63A6 → #7A31D8 (see themeSwitch.css). Ship theme A unless told otherwise.
// To remove: delete this folder and the one import + <LukaThemeRow /> line in LukaDevToggles.tsx.
import { useEffect, useState } from "react";
import { lukaDevEnabled } from "../lukaDev";
import { LukaTip } from "../LukaTooltip";
import "./themeSwitch.css";

type LukaTheme = "a" | "b";
const KEY = "luka-theme-demo-v1";
const THEMES: [LukaTheme, string, string][] = [
  ["a", "Purple", "Purple: Luka's accent in purple, as built today"],
  ["b", "Blue–magenta gradient", "Blue–magenta gradient: Luka's accent as the original gradient, #1C63A6 → #7A31D8"],
];

const read = (): LukaTheme => {
  try { return sessionStorage.getItem(KEY) === "b" ? "b" : "a"; } catch { return "a"; }
};
// Theme B only ever applies in dev / ?lukaDev demo mode
const apply = (t: LukaTheme) => {
  const root = document.documentElement;
  if (t === "b" && lukaDevEnabled()) root.setAttribute("data-luka-theme", "b");
  else root.removeAttribute("data-luka-theme");
};

export function LukaThemeRow() {
  const [theme, setTheme] = useState<LukaTheme>(read);
  useEffect(() => { apply(theme); }, [theme]);
  const pick = (t: LukaTheme) => {
    try { sessionStorage.setItem(KEY, t); } catch { /* ignore */ }
    setTheme(t);
  };
  return (
    <div className="luka-dev-row" role="radiogroup" aria-label="Theme">
      <span className="luka-dev-label">Theme</span>
      {THEMES.map(([t, label, tip]) => (
        <LukaTip key={t} label={tip}>
          <button type="button" role="radio" aria-checked={theme === t} className={theme === t ? "is-on" : ""} onClick={() => pick(t)}>
            {label}
          </button>
        </LukaTip>
      ))}
    </div>
  );
}
