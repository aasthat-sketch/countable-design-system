// Luka top bar: the Client › Engagement breadcrumb as the selector, on the live page.
//   node scripts/design-review/breadcrumb-selector.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/breadcrumb-selector");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const errors = [], c = {};
const p = await ctx.newPage();
p.on("pageerror", (e) => errors.push(e.message));
await p.addInitScript(() => { try { const k = "luka-last-v1"; const v = JSON.parse(localStorage.getItem(k) || "{}"); localStorage.setItem(k, JSON.stringify({ ...v, expanded: false })); } catch {} });
await p.goto(`${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForSelector(".luka-alive .la-bar"); await p.waitForTimeout(900);
// Room for the whole breadcrumb: fold the thread list
await p.locator('.la-bar [aria-label="Collapse menu"]').click(); await p.waitForTimeout(400);
await p.mouse.move(700, 880);
const crumb = () => p.evaluate(() => ({
  client: document.querySelector(".la-crumb .is-client .la-eng-pick-name")?.textContent,
  eng: document.querySelector(".la-crumb .is-eng .la-eng-pick-ye")?.textContent,
  logo: !!document.querySelector(".la-bar .la-conn"),
}));
const menu = () => p.evaluate(() => {
  const m = document.querySelector(".la-crumb-menu");
  return m ? { label: m.getAttribute("aria-label"), search: !!m.querySelector("input"), rows: [...m.querySelectorAll(".la-eng-opt")].map((o) => o.textContent.trim() + (o.getAttribute("aria-selected") === "true" ? " ✓" : "")), focus: document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent?.trim() } : null;
});
const shot = async (file, h = 80) => {
  const L = await p.locator(".luka-alive").boundingBox();
  await p.screenshot({ path: path.join(OUT, file), clip: { x: L.x, y: L.y, width: Math.min(L.width, 760), height: h } });
};
c.preselected = await crumb();
await shot("01-preselected-engagement.png");
// Client menu
await p.locator(".la-crumb .is-client").click(); await p.waitForTimeout(300);
c.clientMenu = await menu();
await shot("02-client-menu.png", 330);
// Client only
await p.locator(".la-crumb-menu .la-eng-opt", { hasText: "Client only" }).click(); await p.waitForTimeout(300);
c.afterClientOnly = { ...(await crumb()), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
await p.mouse.move(700, 880); await p.waitForTimeout(200);
await shot("03-client-only.png");
// Engagement menu from Client only, pick the audit back
await p.locator(".la-crumb .is-eng").click(); await p.waitForTimeout(300);
c.engMenuNPM = await menu();
await shot("04-engagement-menu.png", 220);
await p.locator(".la-crumb-menu .la-eng-opt").first().click(); await p.waitForTimeout(300);
c.backToAudit = await crumb();
// Search another client from the client menu (Shipping Line)
await p.locator(".la-crumb .is-client").click(); await p.waitForTimeout(250);
await p.keyboard.type("Shipping"); await p.waitForTimeout(250);
c.search = await menu();
await p.locator(".la-crumb-menu .la-eng-opt").first().click(); await p.waitForTimeout(300);
c.shipping = await crumb();
// Same-client engagement switch
await p.locator(".la-crumb .is-eng").click(); await p.waitForTimeout(300);
c.engMenuSL = await menu();
await shot("05-switch-engagement-same-client.png", 330);
// Keyboard: arrow to second, Enter
await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
c.keyboardSwitch = await crumb();
// Esc closes and returns focus
await p.locator(".la-crumb .is-eng").click(); await p.waitForTimeout(250);
await p.keyboard.press("Escape"); await p.waitForTimeout(200);
c.escape = { open: !!(await menu()), focus: await p.evaluate(() => document.activeElement?.className), lukaOpen: await p.locator(".luka-alive").isVisible() };
// Tooltips
const tip = async (sel) => {
  const bb = await p.locator(sel).boundingBox();
  await p.mouse.move(bb.x + 10, bb.y + 60, { steps: 4 });
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 6 }); await p.waitForTimeout(1100);
  return p.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join(" | "));
};
c.tipEng = await tip(".la-crumb .is-eng");
await shot("06-tooltip-engagement-id.png", 110);
await p.mouse.move(700, 880); await p.waitForTimeout(400);
c.tipClient = await tip(".la-crumb .is-client");
// Page follows: reload the engagement page → preselected again
await p.goto(`${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForSelector(".luka-alive .la-bar"); await p.waitForTimeout(900);
c.reloadPreselect = await crumb();
// Narrow: client segment only, its menu still lists engagements
await p.setViewportSize({ width: 960, height: 900 }); await p.waitForTimeout(500);
c.narrow = await p.evaluate(() => ({ engSeg: getComputedStyle(document.querySelector(".la-crumb .is-eng")).display, winctlRows: new Set([...document.querySelectorAll(".la-winctl button")].map((x) => Math.round(x.getBoundingClientRect().top))).size }));
await p.locator(".la-crumb .is-client").click(); await p.waitForTimeout(300);
c.narrowMenu = await menu();
await shot("07-narrow-client-menu.png", 330);
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
