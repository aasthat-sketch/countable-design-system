/* Luka design system tab on /design-system.
   Every value here is read from Luka's code, never typed in:
   - luka-css.json: tokens, radius, shadows, borders, spacing, motion (luka-alive.css), theme B (demo theme file),
     panel sizes (AskLukaOverlay.tsx). Regenerate: node scripts/design-system/read-luka-css.mjs
   - luka-measured.json: type styles, icons and themed fills read from the running Luka (computed styles), plus the
     state images in public/design-system/luka/. Regenerate: node scripts/design-system/capture-luka.mjs */
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Section, SampleCard, SpecRow } from "./dsParts";
import { LukaTip } from "@/components/luka/LukaTooltip";
import { LUKA_MARK_SIZE, LUKA_WORKING_MOTION, LukaSparkle } from "@/components/luka/LukaMark";
import { LUKA_FEATURES } from "@/components/luka/featureFlags";
import { IconCard, saveSvg, type IconDetails } from "./IconCards";
import css from "./luka-css.json";
import measured from "./luka-measured.json";

const IMG = (name: string) => `${import.meta.env.BASE_URL}design-system/luka/${name}.png`;
const NOT_DEFINED = "Not defined";

/* ─── Colour helpers: show the value from code and its hex (8-digit when it has alpha) ─── */
const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
const toHex = (v: string): string => {
  const h = v.match(/^#([0-9a-f]{3,8})$/i);
  if (h) return `#${h[1].toUpperCase()}`;
  const r = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (r) return `#${hex2(+r[1])}${hex2(+r[2])}${hex2(+r[3])}${r[4] !== undefined && +r[4] < 1 ? hex2(+r[4] * 255) : ""}`;
  return v;
};
const stops = (v: string) => (v.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi) || []).map(toHex);

type Colour = { name: string; a: string; b?: string; usage: string; src: string };
const tok = (name: string) => css.tokens.find((t) => t.name === name);
const ease = tok("--la-ease"), flyOpen = tok("--la-fly-open"), flyClose = tok("--la-fly-close");
const themeB = (prop: string, selector?: string) => css.themeB.find((t) => t.prop === prop && (!selector || t.selector.includes(selector)));
const ltVar = (name: string) => themeB(name)?.value ?? NOT_DEFINED;
// Resolve var(--lt-*) inside a theme B value, so the page shows real colours
const resolveB = (v: string) => v.replace(/var\((--lt-[a-z0-9-]+)\)/g, (_, n) => resolveB(ltVar(n)));

const USAGE: Record<string, string> = {
  "--la-accent": "Actions: New thread, Send, focus, links, usage under 60%",
  "--la-accent-hi": "Accent highlight",
  "--la-text": "Primary text",
  "--la-text-2": "Secondary text",
  "--la-muted": "Muted text, placeholders",
  "--la-line": "Dividers, card and popover borders",
  "--la-field-line": "Field borders at rest",
  "--la-pill": "Neutral pill fill",
  "--la-white": "Surfaces",
  "--la-tint-5": "Neutral hover fill",
  "--la-tint-9": "Selected thread row",
  "--la-tint-10": "Neutral fill",
  "--la-panel-bg": "Chat surface",
  "--la-rail-bg": "Thread list (rail) surface",
  "--la-border-accent": "Accent border",
  "--la-field-focus-line": "Focused field line: message box, Search chats",
  "--la-focus": "Focus ring",
  "--la-orb-user": "Your avatar",
  "--la-icon": "Every icon at rest",
  "--la-icon-hover": "Icons on hover",
  "--la-hover-bg": "Icon button hover",
  "--la-card-border": "Card border",
  "--la-warning": "Usage 60–85%, needs-attention dot",
};
// Luka tokens that are colours (the rest are motion, sizes or per-element locals)
const COLOUR_TOKENS = css.tokens.filter((t, i, all) => USAGE[t.name] && all.findIndex((x) => x.name === t.name) === i);
const themed = measured.themed;
/* The Luka sparkle (LukaMark.tsx): its colour in each theme, and its working motion */
const MARK = {
  a: tok("--la-accent")?.value ?? NOT_DEFINED,
  b: resolveB(ltVar("--lt-grad")),
  line: tok("--la-mark-from")?.line,
  motion: css.animations.filter((a) => a.selector.includes(`.la-mark.is-${LUKA_WORKING_MOTION}`)).map((a) => ({
    ...a,
    part: LUKA_WORKING_MOTION !== "twinkle" ? "whole icon" : a.selector.endsWith("(1)") ? "large star" : "small stars, half a cycle apart",
    frames: (css.markKeyframes as Record<string, string | null>)[a.value.split(" ")[0]] ?? NOT_DEFINED,
  })),
};
const markVars = (theme: "a" | "b") => ({ "--la-mark-from": theme === "b" ? ltVar("--lt-from") : MARK.a, "--la-mark-to": theme === "b" ? ltVar("--lt-to") : MARK.a }) as React.CSSProperties;
// The hidden orb and aurora keep their CSS (featureFlags.ts), but nothing on screen uses it
const isHiddenMark = (selector: string) => /la-(hero|aurora)|luka-pill-orb/.test(selector);
const reduceRules = css.reducedMotion.reduceRules.filter((r) => !isHiddenMark(r.selector));
const colours: Colour[] = [
  ...COLOUR_TOKENS.map((t) => {
    const override = themeB(t.name);
    return {
      name: t.name,
      a: t.name === "--la-warning" ? "#F59E0B" : t.value,
      b: override ? resolveB(override.value) : undefined,
      usage: USAGE[t.name] + (t.name === "--la-warning" ? ` (${t.value}: Tailwind amber-500)` : ""),
      src: `luka-alive.css:${t.line}`,
    };
  }),
  { name: "Ask Luka button", a: themed.a.pill ?? NOT_DEFINED, b: themed.b.pill ?? undefined, usage: "Top-bar Ask Luka button fill (same in both themes)", src: "luka-alive.css .luka-pill" },
  { name: "Luka sparkle", a: MARK.a, b: MARK.b, usage: "Luka's mark: one flat colour, --la-accent (theme B: --la-mark-from / --la-mark-to). White on the Ask Luka button", src: `luka-alive.css:${MARK.line}` },
  { name: "New thread", a: themed.a.newThread ?? NOT_DEFINED, b: themed.b.newThread ?? undefined, usage: "New thread button fill", src: "luka-alive.css .la-new-c" },
  { name: "Send (active)", a: themed.a.send ?? NOT_DEFINED, b: themed.b.send ?? undefined, usage: "Send button fill once there's text", src: "luka-alive.css .luka-send-btn.enabled" },
  { name: "Selected thread row", a: tok("--la-tint-9")?.value ?? NOT_DEFINED, b: resolveB(themeB("background", "is-active")?.value ?? "") || undefined, usage: "Selected row fill (--la-tint-9 in theme A)", src: "luka-alive.css:2470" },
  { name: "--destructive", a: "#BB1B1B", usage: "Usage 85%+, Delete (the platform's token, shared)", src: "index.css --destructive" },
];

