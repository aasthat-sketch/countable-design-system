// Luka design system: reads type styles and icons from the running Luka (computed styles, not hand-typed),
// and captures every component and window state as an image for the Luka tab on /design-system.
// Re-run after any Luka UI change:  node scripts/design-system/capture-luka.mjs [baseUrl]
// Writes src/pages/design-system/luka-measured.json and public/design-system/luka/*.png
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const IMG = "public/design-system/luka";
mkdirSync(IMG, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const fails = {}, errors = [], images = [];
const step = async (name, fn) => { try { await fn(); } catch (e) { fails[name] = String(e).split("\n")[0]; } };

const newPage = async ({ dev = {}, w = 1440, h = 900, q = "", path = "dashboard" } = {}) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.addInitScript((d) => { localStorage.setItem("luka-intro-seen-v1", "1"); sessionStorage.setItem("luka-dev-v1", JSON.stringify({ role: "super-admin", ...d })); if (d.button === "attention") sessionStorage.setItem("luka-features-demo-v1", JSON.stringify({ attentionBadge: true })); }, dev);
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(`${BASE}/${path}${q}`, { waitUntil: "load" });
  // The dev toggles panel is demo-only: keep it out of the captures
  await p.addStyleTag({ content: ".luka-dev{display:none!important}" });
  return { ctx, p };
};
const openLuka = async (p) => {
  await p.locator(".luka-pill").click({ timeout: 60000 });
  await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(900);
};
const pinRail = async (p) => { const k = p.locator('.luka-alive [aria-label="Keep sidebar open"]').first(); if (await k.count()) { await k.click(); await p.waitForTimeout(500); } };
// Keyboard focus (so :focus-visible applies), then park the mouse away
const kbFocus = async (p, loc) => { await p.mouse.move(2, 898); await p.keyboard.press("Shift"); await loc.focus(); await p.waitForTimeout(200); };
const shot = async (p, file, loc, pad = 8, extra = {}) => {
  await p.waitForTimeout(250);
  const r = await loc.boundingBox();
  const left = Math.min(extra.left || 0, Math.max(0, r.x - pad));
  const clip = { x: Math.max(0, r.x - pad) - left, y: Math.max(0, r.y - pad - (extra.top || 0)), width: r.width + pad * 2 + (extra.right || 0) + left, height: r.height + pad * 2 + (extra.top || 0) + (extra.bottom || 0) };
  await p.screenshot({ path: `${IMG}/${file}.png`, clip });
  images.push(file);
};

/* ── Type and icons: walk what Luka renders across a few scenes ── */
const typeMap = new Map(), iconMap = new Map();
const harvest = async (p, scene) => {
  const res = await p.evaluate(() => {
    const roots = [...document.querySelectorAll(".luka-alive, .la-menu, .la-usage-mini, .la-usage-pop, .la-tooltip, .la-srch, .luka-pill")];
    const seen = new Set(); const type = []; const icons = [];
    const zone = (el) => {
      const z = [["la-srch", "Search"], ["luka-thread-item", "Thread row"], ["la-hdr-win", "Window controls"], ["la-file-head", "File panel header"], ["la-file-page", "File panel"], ["la-details", "Details panel"], ["la-ptop", "Rail"], ["la-bar", "Header"], ["la-rail", "Rail"], ["la-fly", "Rail (collapsed)"], ["la-composer-wrap", "Composer"], ["la-msg-acts", "Message row"], ["la-msg", "Message"], ["la-file", "File panel"], ["la-usage-mini", "Usage popover"], ["la-menu", "Menu"], ["la-welcome", "New thread"], ["luka-thread-item", "Thread row"], ["la-tooltip", "Tooltip"], ["luka-pill", "Top bar"]];
      for (const [c, n] of z) if (el.closest(`.${c}`)) return n;
      return "Panel";
    };
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
    for (const root of roots) for (const el of [root, ...root.querySelectorAll("*")]) {
      if (seen.has(el) || !vis(el)) continue; seen.add(el);
      if (el.matches("svg.lucide")) {
        const name = [...el.classList].find((c) => c.startsWith("lucide-") && c !== "lucide-icon")?.slice(7) || "custom";
        const host = el.closest("button, a, [role=menuitem], [role=tab], [title], [aria-label]");
        const cs = getComputedStyle(el);
        icons.push({ svg: el.outerHTML.replace(/\sclass="[^"]*"/, "").replace(/\sstyle="[^"]*"/, ""), name, size: `${Math.round(el.getBoundingClientRect().width)}px`, stroke: cs.strokeWidth, color: cs.color, where: zone(el), tip: host?.getAttribute("aria-label") || host?.getAttribute("title") || host?.textContent?.trim().slice(0, 40) || "" });
        continue;
      }
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (!own || el.closest("svg")) continue;
      const cs = getComputedStyle(el);
      const cls = [...el.classList].find((c) => /^(la-|luka-)/.test(c)) || [...(el.parentElement?.classList || [])].find((c) => /^(la-|luka-)/.test(c)) || el.tagName.toLowerCase();
      type.push({ size: cs.fontSize, weight: cs.fontWeight, lh: cs.lineHeight, cls, where: zone(el), sample: el.textContent.trim().slice(0, 48) });
    }
    return { type, icons };
  });
  for (const t of res.type) {
    const k = `${t.size}|${t.weight}|${t.lh}`;
    const e = typeMap.get(k) || { size: t.size, weight: t.weight, lineHeight: t.lh, where: new Set(), classes: new Set(), sample: t.sample };
    e.where.add(t.where); e.classes.add(t.cls); typeMap.set(k, e);
  }
  for (const i of res.icons) {
    const k = `${i.name}|${i.where}`;
    const e = iconMap.get(k) || { name: i.name, size: i.size, stroke: i.stroke, color: i.color, where: i.where, tips: new Set(), svg: i.svg };
    if (i.tip) e.tips.add(i.tip); iconMap.set(k, e);
  }
  return scene;
};

