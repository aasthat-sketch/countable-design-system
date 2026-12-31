// Luka left menu footer: Usage, Settings, Help as compact icons, on the live page.
//   node scripts/design-review/rail-footer-icons.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/rail-footer-icons");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
const errors = [], c = {};
p.on("pageerror", (e) => errors.push(e.message));
await p.addInitScript(() => { try { const k = "luka-last-v1"; const v = JSON.parse(localStorage.getItem(k) || "{}"); localStorage.setItem(k, JSON.stringify({ ...v, expanded: false })); } catch {} });
await p.goto(`${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1200);
const L = await p.locator(".luka-alive").boundingBox();
const foot = (sel) => p.evaluate((s) => {
  const g = document.querySelector(s); if (!g) return null;
  return [...g.querySelectorAll("button")].map((e) => { const r = e.getBoundingClientRect(); return { label: e.getAttribute("aria-label"), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), text: e.textContent.trim() }; });
}, sel);
const rect = (s) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) }; }, s);
const tip = async (loc, dx = 0) => {
  const bb = await loc.boundingBox();
  await p.mouse.move(bb.x + 200, bb.y - 120, { steps: 4 }); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 6 }); await p.waitForTimeout(1100);
  return p.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join(" | "));
};
const shot = (file, x, y, w, h) => p.screenshot({ path: path.join(OUT, file), clip: { x, y, width: w, height: h } });

// Open menu
c.open = await foot(".la-rail-foot .la-foot-icons");
c.openOneLine = new Set(c.open.map((b) => b.y)).size === 1;
await p.mouse.move(1000, 500);
await shot("01-menu-open-footer.png", L.x, L.y + L.height - 160, 360, 160);
c.tips = [];
for (const lab of ["Usage", "Settings", "Help"]) {
  const loc = lab === "Usage" ? p.locator(".la-rail-foot .la-usage-b") : p.locator(`.la-rail-foot [aria-label="${lab}"]`);
  c.tips.push(await tip(loc));
  if (lab === "Settings") await shot("02-tooltip-settings.png", L.x, L.y + L.height - 160, 360, 160);
  await p.mouse.move(1000, 500); await p.waitForTimeout(350);
}
// Usage panel opens beside the menu
await p.locator(".la-rail-foot .la-usage-b").click(); await p.waitForTimeout(450);
const rail = await rect(".la-rail"), pop = await rect(".la-usage-mini");
c.usageOpen = { rail, pop, besideNotOver: pop.left >= rail.right, gap: pop.left - rail.right };
await shot("03-usage-beside-menu.png", L.x, L.y + L.height - 300, 800, 300);
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
c.usageEscFocus = await p.evaluate(() => document.activeElement?.getAttribute("aria-label"));

// Collapsed menu
await p.locator('.la-bar [aria-label="Collapse menu"]').click(); await p.waitForTimeout(600); await p.mouse.move(1000, 500); await p.waitForTimeout(500);
c.strip = await foot(".la-fly-foot .la-foot-icons");
c.stripRect = await rect(".la-fly");
await shot("04-collapsed-menu-footer.png", L.x, L.y + L.height - 200, 140, 200);
c.stripTip = await tip(p.locator('.la-fly-foot [aria-label="Settings"]'));
await shot("05-collapsed-tooltip.png", L.x, L.y + L.height - 200, 260, 200);
await p.mouse.move(1000, 500); await p.waitForTimeout(600);
// Usage from the collapsed menu: keyboard (no hover-open), then mouse
await p.locator(".la-fly-foot .la-usage-b").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(450);
const fly = await rect(".la-fly"), pop2 = await rect(".la-usage-mini");
c.stripUsage = { fly, pop: pop2, besideNotOver: pop2 && pop2.left >= fly.right, gap: pop2 && pop2.left - fly.right };
await shot("06-collapsed-usage-beside.png", L.x, L.y + L.height - 300, 520, 300);
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// Mouse: the strip has already grown open (hovering Pinned), then click Usage
await p.locator('.la-fly-row[aria-label="Pinned"]').hover(); await p.waitForTimeout(500);
c.peekBeforeClick = await p.evaluate(() => document.querySelector(".la-fly")?.classList.contains("is-open"));
await p.locator(".la-fly-foot .la-usage-b").click(); await p.waitForTimeout(500);
const fly2 = await rect(".la-fly"), pop3 = await rect(".la-usage-mini");
c.stripUsageMouse = { fly: fly2, pop: pop3, besideNotOver: pop3 && pop3.left >= fly2.right, gap: pop3 && pop3.left - fly2.right };
await shot("07-collapsed-usage-mouse.png", L.x, L.y + L.height - 300, 520, 300);
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// Settings opens settings
await p.locator('.la-fly-foot [aria-label="Settings"]').focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(500);
c.settingsOpens = await p.evaluate(() => !!document.querySelector('[aria-label*="Settings" i][role="dialog"], .la-settings, .la-set-head'));
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
