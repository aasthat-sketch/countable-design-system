// Section 3: rail collapsed by default, hover (incl. Threads/Workspaces) opens after 150ms, closes 300ms after leaving,
// pin keeps it open; exactly one active chat; hover lighter; New thread clears it. Both target pages.
// Usage: node scripts/design-review/left-panel-check.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/luka-polish/3-left-panel";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const peek = (p) => p.evaluate(() => !!document.querySelector(".luka-alive .la-fly")?.classList.contains("is-open"));
const rows = (p) => p.evaluate(() => {
  const all = [...document.querySelectorAll(".luka-alive .la-rail .luka-thread-item")];
  const act = all.filter((r) => r.classList.contains("is-active"));
  const st = (el) => { if (!el) return null; const cs = getComputedStyle(el); const tx = el.querySelector("span.truncate") || el; return { bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, color: getComputedStyle(tx).color, weight: getComputedStyle(tx).fontWeight }; };
  return { active: act.length, name: act[0]?.innerText.split("\n")[0], style: st(act[0]) };
});
for (const [key, url] of [["dash", "/dashboard"], ["eng", "/engagements/COM-PSP-Dec312023/checklist/co-ca"]]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(BASE + url, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.locator(".luka-alive").waitFor(); await p.waitForTimeout(900);
  const shot = async (n) => { const r = await p.locator(".luka-alive").boundingBox(); await p.screenshot({ path: `${OUT}/${key}-${n}.png`, clip: { x: r.x, y: r.y, width: Math.min(r.width, 760), height: r.height } }); };
  const o = out[key] = {};
  o.defaultOpen = await peek(p); o.pinnedRail = await p.locator(".luka-alive .la-rail:not(.is-collapsed)").count();
  await shot("1-collapsed");
  // Hover the Threads/Workspaces icon
  const mode = await p.locator(".luka-alive .la-fly .la-mode-one button").first().boundingBox();
  await p.mouse.move(mode.x + mode.width / 2, mode.y + mode.height / 2);
  await p.waitForTimeout(90); o.at90 = await peek(p);
  await p.waitForTimeout(160); o.at250 = await peek(p);
  await p.waitForTimeout(300); await shot("2-hover-open");
  await p.mouse.move(1300, 450); await p.waitForTimeout(200); o.leave200 = await peek(p);
  await p.waitForTimeout(250); o.leave450 = await peek(p);
  // Pin
  await p.mouse.move(mode.x + 10, mode.y + 10); await p.waitForTimeout(500);
  await p.locator(".luka-alive .la-fly-pin").click(); await p.waitForTimeout(400); await p.mouse.move(1300, 450); await p.waitForTimeout(500);
  o.pinnedAfterLeave = await p.locator(".luka-alive .la-rail .la-reel").isVisible();
  // Active chat
  const first = p.locator(".luka-alive .la-rail .luka-thread-item").first();
  await first.click(); await p.waitForTimeout(1500); await p.mouse.move(1300, 450); await p.waitForTimeout(300);
  o.afterOpen = await rows(p);
  o.navRadius = await p.evaluate(() => { const e = document.querySelector(".luka-alive .la-rail .la-seg2-btn, .luka-alive .la-rail .la-new-c"); return e ? getComputedStyle(e).borderTopLeftRadius : null; });
  const other = p.locator(".luka-alive .la-rail .luka-thread-item:not(.is-active)").nth(1);
  o.rowCount = await p.locator(".luka-alive .la-rail .luka-thread-item").count();
  if (await other.count()) { await other.hover(); await p.waitForTimeout(300); o.hoverBg = await other.evaluate((e) => getComputedStyle(e).backgroundColor); }
  await shot("3-active-and-hover");
  await p.locator(".luka-alive .la-rail .la-new-c").click(); await p.waitForTimeout(500);
  o.afterNew = (await rows(p)).active;
  await shot("4-new-thread-clears");
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await b.close();
