// Luka brief 7: Recents filter beside the rail, and the search dialog.
// Usage: node scripts/design-review/luka-brief-7.mjs <section 1|2> [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = "design-review/luka-brief-7";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const away = () => p.mouse.move(1300, 120);
const open = async () => {
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
  await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
};
const pinRail = async () => {
  if (!(await L(".la-rail.is-collapsed").count())) return;
  await L(".la-fly-mid").hover(); await p.waitForTimeout(500);
  await L(".la-fly-menu").click(); await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
};
const rect = async (loc) => { const r = await loc.boundingBox(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
const recentNames = () => p.evaluate(() => { const sec = document.querySelector('.luka-alive .la-rail [data-sec="recents"]'); const out = []; let n = sec?.nextElementSibling; while (n && out.length < 5) { if (n.classList.contains("luka-thread-item") || n.querySelector?.(".luka-thread-item")) out.push(n.textContent.trim().slice(0, 40)); n = n.nextElementSibling; } return out; });

await open(); if (SEC === "1") await pinRail();
if (SEC === "1") {
  const rail = await rect(L(".la-rail"));
  const sec = L('.la-rail [data-sec="recents"]');
  const btn = sec.locator(".la-filter-btn");
  out.topRowFilter = await L(".la-ptop .la-filter-btn").count();
  out.header = { sec: await rect(sec), btn: await rect(btn), railRight: rail.x + rail.w };
  await p.screenshot({ path: `${OUT}/1-filter-icon-on-recents.png`, clip: { x: rail.x, y: rail.y, width: rail.w, height: 420 } });
  out.before = await recentNames();
  await btn.click(); await p.waitForTimeout(400);
  const menu = p.locator(".la-menu").first();
  const m = await rect(menu); const b2 = await rect(btn);
  out.menu = { items: await menu.locator("[role=menuitem]").allInnerTexts(), gapFromRail: m.x - (rail.x + rail.w), topVsBtn: m.y - b2.y + 9 };
  await menu.locator("[role=menuitem]", { hasText: "Sort by" }).hover(); await p.waitForTimeout(500);
  const sub = p.locator(".la-menu").nth(1);
  const s = await rect(sub);
  out.sort = { items: await sub.locator("[role=menuitem]").allInnerTexts(), checks: await sub.locator(".is-current").allInnerTexts(), gap: s.x - (m.x + m.w) };
  await p.screenshot({ path: `${OUT}/2-filter-menu-sort-by.png`, clip: { x: rail.x, y: rail.y, width: s.x + s.w + 24 - rail.x, height: s.y + s.h + 24 - rail.y } });
  await sub.locator("[role=menuitem]", { hasText: "Name" }).click(); await p.waitForTimeout(200);
  await sub.locator("[role=menuitem]", { hasText: "Ascending" }).click(); await p.waitForTimeout(200);
  await p.keyboard.press("Escape"); await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  out.afterNameAsc = await recentNames();
  out.dot = await btn.locator(".la-filter-dot").count();
  out.pinned = await L('.la-rail [data-sec="pinned"]').count();
  // Last 7 days: a chip shows above Recents; Clear all removes it
  await btn.click(); await p.waitForTimeout(300);
  await p.locator(".la-menu [role=menuitem]", { hasText: "Last 7 days" }).click(); await p.waitForTimeout(500);
  out.chips = await L(".la-chips").innerText().catch(() => "");
  out.after7 = await recentNames();
  await p.screenshot({ path: `${OUT}/1b-active-filter-chip.png`, clip: { x: rail.x, y: rail.y, width: rail.w, height: 520 } });
  await btn.click(); await p.waitForTimeout(300);
  out.clearEnabled = await p.locator(".la-menu [role=menuitem]", { hasText: "Clear filters" }).getAttribute("data-disabled");
  await p.locator(".la-menu [role=menuitem]", { hasText: "Clear filters" }).click(); await p.waitForTimeout(400);
  out.afterClear = { dot: await btn.locator(".la-filter-dot").count(), first: await recentNames() };
}
if (SEC === "2") {
  // Collapsed rail: just the search icon
  const strip = await rect(L(".la-rail"));
  out.strip = { icon: await L('.la-fly-row[aria-label="Search"]').count() };
  await p.screenshot({ path: `${OUT}/4-search-row-collapsed.png`, clip: { x: strip.x, y: strip.y, width: strip.w, height: 260 } });
  await pinRail();
  const rail = await rect(L(".la-rail"));
  const row = L(".la-rail .la-search-row");
  const nav = await L(".la-rail .la-search-row").evaluate((e) => { const cs = getComputedStyle(e); return `${e.getBoundingClientRect().height} r${cs.borderRadius} ${cs.fontSize} ${cs.color}`; });
  out.row = { nav, text: await row.innerText(), inlineFind: await L(".la-find-field").count() };
  await p.screenshot({ path: `${OUT}/3-search-row-expanded.png`, clip: { x: rail.x, y: rail.y, width: rail.w, height: 260 } });
  // ⌘K opens the dialog from anywhere in Luka
  await L(".la-main, .la-body").first().click({ position: { x: 400, y: 300 } }).catch(() => {});
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(500);
  const dlg = p.locator(".la-srch");
  const lk = await rect(L(".la-main").first()) ?? await rect(p.locator(".luka-alive"));
  const d = await rect(dlg);
  out.dialog = { open: await dlg.count(), size: d, focused: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")), sections: await dlg.locator(".la-menu-label").allInnerTexts(), rows: await dlg.locator(".la-srch-row").count(), foot: await dlg.locator(".la-srch-foot").innerText() };
  const whole = await rect(p.locator(".luka-alive"));
  const clip = { x: whole.x, y: whole.y, width: whole.w, height: whole.h };
  await p.screenshot({ path: `${OUT}/5-search-empty.png`, clip });
  // Results in All
  await p.keyboard.type("bank"); await p.waitForTimeout(300);
  out.all = { groups: await dlg.locator(".la-menu-label").allInnerTexts(), first: await dlg.locator(".la-srch-row").first().innerText(), hits: await dlg.locator(".la-srch-hit").count() };
  await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(150);
  out.highlight = await dlg.locator(".la-srch-row[data-highlighted]").evaluate((e) => `${e.dataset.idx} ${getComputedStyle(e).backgroundColor}`);
  await p.screenshot({ path: `${OUT}/6-results-all.png`, clip });
  // Artifacts tab via → → →
  await p.keyboard.press("ArrowRight"); await p.keyboard.press("ArrowRight"); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(300);
  out.artifacts = { tab: await dlg.locator('[role=tab][data-state="active"]').innerText(), rows: await dlg.locator(".la-srch-row").allInnerTexts() };
  await p.keyboard.press("Control+a"); await p.keyboard.press("Meta+a"); await p.keyboard.press("Backspace"); await p.waitForTimeout(200);
  out.artifactsEmpty = await dlg.locator(".la-srch-row").count();
  await p.screenshot({ path: `${OUT}/7-artifacts-tab.png`, clip });
  // Enter opens the highlighted artifact in the right panel
  await p.keyboard.type("aged"); await p.waitForTimeout(200); await p.keyboard.press("Enter"); await p.waitForTimeout(1500);
  out.openedArtifact = { dialog: await dlg.count(), preview: await L(".la-file-head").innerText().catch(() => "") };
  // No results, then Ask Luka instead
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(500);
  await p.keyboard.type("deferred tax asset"); await p.waitForTimeout(300);
  out.none = await dlg.locator(".la-srch-empty").innerText();
  await p.screenshot({ path: `${OUT}/8-no-results.png`, clip });
  await dlg.getByRole("button", { name: "Ask Luka instead" }).click(); await p.waitForTimeout(700);
  out.ask = await p.evaluate(() => ({ value: document.querySelector(".luka-alive textarea")?.value, focus: document.activeElement?.tagName }));
  // Engagement sets the top-bar context
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(400);
  await dlg.locator('[role=tab]', { hasText: "Engagements" }).click(); await p.keyboard.type("AUD-SL"); await p.waitForTimeout(200); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
  out.context = await L(".la-crumb").innerText().catch(() => "");
  // Workspace opens Workspaces with that engagement
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(400);
  await p.keyboard.type("year-end audit"); await p.waitForTimeout(200);
  out.wsRow = await dlg.locator(".la-srch-row").first().innerText();
  await p.keyboard.press("Enter"); await p.waitForTimeout(1200);
  out.workspace = await p.evaluate(() => document.querySelector('.luka-alive [aria-label^="Mode"], .luka-alive [role=tab][aria-selected=true]')?.getAttribute("aria-label"));
  // Escape closes
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(400); await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  out.escClosed = (await dlg.count()) === 0;
}
console.log(JSON.stringify(out, null, 1));
await b.close();
