// Luka brief 8: top bar without ⋯; Expand click as before, hover menu (Expand/Restore ⇧⌘\, Open in new window).
// Usage: node scripts/design-review/luka-brief-8.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-8";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const away = () => p.mouse.move(700, 600);
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
// Open a thread so Share shows
await L(".la-fly-mid").hover(); await p.waitForTimeout(500); await L(".la-fly-menu").click(); await p.waitForTimeout(500);
await L(".la-rail").getByText("Bank Reconciliation: October 2026").first().click(); await p.waitForTimeout(1200); await away(); await p.waitForTimeout(300);
const barClip = async (h = 64) => { const bar = await L(".la-bar").boundingBox(); return { x: bar.x + bar.width - 300, y: bar.y, width: 300, height: h }; };
const items = () => p.evaluate(() => [...document.querySelectorAll(".luka-alive .la-bar-acts > *, .luka-alive .la-winctl > *")].map((e) => e.getAttribute("aria-label") || e.className));
out.bar = { items: await items(), more: await L('[aria-label="More"]').count() };
await p.screenshot({ path: `${OUT}/1-top-bar-rest.png`, clip: await barClip() });
const ex = L(".la-winctl .la-icon-btn[aria-keyshortcuts]");
const menu = p.locator(".la-expand-menu");
// Hover < 300ms: nothing; ≥ 300ms: the menu, no tooltip
const bb = await ex.boundingBox();
await p.mouse.move(bb.x + 16, bb.y + 16, { steps: 4 }); await p.waitForTimeout(200);
out.at200ms = await menu.count();
await p.waitForTimeout(400);
const mb = await menu.boundingBox();
out.menu = { open: await menu.count(), rows: await menu.locator("[role=menuitem]").allInnerTexts(), rightAligned: Math.round((mb.x + mb.width) - (bb.x + bb.width)), below: Math.round(mb.y - (bb.y + bb.height)), tooltip: await p.locator("[role=tooltip]").allInnerTexts(), focus: await p.evaluate(() => document.activeElement?.className?.toString().slice(0, 30)) };
await p.screenshot({ path: `${OUT}/2-hover-menu-50.png`, clip: await barClip(200) });
// Into the menu: stays open; leave both: closes after ~200ms
await p.mouse.move(mb.x + 40, mb.y + 20, { steps: 6 }); await p.waitForTimeout(400);
out.stayInMenu = await menu.count();
await away(); await p.waitForTimeout(120); out.at120msAfterLeave = await menu.count();
await p.waitForTimeout(300); out.afterLeave = await menu.count();
// Click: expands as today (and the menu doesn't open)
await ex.click(); await p.waitForTimeout(700);
out.afterClick = { pressed: await ex.getAttribute("aria-pressed"), menuWhilePointerStays: await menu.count() };
await away(); await p.waitForTimeout(300);
// Hover when expanded: Restore
const bb2 = await ex.boundingBox();
await p.mouse.move(bb2.x + 16, bb2.y + 16, { steps: 4 }); await p.waitForTimeout(600);
out.expandedRows = await menu.locator("[role=menuitem]").allInnerTexts();
await p.screenshot({ path: `${OUT}/3-hover-menu-expanded-restore.png`, clip: await barClip(200) });
// Esc closes it
await p.keyboard.press("Escape"); await p.waitForTimeout(300); out.escCloses = (await menu.count()) === 0;
await away(); await p.waitForTimeout(400);
// Shortcut toggles back; keyboard ↓ opens, Esc closes
await p.keyboard.press("Meta+Shift+Backslash"); await p.waitForTimeout(600);
out.shortcut = await ex.getAttribute("aria-pressed");
await ex.focus(); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(400);
out.keyboard = { open: await menu.count(), focused: await p.evaluate(() => document.activeElement?.textContent?.trim()) };
await p.keyboard.press("Escape"); await p.waitForTimeout(300); out.keyboardEsc = await menu.count();
// Enter on the icon still expands
await ex.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(500); out.enter = await ex.getAttribute("aria-pressed");
await p.keyboard.press("Meta+Shift+Backslash"); await p.waitForTimeout(500);
// Open in new window
const bb3 = await ex.boundingBox(); await p.mouse.move(bb3.x + 16, bb3.y + 16, { steps: 4 }); await p.waitForTimeout(600);
const [pop] = await Promise.all([ctx.waitForEvent("page", { timeout: 15000 }).catch(() => null), menu.locator("[role=menuitem]", { hasText: "Open in new window" }).click()]);
if (pop) {
  await pop.waitForLoadState("load"); await pop.waitForTimeout(2500);
  out.popout = { url: pop.url().replace(BASE, ""), luka: await pop.locator(".luka-alive").count() };
  await pop.screenshot({ path: `${OUT}/4-after-open-in-new-window.png` });
} else out.popout = "no new page";
console.log(JSON.stringify(out, null, 1));
await b.close();
