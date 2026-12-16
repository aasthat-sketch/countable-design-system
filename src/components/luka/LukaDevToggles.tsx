import { useEffect, useState } from "react";
import { getLukaDev, setLukaDev, subscribeLukaDev, lukaDevEnabled, setLukaIntroSeen, type LukaButtonStyle, type LukaButtonPreview, type LukaRole, type LukaModeSwitch, type LukaReportIcon, type LukaShare } from "./lukaDev";
import { LukaThemeRow } from "./demo/themeSwitch"; // DEMO ONLY: not for handover

/** Dev-only: a small fixed panel to preview the Luka button states, switch role (super admin / user) and the mode switch (A / B) the report icon and Share. */
export function LukaDevToggles() {
  const [s, setS] = useState(getLukaDev);
  useEffect(() => subscribeLukaDev(setS), []);
  if (!lukaDevEnabled()) return null;
  const group = <T extends string>(label: string, value: T, opts: [T, string][], set: (v: T) => void) => (
    <div className="luka-dev-row" role="radiogroup" aria-label={label}>
      <span className="luka-dev-label">{label}</span>
      {opts.map(([v, t]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? "is-on" : ""} onClick={() => set(v)}>{t}</button>
      ))}
    </div>
  );
  return (
    <div className="luka-dev" aria-label="Dev preview">
      {group<LukaButtonStyle>("Luka button", s.btnStyle, [["current", "Current"], ["new", "New"]], (btnStyle) => setLukaDev({ btnStyle }))}
      <div className="luka-dev-row">
        <span className="luka-dev-label">Intro</span>
        <button type="button" onClick={() => setLukaIntroSeen(false)}>Reset intro</button>
      </div>
      {group<LukaButtonPreview>("State", s.button, [["live", "Live"], ["off", "Off"], ["on", "On"], ["working", "Working"], ["attention", "Attention"]], (button) => setLukaDev({ button }))}
      {group<LukaRole>("Role", s.role, [["super-admin", "Super admin"], ["user", "User"]], (role) => setLukaDev({ role }))}
      {group<LukaModeSwitch>("Mode switch", s.mode, [["a", "A"], ["b", "B"]], (mode) => setLukaDev({ mode }))}
      {group<LukaReportIcon>("Report icon", s.report, [["flag", "Flag"], ["message", "Message-alert"], ["circle", "Circle-alert"]], (report) => setLukaDev({ report }))}
      <LukaThemeRow />
      {group<LukaShare>("Share", s.share, [["on", "On"], ["off", "Off"]], (share) => setLukaDev({ share }))}
    </div>
  );
}
