// Section 4: Client › Engagement › source status; auto-select / auto-open / No engagement; long names; narrow initials.
// Usage: node scripts/design-review/client-engagement.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/luka-polish/4-client-engagement";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
async function session(width) {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.locator(".luka-alive").waitFor(); await p.waitForTimeout(900);
  return p;
}
const bar = (p) => p.evaluate(() => {
  const q = (s) => document.querySelector(`.luka-alive .la-bar-ctx ${s}`);
  const name = q(".la-crumb-seg.is-client .la-eng-pick-name");
  return { client: name?.innerText, eng: q(".la-crumb-seg.is-eng")?.innerText, engColor: q(".la-crumb-seg.is-eng .la-eng-pick-ye") && getComputedStyle(q(".la-crumb-seg.is-eng .la-eng-pick-ye")).color,
    src: q(".la-src")?.innerText, srcLabel: q(".la-src")?.getAttribute("aria-label"), menu: document.querySelector(".luka-alive .la-crumb-menu")?.getAttribute("aria-label") ?? null,
    nameW: name ? Math.round(name.getBoundingClientRect().width) : null, truncated: name ? name.scrollWidth > name.clientWidth : null, initials: q(".la-crumb-initials")?.innerText ?? null };
});
const menuRows = (p) => p.evaluate(() => [...document.querySelectorAll(".luka-alive .la-crumb-menu .la-eng-opt")].map((o) => o.innerText.replace(/\n/g, " | ")));
const shot = async (p, n) => { const r = await p.locator(".luka-alive").boundingBox(); await p.screenshot({ path: `${OUT}/${n}.png`, clip: { x: r.x, y: r.y, width: r.width, height: 420 } }); };
const chooseClient = async (p, name) => {
  await p.locator(".luka-alive .la-crumb-seg.is-client").click(); await p.waitForTimeout(250);
  await p.locator(".luka-alive .la-eng-search input").fill(name); await p.waitForTimeout(150);
  await p.locator(".luka-alive .la-eng-search input").press("Enter"); await p.waitForTimeout(500);
};
const p = await session(1440);
await p.locator(".luka-alive .la-crumb-seg.is-client").click(); await p.waitForTimeout(300);
out.clientMenu = (await menuRows(p)).slice(0, 14);
await shot(p, "1-client-menu"); await p.keyboard.press("Escape"); await p.waitForTimeout(300);
await chooseClient(p, "Harbor Freight"); out.one = await bar(p); await p.mouse.move(700, 800); await p.waitForTimeout(300); await shot(p, "2-one-engagement-auto-selected");
await chooseClient(p, "Shipping Line"); out.several = await bar(p); out.severalRows = await menuRows(p); await shot(p, "3-several-menu-opens");
await p.locator(".luka-alive .la-crumb-menu .la-eng-opt").first().click(); await p.waitForTimeout(400); out.severalPicked = await bar(p);
await chooseClient(p, "Tofino"); out.none = await bar(p); await p.mouse.move(700, 800); await p.waitForTimeout(300); await shot(p, "4-none-no-engagement");
await p.locator(".luka-alive .la-crumb-seg.is-eng").click(); await p.waitForTimeout(400); out.noneRows = await menuRows(p); await shot(p, "5-none-create-engagement"); await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// Source states
await chooseClient(p, "Northline"); out.connected = await bar(p); await p.mouse.move(700, 800); await p.waitForTimeout(300); await shot(p, "6-source-connected-long-name");
await chooseClient(p, "Source 40"); out.csv = await bar(p); await p.mouse.move(700, 800); await p.waitForTimeout(300); await shot(p, "7-source-csv-only");
await chooseClient(p, "Tofino"); out.noData = await bar(p); await shot(p, "8-source-no-data");
// Long name tooltip
await chooseClient(p, "Northline"); await p.locator(".luka-alive .la-crumb-seg.is-client").hover(); await p.waitForTimeout(900);
out.longTip = await p.locator(".la-tooltip").last().innerText().catch(() => null); await shot(p, "9-long-name-tooltip");
// Create engagement navigates to the platform page
await p.locator(".luka-alive .la-crumb-seg.is-eng").click(); await p.waitForTimeout(300);
await p.locator(".luka-alive .la-crumb-menu .la-eng-opt.is-create").click(); await p.waitForTimeout(800); out.createUrl = new URL(p.url()).pathname;
// Narrow Luka
const n = await session(1300);
out.narrowLukaW = Math.round((await n.locator(".luka-alive").boundingBox()).width);
await chooseClient(n, "Northline"); await n.mouse.move(400, 800); await n.waitForTimeout(400);
out.narrowFolded = await bar(n); await shot(n, "10-narrow-initials");
await n.locator(".luka-alive .la-crumb-initials").click(); await n.waitForTimeout(400);
out.narrowExpanded = await bar(n); await shot(n, "11-narrow-expanded");
await n.locator(".luka-alive .la-crumb-seg.is-eng").click(); await n.waitForTimeout(400); out.narrowMenu = await menuRows(n); await shot(n, "12-narrow-expanded-dropdown");
await n.keyboard.press("Escape"); await n.waitForTimeout(200);
await n.mouse.move(400, 800); await n.waitForTimeout(500); await n.locator("body").click({ position: { x: 300, y: 850 } }).catch(() => {}); await n.waitForTimeout(500);
out.narrowAfterLeave = await bar(n); await shot(n, "13-narrow-folds-on-leave");
console.log(JSON.stringify(out, null, 1));
await b.close();