/* ── Scene 1: docked, collapsed rail (the default open) ── */
{
  const { ctx, p } = await newPage();
  await openLuka(p);
  await step("win-docked", async () => { await p.mouse.move(200, 600); await p.screenshot({ path: `${IMG}/win-docked.png` }); images.push("win-docked"); });
  await harvest(p, "docked");
  await step("rail-fly", async () => { await p.locator(".luka-alive .la-fly").first().hover(); await p.waitForTimeout(600); await harvest(p, "fly"); await p.screenshot({ path: `${IMG}/win-rail-hover.png` }); images.push("win-rail-hover"); await p.mouse.move(200, 600); await p.waitForTimeout(400); });
  await pinRail(p);
  await step("win-rail-open", async () => { await p.mouse.move(200, 600); await p.screenshot({ path: `${IMG}/win-rail-open.png` }); images.push("win-rail-open"); });
  await harvest(p, "rail");

  // Header: the context bar plus the window controls (Minimize, Expand, Close)
  const hdrClip = async () => p.evaluate(() => {
    const a = document.querySelector(".luka-alive .la-bar").getBoundingClientRect(), w = document.querySelector(".luka-alive .la-hdr-win").getBoundingClientRect();
    const x = Math.min(a.left, w.left), y = Math.min(a.top, w.top);
    return { x, y, width: Math.max(a.right, w.right) - x, height: Math.max(a.bottom, w.bottom) - y };
  });
  const hdrShot = async (file, bottom = 0) => { await p.waitForTimeout(250); const c = await hdrClip(); await p.screenshot({ path: `${IMG}/${file}.png`, clip: { ...c, height: c.height + bottom } }); images.push(file); };
  await step("header", async () => {
    await p.mouse.move(200, 600); await hdrShot("header-default");
    const btn = p.locator('.luka-alive .la-hdr-win [aria-label="Minimize Luka"]').first();
    await btn.hover(); await p.waitForTimeout(800); await harvest(p, "tip");
    await hdrShot("header-hover", 40);
    await shot(p, "tooltip", p.locator(".la-tooltip").last(), 10);
    await kbFocus(p, btn); await p.waitForTimeout(700); await hdrShot("header-focus", 40);
  });
  // Expanded, then back
  await step("win-expanded", async () => {
    await p.mouse.move(200, 600);
    await p.locator('.luka-alive .la-hdr-win [aria-label="Expand Luka"]').first().click(); await p.waitForTimeout(900);
    await p.mouse.move(2, 898); await p.screenshot({ path: `${IMG}/win-expanded.png` }); images.push("win-expanded");
    await p.locator('.luka-alive .la-hdr-win [aria-label="Restore Luka"]').first().click({ force: true }); await p.waitForTimeout(900);
    await p.keyboard.press("Escape"); await p.mouse.move(200, 600); await p.waitForTimeout(400);
  });
  // New thread
  await step("newthread", async () => {
    const n = p.locator('.luka-alive [aria-label="New thread"]').first();
    await p.mouse.move(200, 600); await shot(p, "new-default", n);
    await n.hover(); await shot(p, "new-hover", n);
    await kbFocus(p, n); await p.waitForTimeout(700); await shot(p, "new-focus", n, 8, { bottom: 36, left: 40, right: 40 });
  });
  // Thread rows
  await step("rows", async () => {
    const rows = p.locator(".luka-alive .la-rail .luka-thread-item");
    const idx = await rows.evaluateAll((els) => ({
      normal: els.findIndex((r) => !r.classList.contains("is-active") && !r.querySelector(".la-ri-dot")),
      attn: els.findIndex((r) => r.querySelector(".la-ri-dot")),
    }));
    const r = rows.nth(idx.normal);
    await p.mouse.move(200, 600); await shot(p, "row-default", r, 4);
    await r.hover(); await shot(p, "row-hover", r, 4);
    await kbFocus(p, r); await shot(p, "row-focus", r, 4);
    await p.mouse.move(200, 600);
    if (idx.attn >= 0) await shot(p, "row-attention", rows.nth(idx.attn), 4);
  });
  // Composer: default, focus
  await step("composer", async () => {
    const c = p.locator(".luka-alive .la-composer-wrap").first();
    await p.mouse.move(200, 600); await shot(p, "composer-default", c, 4);
    await kbFocus(p, p.locator(".luka-alive textarea").last()); await shot(p, "composer-focus", c, 4);
    await p.locator(".luka-alive textarea").last().fill("Reconcile the bank account for October"); await shot(p, "composer-ready", c, 4);
  });
  // Working: send, then capture the composer (Stop) and the selected, working row
  await step("working", async () => {
    await p.keyboard.press("Enter"); await p.waitForTimeout(500);
    const c = p.locator(".luka-alive .la-composer-wrap").first();
    await p.mouse.move(200, 600); await shot(p, "composer-working", c, 4);
    await shot(p, "row-working", p.locator(".luka-alive .la-rail .luka-thread-item.is-active").first(), 4);
    await harvest(p, "working");
    await p.locator(".luka-alive .la-msg-acts.is-luka").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(1500);
    await shot(p, "row-selected", p.locator(".luka-alive .la-rail .luka-thread-item.is-active").first(), 4);
    await harvest(p, "reply");
  });
  // Menu: filter menu with a hovered row
  await step("menu", async () => {
    await p.locator('.luka-alive .la-rail [data-sec="recents"]').first().hover(); await p.waitForTimeout(200);
    await p.locator('.luka-alive .la-rail [aria-label^="Filter Recents"]').first().click(); await p.waitForTimeout(400);
    const m = p.locator(".la-menu[role=menu]").last();
    await p.mouse.move(2, 898); await shot(p, "menu-default", m, 12);
    await m.locator("[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox]").nth(1).hover(); await shot(p, "menu-hover", m, 12);
    await harvest(p, "menu");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  });
  // Usage meter and popover
  await step("usage", async () => {
    const u = p.locator(".luka-alive .la-rail-foot button.la-usage-b").first();
    await p.mouse.move(200, 600); await shot(p, "usage-default", u, 6);
    await u.hover(); await p.waitForTimeout(700); await shot(p, "usage-hover", u, 6, { top: 40, left: 120, right: 120 });
    await kbFocus(p, u); await shot(p, "usage-focus", u, 6);
    await u.click(); await p.waitForTimeout(500);
    await shot(p, "usage-popover", p.locator(".la-usage-mini").last(), 12);
    await harvest(p, "usage");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  });
  // File panel header
  await step("file", async () => {
    await p.locator('.luka-alive button[aria-label="Search"]:visible').first().click(); await p.waitForTimeout(500);
    await harvest(p, "search");
    await p.getByRole("tab", { name: /Artifacts/ }).click(); await p.waitForTimeout(300);
    await p.locator(".la-srch [data-type]").first().click(); await p.waitForTimeout(1400);
    const h = p.locator(".luka-alive .la-file-head").first();
    await p.mouse.move(200, 600); await shot(p, "file-default", h, 0);
    const btn = h.locator("button").last();
    await btn.hover(); await p.waitForTimeout(300); await shot(p, "file-hover", h, 0);
    await kbFocus(p, btn); await p.waitForTimeout(700); await shot(p, "file-focus", h, 0, { bottom: 36, left: 40 });
    await harvest(p, "file");
    await p.mouse.move(200, 600); await p.screenshot({ path: `${IMG}/win-file.png` }); images.push("win-file");
  });
  // Minimised
  await step("win-minimised", async () => {
    await p.keyboard.press("Escape"); await p.mouse.move(200, 600);
    await p.locator('.luka-alive .la-hdr-win [aria-label="Minimize Luka"]').first().click({ force: true }); await p.waitForTimeout(900);
    await p.mouse.move(2, 898); await p.screenshot({ path: `${IMG}/win-minimised.png` }); images.push("win-minimised");
  });
  await ctx.close();
}