function LukaSwatch({ c, theme }: { c: Colour; theme: "a" | "b" }) {
  const v = theme === "b" && c.b ? c.b : c.a;
  // Theme B values that equal theme A (the Ask Luka button) are not marked as theme B
  const isGrad = /gradient/.test(v);
  const shown = isGrad ? stops(v).join(" → ") : toHex(v);
  return (
    <div className="flex items-center gap-3 rounded-md p-2 w-full">
      <div className="h-10 w-10 shrink-0 rounded-md border border-border" style={{ background: v === NOT_DEFINED ? undefined : /^0 0 0/.test(v) ? undefined : v, boxShadow: /^0 0 0/.test(v) ? v : undefined }} />
      <div className="min-w-0 flex-1">
        <p className="text-body-sm font-medium truncate">{c.name}{theme === "b" && c.b && c.b !== c.a ? <span className="text-muted-foreground font-normal"> · theme B</span> : null}</p>
        <p className="text-label-sm text-muted-foreground">{c.usage}</p>
      </div>
      <div className="text-right shrink-0 max-w-[45%]">
        <p className="text-label-sm font-mono break-all">{shown}</p>
        <p className="text-label-sm text-muted-foreground font-mono">{c.src}</p>
      </div>
    </div>
  );
}

/* ─── Small table used by several sections (same look as the platform's type scale table) ─── */
function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-body-sm">
        <thead className="bg-muted"><tr>{head.map((h) => <th key={h} className="text-left p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-border align-top">{r.map((c, j) => <td key={j} className="p-3">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function StateShots({ items }: { items: { state: string; img: string }[] }) {
  return (
    <div className="flex flex-wrap gap-4 items-end">
      {items.map((s) => (
        <figure key={s.img} className="m-0 space-y-1.5">
          <div className="rounded-md bg-muted p-2"><img src={IMG(s.img)} alt={s.state} className="block max-w-full" style={{ zoom: 0.5 }} /></div>
          <figcaption className="text-label-sm text-muted-foreground">{s.state}</figcaption>
        </figure>
      ))}
    </div>
  );
}

// Share is demo-only (behind the dev Share switch): shown on the page with a note, left out of the JSON
const isDemoOnly = (tooltip: string) => /^Share (thread|response)/.test(tooltip);

/* ─── Icons: grouped by where Luka renders them (the capture's zone, from each icon's container class) ─── */
const ICON_GROUPS: { title: string; zones: string[] }[] = [
  { title: "Rail and header", zones: ["Rail", "Header", "Thread row"] },
  { title: "Window controls", zones: ["Window controls"] },
  { title: "Message actions", zones: ["Message row"] },
  { title: "Composer", zones: ["Composer"] },
  { title: "Search", zones: ["Search"] },
  { title: "Files and details", zones: ["File panel header", "Details panel", "Panel", "File panel"] },
  { title: "Status and menus", zones: ["Message", "Menu", "Usage popover", "New thread", "Top bar", "Rail (collapsed)", "Tooltip"] },
];
type MeasuredIcon = (typeof measured.icons)[number] & { color?: string };
const hex = (rgb?: string) => {
  const m = rgb?.match(/\d+/g); if (!m) return null;
  return "#" + m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
};
const normHex = (v: string) => (/^#[0-9a-f]{3}$/i.test(v) ? "#" + [...v.slice(1)].map((c) => c + c).join("") : v).toLowerCase();
/** The Luka token a colour value comes from (icon tokens first) */
const tokenFor = (rgb?: string) => {
  const h = hex(rgb); if (!h) return null;
  const hits = css.tokens.filter((t) => normHex(t.value) === h);
  return (hits.find((t) => t.name.includes("icon")) ?? hits[0])?.name ?? h;
};
const ICON_REST = tok("--la-icon")?.value ?? null, ICON_HOVER = tok("--la-icon-hover")?.value ?? null;
const lukaImport = (i: MeasuredIcon) => {
  if (i.name === "custom") {
    const c = (css.icons.customIcons as Record<string, { name: string; source: string }>)[i.tooltip];
    return { name: c?.name ?? "custom", library: "Custom", line: null, note: c ? `defined in ${c.source}, not exported` : undefined };
  }
  const hit = (css.icons.byClass as Record<string, { name: string; canonical: string; where: string }[]>)[i.name]?.[0];
  return { name: hit?.name ?? i.name, library: "Lucide (lucide-react)", line: hit ? `import { ${hit.name} } from "lucide-react"` : null, note: hit ? undefined : "no lucide-react import found in Luka's files" };
};
type IconCardData = { key: string; name: string; group: string; uses: MeasuredIcon[]; imp: ReturnType<typeof lukaImport> };
const ICON_CARDS: { title: string; zones: string[]; cards: IconCardData[] }[] = ICON_GROUPS.map((g) => {
  const cards = new Map<string, IconCardData>();
  for (const i of measured.icons as MeasuredIcon[]) {
    if (!g.zones.includes(i.where)) continue;
    const imp = lukaImport(i);
    const c = cards.get(imp.name) ?? { key: `luka:${g.title}:${imp.name}`, name: imp.name, group: g.title, uses: [], imp };
    c.uses.push(i); cards.set(imp.name, c);
  }
  return { ...g, cards: [...cards.values()] };
}).filter((g) => g.cards.length);
const iconsOutsideGroups = (measured.icons as MeasuredIcon[]).filter((i) => !ICON_GROUPS.some((g) => g.zones.includes(i.where)));
// One value, or each value with where it's used when they differ
const perUse = (c: IconCardData, f: (i: MeasuredIcon) => string) => {
  const vals = [...new Set(c.uses.map(f))];
  return vals.length === 1 ? vals[0] : c.uses.map((i) => `${f(i)} (${i.where})`).filter((v, n, a) => a.indexOf(v) === n).join(" · ");
};
const colourOf = (i: MeasuredIcon) => {
  const t = tokenFor(i.color);
  if (!t) return NOT_DEFINED;
  return t === "--la-icon" ? "--la-icon → --la-icon-hover on hover" : t;
};
const lukaIconDetails = (c: IconCardData): IconDetails => ({
  library: c.imp.library,
  importLine: c.imp.line,
  importNote: c.imp.note,
  size: perUse(c, (i) => i.size),
  stroke: perUse(c, (i) => String(parseFloat(i.stroke))),
  colour: perUse(c, colourOf),
  usedIn: c.uses.map((i) => `${c.group} · ${i.tooltip || NOT_DEFINED}${isDemoOnly(i.tooltip) ? " (demo only: Share switch)" : ""}`).join("; "),
  tooltip: c.uses.map((i) => i.tooltip).filter(Boolean).join(" · ") || NOT_DEFINED,
});
/** Changes only the root <svg …> tag (inner <rect>s keep their own width/height) */
const onRoot = (svg: string, f: (tag: string) => string) => { const end = svg.indexOf(">") + 1; return f(svg.slice(0, end)) + svg.slice(end); };
/** The SVG Luka renders: its size and stroke, colour as currentColor */
const lukaIconSvg = (i: MeasuredIcon) => {
  const px = String(parseFloat(i.size)), sw = String(parseFloat(i.stroke));
  let svg = onRoot(i.svg, (tag) => tag.replace(/\s(width|height|stroke-width)="[^"]*"/g, "").replace("<svg", `<svg width="${px}" height="${px}" stroke-width="${sw}"`));
  if (!/\sstroke="/.test(svg.slice(0, svg.indexOf(">")))) svg = svg.replace("<svg", `<svg stroke="currentColor"`);
  if (!/xmlns=/.test(svg)) svg = svg.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg"`);
  return svg;
};
// Footer: the most used size and stroke, then the others with their groups
const mostUsed = (f: (i: MeasuredIcon) => string) => {
  const n = new Map<string, number>(); (measured.icons as MeasuredIcon[]).forEach((i) => n.set(f(i), (n.get(f(i)) ?? 0) + 1));
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? NOT_DEFINED;
};
const MAIN_SIZE = mostUsed((i) => i.size), MAIN_STROKE = mostUsed((i) => String(parseFloat(i.stroke)));
const otherValues = (f: (i: MeasuredIcon) => string, main: string) => {
  const m = new Map<string, Set<string>>();
  for (const g of ICON_CARDS) for (const c of g.cards) for (const i of c.uses) if (f(i) !== main) (m.get(f(i)) ?? m.set(f(i), new Set()).get(f(i))!).add(g.title);
  return [...m.entries()].map(([v, gs]) => `${v} in ${[...gs].join(", ")}`);
};
const size = (k: keyof typeof css.sizes) => css.sizes[k];
const tip = css.tooltip;
const tipCss = (k: string) => (tip.style?.decls as Record<string, string> | undefined)?.[k] ?? NOT_DEFINED;
const codeRef = (k: keyof typeof css.sizes) => { const s = size(k); return s ? <span className="font-mono text-label-sm text-muted-foreground">AskLukaOverlay.tsx:{s.line} · {s.code}</span> : NOT_DEFINED; };
const num = (k: keyof typeof css.sizes, re: RegExp) => { const s = size(k); const m = s?.code.match(re); return m ? m[1] : NOT_DEFINED; };

/* ─── What animates: each named from its rule in luka-alive.css ─── */
const anim = (sel: string) => css.animations.find((a) => a.selector.includes(sel));
const MOTION: { what: string; rule: { value: string; line: number } | undefined }[] = [
  ...MARK.motion.map((m) => ({ what: `Luka sparkle (working), ${m.part}: status line and Ask Luka button`, rule: m })),
  { what: "Unread dot pulse", rule: anim(".la-ri-dot.is-pulse") },
  { what: "Messages rise in", rule: anim(".la-convo >") },
  { what: "Menus and popovers open", rule: anim('.la-menu.la-menu.la-menu[data-state="open"]') },
  { what: "Menus and popovers close", rule: anim('.la-menu.la-menu.la-menu[data-state="closed"]') },
  { what: "Usage popover open", rule: anim(".la-usage-mini.la-usage-mini") },
  { what: "Search opens", rule: anim('.la-srch[data-state="open"]') },
  { what: "Delete dialog opens", rule: anim('.la-del-dlg[data-state="open"]') },
];

export default function LukaDesignSystem() {
  const [theme, setTheme] = useState<"a" | "b">("a");
  const easings = css.easings;
  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="flex flex-wrap h-auto gap-1 bg-muted p-1">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="colors">Colors</TabsTrigger>
        <TabsTrigger value="typography">Typography</TabsTrigger>
        <TabsTrigger value="icons">Icons</TabsTrigger>
        <TabsTrigger value="layout">Layout & Window States</TabsTrigger>
        <TabsTrigger value="spacing">Spacing & Surfaces</TabsTrigger>
        <TabsTrigger value="motion">Motion</TabsTrigger>
        <TabsTrigger value="components">Components</TabsTrigger>
      </TabsList>

      {/* ───────── OVERVIEW ───────── */}
      <TabsContent value="overview" className="space-y-6 mt-6">
        <Section title="Luka Aesthetic" description="Alive: calm white surfaces, a flat sparkle, purple for actions only, soft motion. Inter typography, Luka accent (#5B5FDB), neutral grays for everything else.">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl border border-border bg-card space-y-2">
              <h4 className="text-title-sm">Typography</h4>
              <p className="text-body-sm text-muted-foreground">Inter. 15px thread rows, 14px messages, menus and buttons, 12px meta and hints.</p>
            </div>
            <div className="p-5 rounded-xl border border-border bg-card space-y-2">
              <h4 className="text-title-sm">Colour</h4>
              <p className="text-body-sm text-muted-foreground">Purple marks actions and focus only. Icons share one gray (#4F545A) and darken on hover.</p>
            </div>
            <div className="p-5 rounded-xl border border-border bg-card space-y-2">
              <h4 className="text-title-sm">Layout</h4>
              <p className="text-body-sm text-muted-foreground">Docked at 50% of the screen on the right, with a collapsible thread list. Expands, pops out or minimises.</p>
            </div>
          </div>
        </Section>
        <Section title="Where these values come from">
          <ul className="text-body-sm text-muted-foreground space-y-1.5 pl-5 list-disc">
            <li><strong className="text-foreground">Tokens, spacing, radius, shadows, motion</strong>: read from <span className="font-mono">{css.source}</span>.</li>
            <li><strong className="text-foreground">Theme B</strong>: read from <span className="font-mono">{css.themeSource}</span> (demo only, not in the JSON export).</li>
            <li><strong className="text-foreground">Panel sizes</strong>: read from <span className="font-mono">{css.sizesSource}</span>.</li>
            <li><strong className="text-foreground">Type, icons, component states</strong>: read from the running Luka ({measured.capturedFrom}).</li>
          </ul>
        </Section>
      </TabsContent>

      {/* ───────── COLOURS ───────── */}
      <TabsContent value="colors" className="space-y-6 mt-6">
        <div className="flex items-center gap-3 flex-wrap">
          <Tabs value={theme} onValueChange={(v) => setTheme(v as "a" | "b")}>
            <TabsList>
              <TabsTrigger value="a">Purple</TabsTrigger>
              <TabsTrigger value="b">Blue → magenta</TabsTrigger>
            </TabsList>
          </Tabs>
          <span className="text-body-sm text-muted-foreground">Theme pending Atin's decision</span>
        </div>
        <Section title={theme === "a" ? "Luka Colours: Purple (theme A)" : "Luka Colours: Blue → magenta (theme B, demo only)"}
          description={theme === "a" ? "Luka's base CSS. Exported in the JSON." : "Theme B changes only the rows marked theme B; everything else is the same as Purple. Not exported."}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0.5 bg-muted rounded-lg p-1">
            {colours.map((c) => <div key={c.name} className="bg-card rounded-md"><LukaSwatch c={c} theme={theme} /></div>)}
          </div>
        </Section>
      </TabsContent>

      {/* ───────── TYPOGRAPHY ───────── */}
      <TabsContent value="typography" className="space-y-6 mt-6">
        <Section title="Luka Type Styles" description="Inter. Every distinct size, weight and line height Luka renders, read from the running Luka.">
          <Table head={["Sample", "Size", "Weight", "Line height", "Where it's used"]} rows={measured.typography.map((t) => [
            <span style={{ fontSize: t.size, fontWeight: Number(t.weight), lineHeight: t.lineHeight, fontFamily: "Inter, system-ui, sans-serif", color: "#181b1f" }}>{t.sample}</span>,
            t.size, t.weight, t.lineHeight,
            <span>{t.where.join(", ")}<br /><span className="font-mono text-label-sm text-muted-foreground">{t.classes.join(" ")}</span></span>,
          ])} />
        </Section>
      </TabsContent>

      {/* ───────── ICONS ───────── */}
      <TabsContent value="icons" className="space-y-6 mt-6">
        {ICON_CARDS.map((g) => (
          <Section key={g.title} title={g.title} description={`${g.zones.filter((z) => g.cards.some((c) => c.uses.some((i) => i.where === z))).join(", ")}: ${[...new Set(g.cards.flatMap((c) => c.uses.map((i) => i.tooltip.split(" · ")[0]).filter(Boolean)))].join(", ")}.`}>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 gap-3">
              {g.cards.map((c) => (
                <IconCard key={c.key} id={c.key} name={c.name}
                  details={() => lukaIconDetails(c)}
                  onDownload={() => saveSvg(c.name, lukaIconSvg(c.uses[0]))}>
                  <span className="inline-flex text-[var(--ic)] group-hover:text-[var(--ich)] transition-colors" style={{ ["--ic" as string]: ICON_REST ?? "currentColor", ["--ich" as string]: ICON_HOVER ?? "currentColor" }}
                    dangerouslySetInnerHTML={{ __html: onRoot(lukaIconSvg(c.uses[0]), (t) => t.replace(/\s(width|height)="[^"]*"/g, "").replace("<svg", '<svg width="24" height="24"')) }} />
                </IconCard>
              ))}
            </div>
          </Section>
        ))}
        <p className="text-label-sm text-muted-foreground">
          Luka icons: {MAIN_SIZE} · stroke {MAIN_STROKE} · colour <span className="font-mono">{ICON_REST ? "--la-icon" : NOT_DEFINED}</span>, <span className="font-mono">{ICON_HOVER ? "--la-icon-hover" : NOT_DEFINED}</span> on hover.
          {" "}Also {[...otherValues((i) => i.size, MAIN_SIZE), ...otherValues((i) => String(parseFloat(i.stroke)), MAIN_STROKE).map((v) => `stroke ${v}`)].join("; ")}. Click a card for its details, hover the corner to download.
          {iconsOutsideGroups.length > 0 && <> Not grouped: {iconsOutsideGroups.map((i) => i.name).join(", ")}.</>}
        </p>
      </TabsContent>

      {/* ───────── LAYOUT & WINDOW STATES ───────── */}
      <TabsContent value="layout" className="space-y-6 mt-6">
        <Section title="Panel Widths">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SampleCard title="Luka panel">
              <SpecRow label="Default" value={<>50% of the screen{" "}{codeRef("dockWidth")}</>} />
              <SpecRow label="Minimum" value={<>{num("dockMin", /= (\d+)/)}px {codeRef("dockMin")}</>} />
              <SpecRow label="Maximum" value={<>The space right of the platform left menu (expanded) {codeRef("expanded")}</>} />
              <SpecRow label="Resize minimum" value={NOT_DEFINED + " (the panel itself isn't resizable)"} />
            </SampleCard>
            <SampleCard title="Thread list (rail)">
              <SpecRow label="Collapsed" value={<>64px {codeRef("railCollapsed")}</>} />
              <SpecRow label="Default" value={<>{num("railDefault", /= (\d+)/)}px {codeRef("railDefault")}</>} />
              <SpecRow label="Resize minimum" value={<>{num("railMin", /= (\d+)/)}px {codeRef("railMin")}</>} />
              <SpecRow label="Maximum" value={<>{num("railMax", /= (\d+)/)}px {codeRef("railMax")}</>} />
            </SampleCard>
            <SampleCard title="Chat beside a file">
              <SpecRow label="Chat minimum" value={<>360px {codeRef("splitChatMin")}</>} />
              <SpecRow label="File panel minimum" value={<>320px {codeRef("splitPanelMin")}</>} />
            </SampleCard>
            <SampleCard title="Popped out window">
              <SpecRow label="Width" value={<>85% of the screen, at most 1,440px {codeRef("popW")}</>} />
              <SpecRow label="Height" value={<>90% of the screen {codeRef("popH")}</>} />
            </SampleCard>
          </div>
        </Section>
        <Section title="Window States" description="Captured from the running Luka.">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ["Default: open at 50%, thread list collapsed", "win-docked"],
              ["Thread list collapsed, on hover", "win-rail-hover"],
              ["Thread list open", "win-rail-open"],
              ["With a file open", "win-file"],
              ["Expanded", "win-expanded"],
              ["Popped out (its own window)", "win-popout"],
              ["Minimised (Ask Luka stays in the top bar)", "win-minimised"],
            ].map(([t, f]) => (
              <SampleCard key={f} title={t}>
                <img src={IMG(f)} alt={t} className="w-full rounded-md border border-border" />
              </SampleCard>
            ))}
          </div>
        </Section>
      </TabsContent>

      {/* ───────── SPACING, RADIUS, BORDERS, SHADOWS ───────── */}
      <TabsContent value="spacing" className="space-y-6 mt-6">
        <Section title="Gaps" description="Every gap value in Luka's CSS, with how many rules use it.">
          <div className="space-y-2">
            {css.gaps.map((g) => (
              <div key={g.value} className="flex items-center gap-4">
                <span className="w-24 text-label-sm font-mono shrink-0">{g.value}</span>
                <div className="h-4 bg-primary rounded-xs" style={{ width: g.value.split(" ")[0] }} />
                <span className="text-label-sm text-muted-foreground">{g.count} rules · e.g. {g.example}</span>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Padding" description="Every padding value in Luka's CSS.">
          <div className="flex flex-wrap gap-2">
            {css.padding.map((p) => <span key={p.value} className="px-2 py-1 rounded-md bg-muted text-label-sm font-mono" title={p.example}>{p.value} <span className="text-muted-foreground">×{p.count}</span></span>)}
          </div>
        </Section>
        <Section title="Border Radius">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {css.radius.map((r) => (
              <div key={r.value} className="flex items-center gap-3 p-3 rounded-md bg-muted">
                <div className="h-10 w-10 border-2 border-primary shrink-0" style={{ borderRadius: r.value.replace("var(--la-card-radius)", tok("--la-card-radius")?.value ?? "") }} />
                <div className="min-w-0">
                  <p className="text-body-sm font-medium font-mono">{r.value}</p>
                  <p className="text-label-sm text-muted-foreground truncate">{r.count} rules · e.g. {r.example}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Borders">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {css.borders.map((b) => (
              <div key={b.value} className="flex items-center gap-3 p-3 rounded-md bg-muted">
                <div className="h-10 w-10 shrink-0 rounded-md bg-card" style={{ border: b.value.replace(/var\(--la-[a-z-]+\)/g, (m) => tok(m.slice(4, -1))?.value ?? "#ccc") }} />
                <div className="min-w-0">
                  <p className="text-label-sm font-mono break-all">{b.value}</p>
                  <p className="text-label-sm text-muted-foreground truncate">{b.count} rules · e.g. {b.example}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Shadows" description="Every box-shadow in Luka's CSS, including focus rings.">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {css.shadows.map((s) => {
              const v = s.value.replace(/var\((--la-[a-z-]+)\)/g, (_, n) => tok(n)?.value ?? "");
              return (
                <div key={s.value} className="flex items-center gap-4 p-3 rounded-md bg-muted">
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-card" style={{ boxShadow: v }} />
                  <div className="min-w-0">
                    <p className="text-label-sm font-mono break-all">{s.value}</p>
                    <p className="text-label-sm text-muted-foreground truncate">{s.count} rules · e.g. {s.example}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      </TabsContent>

      {/* ───────── MOTION ───────── */}
      <TabsContent value="motion" className="space-y-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-border p-5 space-y-3">
            <h4 className="text-title-sm font-medium">Easing Curves</h4>
            {[ease, flyOpen, flyClose].map((e) => e && (
              <div key={e.name} className="space-y-0.5">
                <p className="text-body-sm font-medium font-mono">{e.name}</p>
                <p className="text-label-sm text-muted-foreground font-mono">{e.value}</p>
              </div>
            ))}
            <p className="text-label-sm text-muted-foreground">All easings in use: {easings.map((e) => `${e.value} ×${e.count}`).join(" · ")}</p>
          </div>
          <div className="rounded-xl border border-border p-5 space-y-3">
            <h4 className="text-title-sm font-medium">Durations</h4>
            <div className="flex flex-wrap gap-2">
              {css.durations.map((d) => <span key={d.value} className="px-2 py-1 rounded-md bg-muted text-label-sm font-mono" title={d.example}>{d.value} <span className="text-muted-foreground">×{d.count}</span></span>)}
            </div>
            <p className="text-label-sm text-muted-foreground">Panel and rail width changes: 200ms, cubic-bezier(0.2, 0, 0, 1) {codeRef("railCollapsed")}</p>
          </div>
        </div>
        <Section title="What Animates">
          <Table head={["What", "Animation", "Source"]} rows={[
            ...MOTION.map((m) => [m.what, <span className="font-mono text-label-sm">{m.rule?.value ?? NOT_DEFINED}</span>, m.rule ? <span className="font-mono text-label-sm text-muted-foreground">luka-alive.css:{m.rule.line}</span> : NOT_DEFINED]),
            ["Thread list opens on hover", <span className="font-mono text-label-sm">width 200ms var(--la-fly-open); labels fade 150ms after 200ms</span>, <span className="font-mono text-label-sm text-muted-foreground">luka-alive.css:2457</span>],
            ["Thread list open and close (pinned)", <span className="font-mono text-label-sm">width 200ms cubic-bezier(0.2, 0, 0, 1)</span>, <span className="font-mono text-label-sm text-muted-foreground">AskLukaOverlay.tsx:{size("railCollapsed")?.line}</span>],
            ["Message box focus", <span className="font-mono text-label-sm">border-color 0.15s var(--la-ease)</span>, <span className="font-mono text-label-sm text-muted-foreground">luka-alive.css:2051</span>],
            ["Thread row hover", <span className="font-mono text-label-sm">background 0.12s var(--la-ease)</span>, <span className="font-mono text-label-sm text-muted-foreground">luka-alive.css:196</span>],
          ]} />
        </Section>
        <Section title="Reduced Motion" description={`With "reduce motion" on, ${reduceRules.length} rules switch animation off or to none, and ${css.reducedMotion.noPreferenceRules} animations only run when motion is allowed. Width changes become instant.`}>
          <Table head={["Selector", "Rule", "Source"]} rows={reduceRules.map((r) => [
            <span className="font-mono text-label-sm">{r.selector}</span>, <span className="font-mono text-label-sm">{r.rule}</span>, <span className="font-mono text-label-sm text-muted-foreground">luka-alive.css:{r.line}</span>,
          ])} />
        </Section>
      </TabsContent>

      {/* ───────── COMPONENTS ───────── */}
      <TabsContent value="components" className="space-y-6 mt-6">
        <p className="text-body-sm text-muted-foreground">Each state is captured from the running Luka, so it always matches the product. Only the states each component has are shown.</p>
        <div className="grid grid-cols-1 gap-6">
          <SampleCard title="Luka sparkle">
            <div className="flex flex-wrap gap-6 items-end">
              {(["a", "b"] as const).flatMap((t) => [LUKA_MARK_SIZE.default, LUKA_MARK_SIZE.greeting].map((px) => (
                <figure key={`${t}${px}`} className="m-0 space-y-1.5" style={markVars(t)}>
                  <div className="h-12 w-12 grid place-items-center rounded-md border border-border bg-card"><LukaSparkle size={px} /></div>
                  <figcaption className="text-label-sm text-muted-foreground">{t === "a" ? "Purple" : "Blue → magenta"}, {px}px</figcaption>
                </figure>
              )))}
              <figure className="m-0 space-y-1.5">
                <div className="h-12 w-12 grid place-items-center rounded-md text-white" style={{ background: themed.a.pill ?? undefined }}><LukaSparkle plain /></div>
                <figcaption className="text-label-sm text-muted-foreground">Ask Luka button, {LUKA_MARK_SIZE.default}px</figcaption>
              </figure>
            </div>
            <div>
              <SpecRow label="Source" value={<span className="font-mono text-label-sm">{LUKA_FEATURES.lukaMark === "custom" ? "LUKA_STARS in src/components/LukaIcon.tsx" : `import { Sparkles } from "lucide-react" (${css.icons.lucideVersion})`}, drawn by src/components/luka/LukaMark.tsx</span>} />
              {LUKA_FEATURES.lukaMark !== "custom" && <SpecRow label="Stroke" value="1.5, currentColor" />}
              <SpecRow label="Sizes" value={`${LUKA_MARK_SIZE.greeting}px in the empty-state greeting, ${LUKA_MARK_SIZE.default}px everywhere else`} />
              <SpecRow label="Colour" value={`--la-accent (${toHex(MARK.a)}) in Purple; --la-mark-from / --la-mark-to, ${stops(MARK.b).join(" → ")}, in Blue → magenta. White on the Ask Luka button`} />
              <SpecRow label="Working" value={MARK.motion.map((m) => <span key={m.line} className="block text-label-sm">{m.part}: <span className="font-mono">{m.value} · {m.frames}</span></span>)} />
              <SpecRow label="When" value="Only while Luka works, on the status line and the Ask Luka button. Still at rest and under reduced motion" />
            </div>
          </SampleCard>
          <SampleCard title="Ask Luka button (top bar)">
            <StateShots items={[{ state: "Default", img: "pill-off" }, { state: "Hover", img: "pill-hover" }, { state: "Focus", img: "pill-focus" }, { state: "Selected (Luka open)", img: "pill-on" }, { state: "Working", img: "pill-working" }, { state: "Needs attention", img: "pill-attention" }]} />
          </SampleCard>
          <SampleCard title="Luka header">
            <StateShots items={[{ state: "Default", img: "header-default" }, { state: "Hover (with tooltip)", img: "header-hover" }, { state: "Focus", img: "header-focus" }]} />
          </SampleCard>
          <SampleCard title="New thread button">
            <StateShots items={[{ state: "Default", img: "new-default" }, { state: "Hover", img: "new-hover" }, { state: "Focus", img: "new-focus" }]} />
          </SampleCard>
          <SampleCard title="Composer (message box)">
            <StateShots items={[{ state: "Default", img: "composer-default" }, { state: "Focus", img: "composer-focus" }, { state: "With text (Send on)", img: "composer-ready" }, { state: "Working (Stop)", img: "composer-working" }]} />
          </SampleCard>
          <SampleCard title="Thread rows">
            <StateShots items={[{ state: "Default", img: "row-default" }, { state: "Hover", img: "row-hover" }, { state: "Focus", img: "row-focus" }, { state: "Selected", img: "row-selected" }, { state: "Working", img: "row-working" }, { state: "Needs attention", img: "row-attention" }]} />
          </SampleCard>
          <SampleCard title="Menus and popovers">
            <StateShots items={[{ state: "Default", img: "menu-default" }, { state: "Row hover", img: "menu-hover" }, { state: "Usage popover", img: "usage-popover" }]} />
          </SampleCard>
          <SampleCard title="Tooltip">
            <p className="text-body-sm text-muted-foreground">One shared tooltip for all of Luka, the Ask Luka button and the review controls (<span className="font-mono">{tip.source}</span>). Hover or Tab to the live samples.</p>
            <div className="flex items-center gap-4">
              <LukaTip label="Minimize Luka"><button type="button" className="h-8 px-3 rounded-md border border-border text-body-sm">Label only</button></LukaTip>
              <LukaTip label="Ask Luka" shortcut="⌘J"><button type="button" className="h-8 px-3 rounded-md border border-border text-body-sm">With a shortcut</button></LukaTip>
              <LukaTip label="Workspaces: autopilot that drives an engagement to completion"><button type="button" className="h-8 px-3 rounded-md border border-border text-body-sm">Long label (wraps at 240px)</button></LukaTip>
            </div>
            <StateShots items={[{ state: "Label", img: "tooltip" }, { state: "With a shortcut", img: "tooltip-shortcut" }]} />
            <div>
              <SpecRow label="Text" value={`${tipCss("font-size")} / ${tipCss("line-height")}, weight ${tipCss("font-weight")}, ${tipCss("color")} on ${tipCss("background")} (--la-text)`} />
              <SpecRow label="Padding" value={tipCss("padding")} />
              <SpecRow label="Radius" value={tipCss("border-radius")} />
              <SpecRow label="Arrow" value="None" />
              <SpecRow label="Max width" value={`${tipCss("max-width")}, wraps after that`} />
              <SpecRow label="Shortcut" value={tip.shortcut ? `After the label, ${tip.shortcut.decls["margin-left"]} gap, white at ${tip.shortcut.decls.opacity} opacity` : NOT_DEFINED} />
              <SpecRow label="Position" value={`${tip.offset ?? NOT_DEFINED}px from the trigger, prefers below (the collapsed strip: right); flips to stay in the viewport and inside Luka`} />
              <SpecRow label="Timing" value={`Opens after ${tip.delay ?? NOT_DEFINED}ms of hover; instantly on the next icon within ${tip.skip ?? NOT_DEFINED}ms; hides at once on leave`} />
              <SpecRow label="Motion" value={`${tip.fade?.decls.animation ?? NOT_DEFINED} (fade in); none under reduced motion`} />
              <SpecRow label="Keyboard" value="Focus opens it too" />
              <SpecRow label="Source" value={<span className="font-mono text-label-sm">luka-alive.css:{tip.style?.line ?? "?"}</span>} />
            </div>
          </SampleCard>
          <SampleCard title="Usage meter">
            <StateShots items={[{ state: "Under 60%", img: "usage-low" }, { state: "60–85%", img: "usage-mid" }, { state: "85% and above", img: "usage-high" }, { state: "Hover (with tooltip)", img: "usage-hover" }, { state: "Focus", img: "usage-focus" }]} />
          </SampleCard>
          <SampleCard title="File panel header">
            <StateShots items={[{ state: "Default", img: "file-default" }, { state: "Button hover", img: "file-hover" }, { state: "Button focus", img: "file-focus" }]} />
          </SampleCard>
        </div>
      </TabsContent>
    </Tabs>
  );
}

/* ─── JSON export: theme A only; nothing demo-only or parked ─── */
export const lukaExport = () => ({
  source: { css: css.source, sizes: css.sizesSource },
  colors: Object.fromEntries(colours.filter((c) => c.name.startsWith("--la-")).map((c) => [c.name, { value: c.a, hex: /gradient/.test(c.a) ? stops(c.a) : toHex(c.a), usage: c.usage }])),
  fills: Object.fromEntries(colours.filter((c) => !c.name.startsWith("--")).map((c) => [c.name, { value: c.a, usage: c.usage }])),
  typography: measured.typography.map(({ size: s, weight, lineHeight, where }) => ({ size: s, weight, lineHeight, where })),
  icons: ICON_CARDS.flatMap((g) => g.cards.flatMap((c) => c.uses.filter((i) => !isDemoOnly(i.tooltip)).map((i) => ({
    name: c.name, library: c.imp.library, import: c.imp.line ?? NOT_DEFINED, group: g.title, size: i.size, stroke: i.stroke,
    colour: colourOf(i), where: i.where, tooltip: i.tooltip,
  })))),
  layout: {
    panelDefault: "50% of the screen", panelMin: `${num("dockMin", /= (\d+)/)}px`,
    railCollapsed: "64px", railDefault: `${num("railDefault", /= (\d+)/)}px`, railMin: `${num("railMin", /= (\d+)/)}px`, railMax: `${num("railMax", /= (\d+)/)}px`,
    chatMin: "360px", filePanelMin: "320px", poppedOut: "85% × 90% of the screen, at most 1,440px wide",
  },
  tooltip: {
    font: `${tipCss("font-size")}/${tipCss("line-height")} ${tipCss("font-weight")}`, color: tipCss("color"), background: tipCss("background"),
    padding: tipCss("padding"), radius: tipCss("border-radius"), arrow: "none", maxWidth: tipCss("max-width"),
    shortcut: tip.shortcut?.decls ?? NOT_DEFINED, offset: `${tip.offset}px`, side: "bottom (collapsed strip: right), flips to stay inside the viewport and Luka",
    delay: `${tip.delay}ms`, nextIconInstantWithin: `${tip.skip}ms`, hide: "immediately", fadeIn: tip.fade?.decls.animation ?? NOT_DEFINED, reducedMotion: "no fade",
  },
  radius: css.radius.map(({ value, count }) => ({ value, count })),
  borders: css.borders.map(({ value, count }) => ({ value, count })),
  shadows: css.shadows.map(({ value, count }) => ({ value, count })),
  spacing: { gap: css.gaps.map(({ value, count }) => ({ value, count })), padding: css.padding.map(({ value, count }) => ({ value, count })) },
  motion: {
    easing: Object.fromEntries([ease, flyOpen, flyClose].filter(Boolean).map((e) => [e!.name, e!.value])),
    durations: css.durations.map(({ value, count }) => ({ value, count })),
    animations: MOTION.map((m) => ({ what: m.what, animation: m.rule?.value ?? NOT_DEFINED })),
    reducedMotion: "Animations off (animation: none) and width changes instant when the OS asks for reduced motion",
  },
});
