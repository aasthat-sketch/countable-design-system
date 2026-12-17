// Luka opens at 50% docked right (never full screen); Expand → full, Collapse → 50%.
//   node scripts/design-review/luka-open-size.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/luka-open-size");
fs.mkdirSync(OUT, { recursive: true });
const URL_ = `${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`;
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errors = [], c = {};
p.on("pageerror", (e) => errors.push(e.message));
// The stored state that used to reopen Luka full screen
await p.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("luka-last-v1", JSON.stringify({ expanded: true, tab: "threads" })); sessionStorage.setItem("seeded", "1"); } });
await p.goto(URL_, { waitUntil: "load" });
const geo = () => p.evaluate(() => {
  const L = document.querySelector(".luka-alive"); if (!L || getComputedStyle(L).visibility === "hidden") return null;
  const r = L.getBoundingClientRect(), hdr = document.querySelector(".header-wrapper").getBoundingClientRect(), content = document.querySelector(".layout-content").getBoundingClientRect();
  return { left: Math.round(r.left), width: Math.round(r.width), pctOfWindow: Math.round((r.width / innerWidth) * 100), gapRight: Math.round(innerWidth - r.right), gapBottom: Math.round(innerHeight - r.bottom), gapTop: Math.round(r.top - hdr.bottom), contentLeft: Math.round(content.left), expandLabel: document.querySelector(".la-winctl [aria-label$='Luka'][aria-pressed]")?.getAttribute("aria-label") };
});
const openLuka = async () => { await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForSelector(".luka-alive .la-bar"); await p.waitForTimeout(700); await p.mouse.move(300, 600); };
const full = (f) => p.screenshot({ path: path.join(OUT, f) });

await openLuka();
c.firstOpenWithOldStoredExpanded = await geo();
await full("01-open-50-docked-right.png");
// Page behind: visible and scrollable
const scroll = await p.evaluate(() => {
  const el = document.elementFromPoint(600, 600);
  let s = el; while (s && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
  return { underPointer: el?.closest(".luka-alive") ? "luka" : "page", scroller: s ? (s.className || s.tagName).toString().slice(0, 40) : "document", before: s ? s.scrollTop : scrollY };
});
await p.mouse.move(600, 600); await p.mouse.wheel(0, 900); await p.waitForTimeout(400);
scroll.after = await p.evaluate(() => { const el = document.elementFromPoint(600, 600); let s = el; while (s && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s ? s.scrollTop : scrollY; });
c.pageBehind = scroll;
await full("02-page-behind-scrolled.png");
// Expand → full; Collapse → 50%
await p.locator('.la-winctl [aria-label="Expand Luka"]').click(); await p.waitForTimeout(500);
c.expanded = await geo();
await full("03-expanded-full-width.png");
await p.locator('.la-winctl [aria-label="Collapse Luka"]').click(); await p.waitForTimeout(500);
c.collapsed = await geo();
// Expanded, then closed and reopened → 50%
await p.locator('.la-winctl [aria-label="Expand Luka"]').click(); await p.waitForTimeout(400);
await p.locator('.la-winctl [aria-label="Close Luka"]').click(); await p.waitForTimeout(500);
await openLuka();
c.reopenAfterClosingExpanded = await geo();
// Expanded, then page reload → 50%
await p.locator('.la-winctl [aria-label="Expand Luka"]').click(); await p.waitForTimeout(400);
c.storedAfterExpand = await p.evaluate(() => localStorage.getItem("luka-last-v1"));
await p.reload({ waitUntil: "load" });
await openLuka();
c.reopenAfterReload = await geo();
// Minimize keeps the user's current size (it is not a new open)
await p.locator('.la-winctl [aria-label="Expand Luka"]').click(); await p.waitForTimeout(400);
await p.locator('.la-winctl [aria-label="Minimize Luka"]').click(); await p.waitForTimeout(500);
await p.locator(".luka-hdr-btn").click(); await p.waitForTimeout(700);
c.restoreFromMinimize = await geo();
await p.locator('.la-winctl [aria-label="Collapse Luka"]').click().catch(() => {}); await p.waitForTimeout(400);
// Smaller window
await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(500);
c.at1280 = await geo();
await full("04-open-1280.png");
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