/* ── Top-bar Ask Luka button: each state from the dev State toggle ── */
for (const st of ["off", "working", "attention", "on"]) {
  await step(`pill-${st}`, async () => {
    const { ctx, p } = await newPage({ dev: { button: st } });
    const pill = p.locator(".luka-pill"); await pill.waitFor({ timeout: 60000 }); await p.mouse.move(2, 898); await p.waitForTimeout(600);
    await shot(p, `pill-${st}`, pill, 12);
    if (st === "off") {
      await harvest(p, "pill");
      await pill.hover(); await p.waitForTimeout(300); await shot(p, "pill-hover", pill, 12);
      // The tooltip with a shortcut (Ask Luka ⌘J), with its trigger
      await p.waitForTimeout(500);
      await shot(p, "tooltip-shortcut", pill, 8, { bottom: 36, left: 10, right: 10 });
      await kbFocus(p, pill); await shot(p, "pill-focus", pill, 12);
    }
    await ctx.close();
  });
}

/* ── Usage dial levels ── */
for (const [lvl, pct] of [["low", 25], ["mid", 70], ["high", 92]]) {
  await step(`dial-${lvl}`, async () => {
    const { ctx, p } = await newPage({ q: `?usagePct=${pct}` });
    await openLuka(p); await pinRail(p); await p.mouse.move(200, 600);
    await shot(p, `usage-${lvl}`, p.locator(".luka-alive .la-rail-foot button.la-usage-b").first(), 6);
    await ctx.close();
  });
}

