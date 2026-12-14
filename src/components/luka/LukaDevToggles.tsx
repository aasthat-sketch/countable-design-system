import { useEffect, useState } from "react";
import { getLukaDev, setLukaDev, subscribeLukaDev, lukaDevEnabled, type LukaButtonPreview, type LukaRole, type LukaRailLayout, type LukaReportIcon } from "./lukaDev";

/** Dev-only: a small fixed panel to preview the Luka button states, switch role (super admin / user) and the rail layout (A / B) and the report icon. */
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
      {group<LukaButtonPreview>("Luka button", s.button, [["live", "Live"], ["off", "Off"], ["on", "On"], ["working", "Working"], ["attention", "Attention"]], (button) => setLukaDev({ button }))}
      {group<LukaRole>("Role", s.role, [["super-admin", "Super admin"], ["user", "User"]], (role) => setLukaDev({ role }))}
      {group<LukaRailLayout>("Rail layout", s.rail, [["a", "A"], ["b", "B"]], (rail) => setLukaDev({ rail }))}
      {group<LukaReportIcon>("Report icon", s.report, [["flag", "Flag"], ["message", "Message-alert"], ["circle", "Circle-alert"]], (report) => setLukaDev({ report }))}
    </div>
  );
}
