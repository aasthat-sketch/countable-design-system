// Left panel: Threads/Workspaces switch, compact New thread row, search and filter bar.
// Usage: node scripts/design-review/left-panel-search.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/left-panel-search";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(900);
const shot = async (n) => { const r = await p.locator(".luka-alive").boundingBox(); await p.screenshot({ path: `${OUT}/${n}.png`, clip: { x: r.x, y: r.y, width: 720, height: r.height } }); };
const rows = () => p.evaluate(() => [...document.querySelectorAll(".luka-alive .luka-thread-item")].filter((r) => r.offsetParent).map((r) => r.innerText.split("\n")[0]));
const listTop = () => p.evaluate(() => Math.round((document.querySelector(".luka-alive .la-reel .la-sec, .luka-alive .la-reel .la-empty-note")?.getBoundingClientRect().top) ?? -1));

// 1. Collapsed rail: active mode icon + New thread icon
out.collapsed = await p.evaluate(() => ({
  modeIcons: document.querySelectorAll(".luka-alive .la-fly .la-mode-one button").length,
  modeLabel: document.querySelector(".luka-alive .la-fly .la-mode-one button")?.getAttribute("aria-label"),
  newBg: getComputedStyle(document.querySelector(".luka-alive .la-fly .la-fly-row.is-new")).backgroundColor,
}));
await shot("1-collapsed");
// 2. Hover-expanded
const m = await p.locator(".luka-alive .la-fly-mid").boundingBox();
await p.mouse.move(m.x + 30, m.y + 30); await p.waitForTimeout(700);
await shot("2-hover-expanded");
// 3. Pinned: switch and tools row
await p.locator(".luka-alive .la-fly-pin").click(); await p.waitForTimeout(500); await p.mouse.move(1300, 450);
out.top = await p.evaluate(() => {
  const seg = document.querySelector(".luka-alive .la-rail .la-seg2"), on = seg.querySelector(".is-on"), off = seg.querySelector(".la-seg2-btn:not(.is-on)");
  const row = document.querySelector(".luka-alive .la-rail .luka-thread-item");
  const nb = document.querySelector(".luka-alive .la-rail .la-new-c");
  return { segH: seg.offsetHeight, rowH: row.offsetHeight, on: on.innerText + " " + getComputedStyle(on).color, off: off.innerText + " " + getComputedStyle(off).color,
    newBtn: `${nb.offsetWidth}x${nb.offsetHeight} bg ${getComputedStyle(nb).backgroundColor} color ${getComputedStyle(nb).color}`,
    tools: [...document.querySelectorAll(".luka-alive .la-rail .la-tools > button")].map((x) => x.getAttribute("aria-label") || x.innerText) };
});
out.fullCount = (await rows()).length;
const top0 = await listTop();
await shot("3-pinned");
// 4. Search: opens under the row, pushes the list, autofocus, filters by name and content
await p.locator('.luka-alive .la-rail [aria-label="Search chats"]').first().click(); await p.waitForTimeout(350);
out.search = { focused: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")), pushedBy: (await listTop()) - top0 };
await p.keyboard.type("cheque"); await p.waitForTimeout(200);
out.search.content = await rows();
await shot("4-search-content");
await p.locator(".luka-alive .la-find-field input").fill("aged"); await p.waitForTimeout(200);
out.search.name = await rows();
await p.locator(".luka-alive .la-find-field input").fill("deferred revenue"); await p.waitForTimeout(200);
out.search.empty = await p.locator(".luka-alive .la-reel .la-empty-note").innerText().catch(() => null);
await shot("5-no-chats-found");
await p.keyboard.press("Escape"); await p.waitForTimeout(350);
out.search.afterEsc = { open: await p.locator(".luka-alive .la-find").count(), count: (await rows()).length, focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")), rail: await p.locator(".luka-alive .la-rail").getAttribute("class") };
// 5. Filters
const fbtn = p.locator(".luka-alive .la-rail .la-filter-btn");
await fbtn.click(); await p.waitForTimeout(250);
out.filter = { items: await p.locator('[role="menu"] [role="menuitem"]').allInnerTexts() };
await shot("6-filter-menu");
await p.locator('[role="menuitem"]', { hasText: "Last 7 days" }).click(); await p.waitForTimeout(350);
out.filter.last7 = await rows();
out.filter.dot = await p.locator(".luka-alive .la-filter-dot").count();
await fbtn.click(); await p.waitForTimeout(200);
await p.locator('[role="menuitem"]', { hasText: "By client" }).hover(); await p.waitForTimeout(350);
out.filter.clients = await p.locator('[role="menu"]').last().locator('[role="menuitem"]').allInnerTexts();
await shot("7-client-picker");
await p.locator('[role="menu"]').last().locator('[role="menuitem"]', { hasText: "Harbor Freight Logistics LLC" }).click(); await p.waitForTimeout(350);
out.filter.chips = await p.locator(".luka-alive .la-chipf").allInnerTexts();
out.filter.last7Harbor = await rows();
await p.locator('.luka-alive .la-rail [aria-label="Search chats"]').first().click(); await p.waitForTimeout(300);
await p.keyboard.type("over 90"); await p.waitForTimeout(200);
out.filter.searchWithin = await rows();
await p.mouse.move(1300, 450); await shot("8-search-within-filters");
await p.locator('.luka-alive [aria-label="Clear search"]').click(); await p.waitForTimeout(200);
await p.locator('.luka-alive [aria-label="Remove filter: Last 7 days"]').click(); await p.waitForTimeout(200);
await p.locator('.luka-alive [aria-label="Remove filter: Harbor Freight Logistics LLC"]').click(); await p.waitForTimeout(400);
out.filter.restored = { count: (await rows()).length, bar: await p.locator(".luka-alive .la-find").count(), dot: await p.locator(".luka-alive .la-filter-dot").count() };
// 6. Switch to Workspaces and back; collapsed strip shows the active mode icon only
await p.locator('.luka-alive .la-seg2-btn', { hasText: "Workspaces" }).click(); await p.waitForTimeout(800);
out.workspace = await p.evaluate(() => ({ strip: [...document.querySelectorAll(".luka-alive .la-ws-strip .la-mode-one button")].map((x) => x.getAttribute("aria-label")), url: location.pathname }));
await shot("9-workspace-strip");
await p.locator(".luka-alive .la-ws-strip .la-mode-one button").click(); await p.waitForTimeout(600);
out.backToThreads = await p.locator('.luka-alive .la-seg2-btn.is-on').innerText().catch(() => null);
await ctx.close();
// Reduced motion: the bar opens instantly
{
  const c2 = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const q = await c2.newPage();
  await q.goto(`${BASE}/dashboard`); await q.locator(".luka-hdr-btn").click(); await q.locator(".luka-alive").waitFor(); await q.waitForTimeout(900);
  const mm = await q.locator(".luka-alive .la-fly-mid").boundingBox();
  await q.mouse.move(mm.x + 30, mm.y + 30); await q.waitForTimeout(400);
  await q.locator('.luka-alive .la-fly [aria-label="Search chats"]').click(); await q.waitForTimeout(40);
  out.reducedBarH = await q.locator(".luka-alive .la-find").evaluate((el) => el.offsetHeight);
  await c2.close();
}
await b.close();
console.log(JSON.stringify(out, null, 1));
