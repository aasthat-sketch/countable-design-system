// Luka design system: reads every token, radius, shadow, border, spacing and motion value from Luka's CSS
// (src/components/luka/luka-alive.css) so the /design-system Luka tab never shows a typed-in value.
// Re-run after any Luka CSS change:  node scripts/design-system/read-luka-css.mjs
// Writes src/pages/design-system/luka-css.json
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const FILE = "src/components/luka/luka-alive.css";
const raw = readFileSync(FILE, "utf8");
// Blank out comments but keep line numbers
const css = raw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const lineOf = (i) => css.slice(0, i).split("\n").length;

const rules = [];
// Flat walk of "selector { body }" (at-rule wrappers are tracked so reduced-motion blocks are known)
const stack = [];
let i = 0, start = 0;
while (i < css.length) {
  const c = css[i];
  if (c === "{") {
    const head = css.slice(start, i).trim();
    stack.push({ head, at: i });
    start = i + 1;
  } else if (c === "}") {
    const open = stack.pop();
    if (open && !open.head.startsWith("@")) {
      const body = css.slice(open.at + 1, i);
      if (!body.includes("{")) rules.push({ sel: open.head.replace(/\s+/g, " "), body, line: lineOf(open.at), at: stack.map((s) => s.head).filter((h) => h.startsWith("@")) });
    }
    start = i + 1;
  }
  i++;
}
const decls = (body) => body.split(";").map((d) => d.trim()).filter(Boolean).map((d) => { const k = d.indexOf(":"); return [d.slice(0, k).trim(), d.slice(k + 1).trim().replace(/\s+/g, " ")]; });

const tally = (pick) => {
  const m = new Map();
  for (const r of rules) for (const [k, v] of decls(r.body)) {
    const val = pick(k, v, r); if (!val) continue;
    const e = m.get(val) || { value: val, count: 0, example: r.sel.split(",")[0].slice(0, 80), line: r.line };
    e.count++; m.set(val, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count);
};
const clean = (v) => v.replace(/\s*!important/, "");

const tokens = [];
const rawLines = raw.split("\n");
const declLine = (from, name) => { for (let n = from - 1; n < rawLines.length; n++) if (rawLines[n].includes(`${name}:`)) return n + 1; return from; };
for (const r of rules) for (const [k, v] of decls(r.body)) if (k.startsWith("--la-")) tokens.push({ name: k, value: v, scope: r.sel.split(",")[0], line: declLine(r.line, k) });

const radius = tally((k, v) => (k === "border-radius" && !/inherit|^0$/.test(v) ? clean(v) : null));
const shadows = tally((k, v) => (k === "box-shadow" && !/^none|inherit/.test(v) ? clean(v) : null));
const borders = tally((k, v) => (/^border(-(top|right|bottom|left))?$/.test(k) && !/^(0|none)/.test(v) ? clean(v) : null));
const gaps = tally((k, v) => (k === "gap" ? clean(v) : null));
const padding = tally((k, v) => (/^padding(-(top|right|bottom|left|inline|block))?$/.test(k) && v !== "0" ? clean(v) : null));
const heights = tally((k, v) => (k === "height" && /^\d+px$/.test(clean(v)) ? clean(v) : null));

const durations = new Map(), easings = new Map();
const addTo = (m, key, ex) => { const e = m.get(key) || { value: key, count: 0, example: ex }; e.count++; m.set(key, e); };
for (const r of rules) for (const [k, v] of decls(r.body)) {
  if (k !== "transition" && k !== "animation" && k !== "animation-duration" && k !== "transition-duration") continue;
  if (/^none/.test(v)) continue;
  for (const t of v.match(/\b\d*\.?\d+m?s\b/g) || []) { const ms = t.endsWith("ms") ? parseFloat(t) : parseFloat(t) * 1000; if (ms > 0) addTo(durations, `${ms}ms`, r.sel.split(",")[0].slice(0, 70)); }
  for (const e of v.match(/cubic-bezier\([^)]*\)|var\(--la-[a-z-]+\)|\bease-in-out\b|\bease-out\b|\bease-in\b|\blinear\b|\bease\b/g) || []) addTo(easings, e, r.sel.split(",")[0].slice(0, 70));
}
const animations = [];
for (const r of rules) for (const [k, v] of decls(r.body)) {
  if (k !== "animation" || /^none/.test(v)) continue;
  animations.push({ selector: r.sel.split(",")[0].slice(0, 90), value: clean(v), line: r.line, reducedMotionGuarded: r.at.some((a) => /no-preference/.test(a)) });
}
const keyframes = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => ({ name: m[1], line: lineOf(m.index) }));
/* The Luka sparkle's working motion: its keyframes, as written */
const markKeyframes = Object.fromEntries(["la-spin", "la-mark-twinkle", "la-mark-pulse"].map((n) => [n, css.match(new RegExp(`@keyframes ${n} \\{((?:[^{}]*\\{[^}]*\\})*)`))?.[1].trim().replace(/\s+/g, " ") ?? null]));
const reduced = rules.filter((r) => r.at.some((a) => /prefers-reduced-motion:\s*reduce/.test(a))).map((r) => ({ selector: r.sel.split(",")[0].slice(0, 90), rule: decls(r.body).map(([k, v]) => `${k}: ${v}`).join("; "), line: r.line }));
const noPref = rules.filter((r) => r.at.some((a) => /no-preference/.test(a))).length;

/* Theme B (demo only): every value in the demo theme file */
const THEME_FILE = "src/components/luka/demo/themeSwitch.css";
const themeRaw = readFileSync(THEME_FILE, "utf8");
const themeCss = themeRaw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const themeB = [];
for (const m of themeCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim().replace(/\s+/g, " ");
  for (const [k, v] of decls(m[2])) themeB.push({ selector: sel.split(",")[0], prop: k, value: v, line: themeCss.slice(0, m.index).split("\n").length + 1 });
}

