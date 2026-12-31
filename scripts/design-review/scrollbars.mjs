// Section 1: Luka scroll areas hide the scrollbar at rest, show a thin 6px bar on hover / while scrolling.
// Usage: node scripts/design-review/scrollbars.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/luka-polish/1-scrollbars";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--hide-scrollbars"] });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 620 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(900);
const box = async () => p.locator(".luka-alive").boundingBox();
const shot = async (n) => { const r = await box(); await p.screenshot({ path: `${OUT}/${n}.png`, clip: { x: r.x, y: r.y, width: r.width, height: r.height } }); };
// Open a long chat (pin the rail so it is visible, then open the first recent)
await p.locator(".luka-alive .la-fly-mid").hover(); await p.waitForTimeout(600);
await p.locator(".luka-alive .la-fly-pin").click(); await p.waitForTimeout(400);
await p.locator(".luka-alive .la-rail .luka-thread-item", { hasText: "Trial balance mapping" }).first().click(); await p.waitForTimeout(4000);
await p.mouse.move(5, 450); await p.waitForTimeout(1200);
out.scrollable = await p.evaluate(() => [...document.querySelectorAll(".luka-alive *")].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => e.className.toString().split(" ").slice(0, 2).join(".") + ` sw=${getComputedStyle(e).scrollbarWidth}`));
out.platformMain = await p.evaluate(() => getComputedStyle(document.querySelector("main") ?? document.body).scrollbarWidth);
await shot("1-rest");
const c = await p.locator(".luka-alive .la-convo").first().boundingBox().catch(() => null);
if (c) { await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.move(c.x + c.width / 2 + 8, c.y + c.height / 2); await p.waitForTimeout(300); }
await shot("2-hover-chat");
const r = await p.locator(".luka-alive .la-rail .la-reel").first().boundingBox().catch(() => null);
if (r) { await p.mouse.move(r.x + 100, r.y + 200); await p.mouse.move(r.x + 110, r.y + 210); await p.waitForTimeout(300); }
await shot("3-hover-rail");
// Settings
await p.mouse.move(5, 450);
const sb = p.locator('.luka-alive .la-rail button[aria-label="Settings"]').first();
if (await sb.count()) { await sb.click(); await p.waitForTimeout(900);
  const pane = await p.locator(".la-scroll-scope [role=dialog] .overflow-y-auto:visible").first().boundingBox().catch(() => null);
  if (pane) { await p.mouse.move(pane.x + pane.width / 2, pane.y + 100); await p.mouse.wheel(0, 200); await p.waitForTimeout(250); }
  out.settingsScroll = !!pane;
  await shot("4-settings-scrolling");
}
console.log(JSON.stringify(out, null, 1));
await b.close();
