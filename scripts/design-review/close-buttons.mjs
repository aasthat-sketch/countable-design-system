// Section 2: Luka close unchanged; file/details panels close with a panel-close icon; pop-out window has no Luka close.
// Usage: node scripts/design-review/close-buttons.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/luka-polish/2-close-buttons";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(900);
const shot = async (n) => { const r = await p.locator(".luka-alive").boundingBox(); await p.screenshot({ path: `${OUT}/${n}.png`, clip: r }); };
const winctl = () => p.evaluate(() => [...document.querySelectorAll(".luka-alive .la-winctl button")].map((x) => x.getAttribute("aria-label")));
out.winctl = await winctl();
// Open a chat with a file and open the file
await p.locator(".luka-alive .la-fly-mid").hover(); await p.waitForTimeout(600);
await p.locator(".luka-alive .la-fly-pin").click(); await p.waitForTimeout(400);
await p.locator(".luka-alive .la-rail .luka-thread-item", { hasText: "Bank Reconciliation: October" }).first().click(); await p.waitForTimeout(1500);
const card = p.locator(".luka-alive .la-file-card", { hasText: "Bank statement" }).first();
await card.scrollIntoViewIfNeeded(); await card.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(900);
const close = p.locator('.luka-alive [aria-label="Close file"]');
out.fileClose = { count: await close.count(), svg: await close.locator("svg").getAttribute("class") };
await close.hover(); await p.waitForTimeout(900);
await shot("1-file-panel-close");
const tip = await p.locator(".la-tooltip").last().innerText().catch(() => null); out.fileTip = tip;
await close.click(); await p.waitForTimeout(500);
out.fileClosed = (await p.locator('.luka-alive [aria-label="Close file"]').count()) === 0;
// Details panel
const det = p.locator('.luka-alive [aria-label="Details"]').first();
if (await det.count()) { await det.click(); await p.waitForTimeout(600);
  const dc = p.locator('.luka-alive [aria-label="Close details"]'); out.detailsSvg = await dc.locator("svg").getAttribute("class");
  await dc.hover(); await p.waitForTimeout(900); await shot("2-details-close"); out.detailsTip = await p.locator(".la-tooltip").last().innerText().catch(() => null); }
// Pop-out window
const pop = await ctx.newPage(); pop.on("pageerror", (e) => out.errors.push(String(e)));
await pop.goto(`${BASE}/luka`, { waitUntil: "load" }); await pop.locator(".luka-alive").waitFor({ timeout: 60000 }); await pop.waitForTimeout(1200);
out.popoutWinctl = await pop.evaluate(() => [...document.querySelectorAll(".luka-alive .la-winctl button")].map((x) => x.getAttribute("aria-label")));
await pop.screenshot({ path: `${OUT}/3-popout-no-close.png`, clip: { x: 0, y: 0, width: 1440, height: 120 } });
console.log(JSON.stringify(out, null, 1));
await b.close();