/* Panel sizes and window states: the constants in the Luka panel code */
const TSX = "src/components/AskLukaOverlay.tsx";
const tsx = readFileSync(TSX, "utf8").split("\n");
const findLine = (re) => { const n = tsx.findIndex((l) => re.test(l)); return n < 0 ? null : { line: n + 1, code: tsx[n].trim().slice(0, 160) }; };
const sizes = {
  railDefault: findLine(/const RAIL_W_DEFAULT = /), railMax: findLine(/const RAIL_W_MAX = /), railMin: findLine(/const RAIL_W_MIN = /),
  railCollapsed: findLine(/railCollapsed \? 64 : rail(W|Shown)/), dockMin: findLine(/const LUKA_DOCK_MIN_W = /), dockWidth: findLine(/Math\.max\(LUKA_DOCK_MIN_W, Math\.round\(chrome\.vw \* 0\.5\)\)/),
  expanded: findLine(/const lukaWidth = standalone \? chrome\.vw : isFullscreen \? lukaAvail/), popW: findLine(/const pw = Math\.min\(/), popH: findLine(/const ph = Math\.round\(/),
  splitChatMin: findLine(/const minPct = \(360 \/ main\.width\)/), splitPanelMin: findLine(/const maxPct = 100 - \(321 \/ main\.width\)/),
  minimised: findLine(/animate=\{\{ opacity: isMinimized \? 0 : 1 \}\}/), openDefault: findLine(/Every open starts at the default size/),
};

/* The tooltip: its CSS rule and the timing constants in LukaTooltip.tsx */
const TIP = "src/components/luka/LukaTooltip.tsx";
const tipSrc = readFileSync(TIP, "utf8");
const tipRule = (sel) => { const r = rules.find((x) => x.sel === sel); return r ? { line: r.line, decls: Object.fromEntries(decls(r.body).map(([k, v]) => [k, clean(v)])) } : null; };
const tipConst = (n) => { const m = tipSrc.match(new RegExp(`${n} = (\\d+)`)); return m ? Number(m[1]) : null; };
const tooltip = {
  source: TIP, style: tipRule(".la-tooltip.la-tooltip"), shortcut: tipRule(".la-tooltip.la-tooltip :is(.la-tip-kbd, .luka-pill-kbd)"),
  fade: tipRule('.la-tooltip.la-tooltip[data-state="delayed-open"]'),
  delay: tipConst("LUKA_TIP_DELAY"), skip: tipConst("LUKA_TIP_SKIP"), offset: tipConst("LUKA_TIP_OFFSET"),
};

/* Icons: where each icon Luka renders is imported from. Lucide names come from lucide-react imports in Luka's
   files; a custom (non-Lucide) icon is a component defined in Luka's own code. */
const lukaFiles = ["src/components/AskLukaOverlay.tsx", "src/components/GlobalHeader.tsx",
  ...["src/components/luka", "src/components/luka/composer", "src/components/luka/workspace", "src/components/luka/templates"]
    .filter(existsSync).flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".tsx")).map((f) => join(d, f)))];
const lucideImports = {};
for (const f of lukaFiles) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*"lucide-react"/g)) {
    const line = src.slice(0, m.index).split("\n").length;
    for (const part of m[1].split(",").map((x) => x.trim()).filter(Boolean)) {
      const [orig] = part.split(/\s+as\s+/);
      (lucideImports[orig] ||= []).push(`${f}:${line}`);
    }
  }
}
const overlaySrc = readFileSync("src/components/AskLukaOverlay.tsx", "utf8");
const customIcons = {};
// The custom icon on the Feedback button: the component rendered inside the button whose tip is the tooltip
for (const m of overlaySrc.matchAll(/tip="([^"]+)"[^\n]*\n?[^\n]*<([A-Z]\w+) \/>/g)) {
  const def = overlaySrc.search(new RegExp(`const ${m[2]} = `));
  if (def >= 0) customIcons[m[1]] = { name: m[2], source: `src/components/AskLukaOverlay.tsx:${overlaySrc.slice(0, def).split("\n").length}` };
}
// Aliases (e.g. Wand2) render under their canonical Lucide name (WandSparkles, class lucide-wand-sparkles)
const L = await import("lucide-react");
const kebab = (n) => n.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase();
const byClass = {};
for (const [name, where] of Object.entries(lucideImports)) {
  const canonical = L[name]?.displayName || name;
  (byClass[kebab(canonical).replace(/-(\d)/g, "$1")] ||= []).push({ name, canonical, where: where[0] });
}
const lucideVersion = JSON.parse(readFileSync("node_modules/lucide-react/package.json", "utf8")).version;
const icons = { lucideVersion, byClass, customIcons };

writeFileSync("src/pages/design-system/luka-css.json", JSON.stringify({
  source: FILE, themeSource: THEME_FILE, sizesSource: TSX, themeB, sizes, tooltip, icons, tokens, radius, shadows, borders, gaps, padding, heights,
  durations: [...durations.values()].sort((a, b) => parseFloat(a.value) - parseFloat(b.value)),
  easings: [...easings.values()].sort((a, b) => b.count - a.count),
  animations, keyframes, markKeyframes, reducedMotion: { reduceRules: reduced, noPreferenceRules: noPref },
}, null, 1) + "\n");
console.log({ tokens: tokens.length, radius: radius.length, shadows: shadows.length, borders: borders.length, gaps: gaps.length, padding: padding.length, durations: durations.size, easings: easings.size, animations: animations.length, keyframes: keyframes.length, reduced: reduced.length, noPref });
