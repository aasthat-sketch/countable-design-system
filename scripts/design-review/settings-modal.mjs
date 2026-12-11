// Luka footer (Settings left, Usage right) and the Settings modal over the platform.
//   node scripts/design-review/settings-modal.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/settings-modal");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
const errors = [], c = {};
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => { if (m.type() === "error" || /Warning/.test(m.text())) errors.push("console: " + m.text().slice(0, 160)); });
await p.goto(`${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1200);
const L = await p.locator(".luka-alive").boundingBox();
const btns = (sel) => p.evaluate((s) => [...document.querySelectorAll(`${s} button`)].map((e) => { const r = e.getBoundingClientRect(); return { label: e.getAttribute("aria-label"), x: Math.round(r.left), y: Math.round(r.top), meter: !!e.querySelector(".la-meter"), fill: e.querySelector(".la-meter > span")?.style.width }; }), sel);
const tip = async (loc) => {
  const bb = await loc.boundingBox();
  await p.mouse.move(bb.x + 200, bb.y - 120, { steps: 4 }); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 6 }); await p.waitForTimeout(1100);
  return p.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join(" | "));
};
const away = async () => { await p.mouse.move(1000, 500); await p.waitForTimeout(350); };
const lukaState = () => p.evaluate(() => ({ width: Math.round(document.querySelector(".luka-alive").getBoundingClientRect().width), rail: !!document.querySelector(".la-rail-foot"), crumb: document.querySelector(".la-crumb .la-eng-pick-name")?.textContent }));
const dlg = () => p.evaluate(() => {
  const d = document.querySelector('[role="dialog"][data-state="open"]'); if (!d) return null;
  const r = d.getBoundingClientRect(), ov = document.querySelector('[data-state="open"].fixed.inset-0');
  const sc = d.querySelector(".overflow-y-auto");
  return { title: d.querySelector("h2")?.textContent, w: Math.round(r.width), h: Math.round(r.height), maxH: Math.round(innerHeight * 0.8), overlayCovers: ov ? `${Math.round(ov.getBoundingClientRect().width)}x${Math.round(ov.getBoundingClientRect().height)}` : null,
    tabs: [...d.querySelectorAll('[role="tab"]')].map((t) => t.textContent + (t.getAttribute("aria-selected") === "true" ? " ✓" : "")), orientation: d.querySelector('[role="tablist"]')?.getAttribute("aria-orientation"),
    scrolls: sc ? sc.scrollHeight > sc.clientHeight : false, close: d.querySelector("button.absolute")?.textContent.trim(), focusIn: d.contains(document.activeElement), sections: [...d.querySelectorAll('[role="tabpanel"]:not([hidden]) [data-settings-section], [role="tabpanel"]:not([hidden]) button .text-sm')].map((e) => e.getAttribute("data-settings-section") || e.textContent).slice(0, 6) };
});

// 01 Footer, menu open
c.footer = await btns(".la-rail-foot .la-foot-icons");
await away();
await p.screenshot({ path: path.join(OUT, "01-footer-menu-open.png"), clip: { x: L.x, y: L.y + L.height - 120, width: 320, height: 120 } });
c.tipSettings = await tip(p.locator('.la-rail-foot [aria-label="Settings"]')); await away(); await p.waitForTimeout(500);
c.tipUsage = await tip(p.locator(".la-rail-foot .la-usage-b"));
if (!c.tipUsage) { await away(); await p.waitForTimeout(600); c.tipUsage = await tip(p.locator(".la-rail-foot .la-usage-b")); }
await p.screenshot({ path: path.join(OUT, "02-usage-tooltip.png"), clip: { x: L.x, y: L.y + L.height - 140, width: 420, height: 140 } });
await away();
// 03 Usage popover (unchanged), beside the menu
await p.locator(".la-rail-foot .la-usage-b").click(); await p.waitForTimeout(450);
c.popover = await p.evaluate(() => document.querySelector(".la-usage-mini")?.innerText.replace(/\s+/g, " "));
await p.screenshot({ path: path.join(OUT, "03-usage-popover.png"), clip: { x: L.x, y: L.y + L.height - 300, width: 760, height: 300 } });
// "See all" → modal on Usage; close returns focus to Usage
const before = await lukaState();
await p.locator(".la-usage-mini-all").click(); await p.waitForTimeout(600);
c.seeAll = await dlg();
await p.screenshot({ path: path.join(OUT, "05-modal-usage.png") });
await p.keyboard.press("Escape"); await p.waitForTimeout(500);
c.seeAllClose = { open: !!(await dlg()), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")), luka: await lukaState(), lukaBefore: before };
// Settings → modal on General; keyboard
await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(600);
c.general = await dlg();
await p.screenshot({ path: path.join(OUT, "04-modal-general.png") });
// arrow keys on tabs
await p.locator('[role="tab"]', { hasText: "General" }).focus();
await p.keyboard.press("ArrowDown"); await p.waitForTimeout(200);
c.arrowDown = await p.evaluate(() => document.activeElement?.textContent + " selected=" + document.activeElement?.getAttribute("aria-selected"));
await p.keyboard.press("ArrowDown"); await p.waitForTimeout(250);
c.help = await dlg();
await p.screenshot({ path: path.join(OUT, "06-modal-help-feedback.png") });
// focus trap: Tab 25 times stays inside
let outside = 0; for (let i = 0; i < 25; i++) { await p.keyboard.press("Tab"); if (!(await p.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')))) outside++; }
c.focusTrapEscapes = outside;
// backdrop click closes, focus back to Settings
await p.mouse.click(30, 450); await p.waitForTimeout(500);
c.backdropClose = { open: !!(await dlg()), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
// X closes
await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(500);
await p.locator('[role="dialog"] button.absolute').click(); await p.waitForTimeout(500);
c.xClose = { open: !!(await dlg()), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };

// Collapsed menu footer
await p.locator('.la-bar [aria-label="Collapse menu"]').click(); await p.waitForTimeout(600); await away();
c.strip = await btns(".la-fly-foot .la-foot-icons");
await p.screenshot({ path: path.join(OUT, "07-footer-menu-collapsed.png"), clip: { x: L.x, y: L.y + L.height - 140, width: 140, height: 140 } });
await p.locator('.la-fly-foot [aria-label="Settings"]').click(); await p.waitForTimeout(500);
c.stripSettings = !!(await dlg());
await p.keyboard.press("Escape"); await p.waitForTimeout(400);
c.stripFocus = await p.evaluate(() => document.activeElement?.getAttribute("aria-label") + " in strip=" + !!document.activeElement?.closest(".la-fly-foot"));
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
