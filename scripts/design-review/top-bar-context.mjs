// Luka top bar: Client › Engagement + accounting connection, on the live page.
//   node scripts/design-review/top-bar-context.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const OUT = path.resolve("design-review/top-bar-context");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const errors = [];
const checks = {};

const info = (p) => p.evaluate(() => {
  const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
  const vis = (s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none"; };
  const bar = document.querySelector(".la-bar"), name = document.querySelector(".la-bar .la-eng-pick-name");
  return {
    barText: [...bar.querySelectorAll("button, [tabindex]")].map((e) => e.getAttribute("aria-label") || e.textContent.trim()).filter(Boolean),
    label: document.querySelector(".la-bar .la-eng-pick")?.textContent.trim(),
    nameTruncated: name ? name.scrollWidth > name.clientWidth : null,
    logoShown: vis(".la-bar .la-conn"), logo: r(document.querySelector(".la-bar .la-conn img")), dot: vis(".la-bar .la-conn-dot"),
    typeShown: vis(".la-bar .la-eng-pick-ye"),
    winctl: r(document.querySelector(".la-winctl")), winctlRows: new Set([...document.querySelectorAll(".la-winctl button")].map((x) => Math.round(x.getBoundingClientRect().top))).size,
    pickRight: r(document.querySelector(".la-bar .la-eng"))?.x + r(document.querySelector(".la-bar .la-eng"))?.w,
    subRow: vis(".la-sub"), idShown: /AUD-/.test(bar.textContent),
  };
});
const hoverTip = async (p, sel) => {
  const bb = await p.locator(sel).first().boundingBox();
  await p.mouse.move(bb.x + 12, bb.y + bb.height + 30, { steps: 4 });
  await p.mouse.move(bb.x + Math.min(bb.width / 2, 40), bb.y + bb.height / 2, { steps: 6 });
  await p.waitForTimeout(1100);
  return p.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join(" | "));
};
const openLuka = async (url, w = 1440) => {
  const p = await ctx.newPage();
  await p.setViewportSize({ width: w, height: 900 });
  p.on("pageerror", (e) => errors.push(e.message));
  // Luka reopens in its last state; start every capture at the default size with the thread list open
  await p.addInitScript(() => { try { const k = "luka-last-v1"; const v = JSON.parse(localStorage.getItem(k) || "{}"); localStorage.setItem(k, JSON.stringify({ ...v, expanded: false })); } catch {} });
  await p.goto(url, { waitUntil: "networkidle" });
  await p.locator(".luka-hdr-btn").click(); await p.waitForSelector(".luka-alive .la-bar"); await p.waitForTimeout(900);
  await p.mouse.move(700, 880);
  return p;
};
const barShot = async (p, file) => {
  const L = await p.locator(".luka-alive").boundingBox();
  await p.screenshot({ path: path.join(OUT, file), clip: { x: L.x, y: L.y, width: L.width, height: 80 } });
};
const NPM = "http://localhost:5174/engagements/AUD-NPM-Dec312025/checklist/aud-form-410";

// 01 default Luka (thread list open)
let p = await openLuka(NPM);
checks.default = await info(p);
await barShot(p, "01-top-bar-default.png");
await p.screenshot({ path: path.join(OUT, "00-full-window-default.png") });
// 02 default width, thread list folded: room for the full Client › Engagement and the logo
await p.locator('.la-bar [aria-label="Collapse menu"]').click(); await p.waitForTimeout(500); await p.mouse.move(700, 880);
checks.listFolded = await info(p);
await barShot(p, "02-top-bar-list-folded.png");
// 03 Luka expanded, with the tooltips
await p.locator('.la-winctl [aria-label="Expand Luka"]').click(); await p.waitForTimeout(500); await p.mouse.move(700, 880);
checks.expanded = await info(p);
await barShot(p, "03-top-bar-luka-expanded.png");
checks.tipClient = await hoverTip(p, ".la-bar .la-eng-pick");
await barShot(p, "04-tooltip-full-name-and-id.png");
await p.mouse.move(700, 880); await p.waitForTimeout(400);
checks.tipLogo = await hoverTip(p, ".la-bar .la-conn");
await barShot(p, "04b-tooltip-connection.png");
await p.mouse.move(700, 880); await p.waitForTimeout(300);
// Picker still opens and lists engagements
await p.locator(".la-bar .la-eng-pick").click(); await p.waitForTimeout(300);
checks.pickerOpens = await p.locator(".la-eng-menu").isVisible();
await p.keyboard.press("Escape");
await p.close();

// 05 narrow: smaller screen (Luka at its 720px minimum, thread list open)
p = await openLuka(NPM, 1100);
checks.narrow1100 = await info(p);
await barShot(p, "05-top-bar-narrow.png");
await p.close();
p = await openLuka(NPM, 960);
checks.narrow960 = await info(p);
await barShot(p, "06-top-bar-narrowest.png");
await p.close();

// QuickBooks: no engagement in this demo data is connected to QuickBooks (all show Xero, as in the platform header),
// so there is no real QuickBooks case to capture. The 26px QuickBooks symbol path is in place.

checks.errors = errors;
await b.close();
console.log(JSON.stringify(checks, null, 1));