/* ── Popped out (the Luka-only page a popped-out window loads) ── */
await step("win-popout", async () => {
  const { ctx, p } = await newPage({ path: "luka", w: 1224, h: 810 });
  await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(900);
  await p.mouse.move(2, 808); await p.screenshot({ path: `${IMG}/win-popout.png` }); images.push("win-popout");
  await ctx.close();
});
/* ── Themed values: computed under theme A (base) and theme B (demo switch) ── */
const themed = {};
for (const th of ["a", "b"]) {
  await step(`theme-${th}`, async () => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript((t) => { localStorage.setItem("luka-intro-seen-v1", "1"); sessionStorage.setItem("luka-theme-demo-v1", t); }, th);
    const p = await ctx.newPage(); await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
    await openLuka(p); await pinRail(p);
    await p.locator(".luka-alive textarea").last().fill("x"); await p.waitForTimeout(300);
    themed[th] = await p.evaluate(() => {
      const root = document.querySelector(".luka-alive"), v = (n) => getComputedStyle(root).getPropertyValue(n).trim();
      const bg = (q) => { const e = document.querySelector(q); return e ? getComputedStyle(e).backgroundImage !== "none" ? getComputedStyle(e).backgroundImage : getComputedStyle(e).backgroundColor : null; };
      return {
        accent: v("--la-accent"), mark: `${v("--la-mark-from")} → ${v("--la-mark-to")}`, focus: v("--la-focus"), fieldFocus: v("--la-field-focus-line"), borderAccent: v("--la-border-accent"),
        pill: bg(".luka-pill"), newThread: bg('.luka-alive [aria-label="New thread"]'), send: bg(".luka-alive .luka-send-btn.enabled"),
        selectedRow: bg(".luka-alive .la-rail .luka-thread-item.is-active"),
      };
    });
    await ctx.close();
  });
}
await b.close();

const px = (v) => parseFloat(v) || 0;
const typography = [...typeMap.values()]
  .map((e) => ({ size: e.size, weight: e.weight, lineHeight: e.lineHeight, where: [...e.where].sort(), classes: [...e.classes].slice(0, 6), sample: e.sample }))
  .sort((a, b) => px(b.size) - px(a.size) || Number(b.weight) - Number(a.weight));
const icons = [...iconMap.values()].map((e) => ({ name: e.name, size: e.size, stroke: e.stroke, color: e.color, where: e.where, tooltip: [...e.tips].slice(0, 3).join(" · "), svg: e.svg }))
  .sort((a, b) => a.where.localeCompare(b.where) || a.name.localeCompare(b.name));
writeFileSync("src/pages/design-system/luka-measured.json", JSON.stringify({ capturedFrom: "/dashboard at 1440×900", themed, typography, icons, images: images.sort() }, null, 1) + "\n");
console.log(JSON.stringify({ errors, fails, images: images.length, typography: typography.length, icons: icons.length }, null, 1));
