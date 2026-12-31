// One icon-button style across Luka: every icon button at default, hover and pressed/selected, as a sheet,
// plus a measured audit (icon set, size, stroke, button size, radius, border, colours per state).
//   node scripts/design-review/icon-buttons.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/icon-buttons");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 160)); });
const ICON_BTNS = `.luka-alive :is(.la-mode-btn, .la-strip-btn, .la-icon-btn, .la-foot-btn, .la-msg-act, .lc-icon, .la-c-row .la-chip[aria-label], .la-file-pane .la-btn-sec[aria-label], .la-doc-btn, .la-btn-new, .luka-send-btn, .la-file-pane .la-btn-pri[aria-label])`;
const measure = (el) => el.evaluate((btn) => {
  const r = btn.getBoundingClientRect(), cs = getComputedStyle(btn), svg = btn.querySelector("svg");
  const cls = String(svg?.getAttribute("class") || "");
  return { label: btn.getAttribute("aria-label"), set: cls.includes("lucide") ? "lucide" : cls.includes("la-usage-dial") ? "dial (custom)" : "other",
    icon: svg ? Math.round(svg.getBoundingClientRect().width) : null, stroke: svg ? getComputedStyle(svg.querySelector("path,circle,line,rect,polyline") || svg).strokeWidth : null,
    btn: `${Math.round(r.width)}x${Math.round(r.height)}`, radius: cs.borderRadius, border: cs.borderTopStyle === "none" || cs.borderTopWidth === "0px" ? "none" : `${cs.borderTopWidth}`, bg: cs.backgroundColor, color: cs.color };
});
const sheet = [];
const audit = [];
const grab = async (loc, group) => {
  const n = await loc.count();
  for (let i = 0; i < n; i++) {
    const el = loc.nth(i);
    if (!(await el.isVisible())) continue;
    await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(150);
    const bb = await el.boundingBox();
    const hit = await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.getAttribute("aria-label") ?? null, [bb.x + bb.width / 2, bb.y + bb.height / 2]);
    const clip = { x: bb.x - 8, y: bb.y - 8, width: bb.width + 16, height: bb.height + 16 };
    await p.mouse.move(5, 895); await p.waitForTimeout(250);
    const m0 = await measure(el);
    const d = await p.screenshot({ clip });
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 4 }); await p.waitForTimeout(300);
    const m1 = await measure(el);
    const h = await p.screenshot({ clip });
    await p.mouse.down(); await p.waitForTimeout(150);
    const m2 = await measure(el);
    const a = await p.screenshot({ clip });
    await p.mouse.move(5, 895, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(250); // released away: no click
    sheet.push({ group, label: m0.label, imgs: [d, h, a].map((x) => x.toString("base64")) });
    audit.push({ group, hit, ...m0, hoverBg: m1.bg, hoverColor: m1.color, pressedBg: m2.bg, pressedColor: m2.color });
  }
};
await p.goto(`${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1400);
await grab(p.locator(".luka-alive .la-mode-btn"), "Rail");
await grab(p.locator(".luka-alive .la-btn-new"), "Rail");
await grab(p.locator(".luka-alive .la-foot-icons .la-foot-btn"), "Rail footer");
await grab(p.locator(".luka-alive .la-bar .la-icon-btn, .luka-alive .la-winctl .la-icon-btn"), "Header");
await grab(p.locator(".luka-alive .lc-icon, .luka-alive .la-c-row .la-chip[aria-label]"), "Composer");
// Send enabled
await p.locator(".luka-alive textarea").first().fill("Summarise the trial balance");
await grab(p.locator(".luka-alive .luka-send-btn"), "Composer");
await p.locator(".luka-alive textarea").first().fill("");
// Usage open = selected state
await p.locator(".la-foot-icons .la-usage-b").click(); await p.waitForTimeout(400);
const ub = await p.locator(".la-foot-icons .la-usage-b").boundingBox();
const usageOpen = (await p.screenshot({ clip: { x: ub.x - 8, y: ub.y - 8, width: ub.width + 16, height: ub.height + 16 } })).toString("base64");
const usageOpenM = await measure(p.locator(".la-foot-icons .la-usage-b"));
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// Focus ring follows the radius
await p.keyboard.press("Shift"); await p.locator('.la-foot-icons [aria-label="Settings"]').focus(); await p.waitForTimeout(200);
const sb = await p.locator('.la-foot-icons [aria-label="Settings"]').boundingBox();
const focusImg = (await p.screenshot({ clip: { x: sb.x - 8, y: sb.y - 8, width: sb.width + 16, height: sb.height + 16 } })).toString("base64");
const focusM = await p.locator('.la-foot-icons [aria-label="Settings"]').evaluate((e) => ({ ring: getComputedStyle(e).boxShadow, radius: getComputedStyle(e).borderRadius, focused: document.activeElement === e }));
// A thread with a document open: chat actions + document panel
await p.goto(`${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1400);
await p.getByText("Bank Reconciliation: October 2026").first().click(); await p.waitForTimeout(700);
await p.locator(".luka-alive .la-msg").last().hover(); await p.waitForTimeout(200);
await grab(p.locator(".luka-alive .la-msg-act").nth(-2), "Chat actions");
await grab(p.locator(".luka-alive .la-msg-act").last(), "Chat actions");
{ const fc = p.locator(".la-file-card", { hasText: "Bank statement" }).first(); await fc.scrollIntoViewIfNeeded().catch(() => {}); await fc.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(900); }
await grab(p.locator(".luka-alive .la-file-pane :is(.la-btn-sec[aria-label], .la-btn-pri[aria-label], .la-doc-btn)"), "Document panel");
await grab(p.locator(".luka-alive .la-strip-btn:not(.la-fly-fade)"), "Rail (collapsed)");
const rows = sheet.map((s) => `<tr><td class=g>${s.group}</td><td class=l>${s.label}</td>${s.imgs.map((i) => `<td><img src="data:image/png;base64,${i}"></td>`).join("")}</tr>`).join("");
const html = `<style>body{font:13px Inter,system-ui;margin:16px;color:#181b1f}td{padding:2px 10px;vertical-align:middle}.g{color:#7d8288}.l{min-width:190px}img{width:48px;height:48px;image-rendering:auto}th{text-align:left;color:#7d8288;font-weight:500;padding:4px 10px}</style>
<table><tr><th>Area</th><th>Button</th><th>Default</th><th>Hover</th><th>Pressed / selected</th></tr>${rows}
<tr><td class=g>Rail footer</td><td class=l>Usage, popover open (selected)</td><td><img src="data:image/png;base64,${usageOpen}"></td></tr>
<tr><td class=g>Rail footer</td><td class=l>Settings, keyboard focus</td><td><img src="data:image/png;base64,${focusImg}"></td></tr></table>`;
const sp = await ctx.newPage(); await sp.setContent(html); await sp.screenshot({ path: path.join(OUT, "icon-buttons-sheet.png"), fullPage: true });
// Context shots
await p.goto(`${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1400); await p.mouse.move(5, 895);
await p.screenshot({ path: path.join(OUT, "luka-overview.png") });
await b.close();
console.log(JSON.stringify({ audit, usageOpen: { bg: usageOpenM.bg, color: usageOpenM.color }, focus: focusM, errors }, null, 1));
