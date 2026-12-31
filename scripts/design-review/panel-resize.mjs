// Section 5: file panel resize handle. Min 320px panel, 360px chat; red past the minimum; release collapses; double-click resets.
// Usage: node scripts/design-review/panel-resize.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/luka-polish/5-panel-resize";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.locator(".luka-alive").waitFor(); await p.waitForTimeout(900);
const shot = async (n) => { const r = await p.locator(".luka-alive").boundingBox(); await p.screenshot({ path: `${OUT}/${n}.png`, clip: r }); };
const st = () => p.evaluate(() => {
  const d = document.querySelector(".luka-alive .la-split-div"), pane = document.querySelector(".luka-alive .la-file-pane"), chat = document.querySelector(".luka-alive .la-chat-col");
  return { pane: pane?.className.replace("la-file-pane ", ""), paneW: pane && Math.round(pane.getBoundingClientRect().width), chatW: chat && Math.round(chat.getBoundingClientRect().width),
    div: d?.className.replace("la-split-div ", ""), divBg: d && getComputedStyle(d).backgroundColor, cursor: d && getComputedStyle(d).cursor, label: d?.getAttribute("aria-label") };
});
await p.locator(".luka-alive .la-fly-mid").hover(); await p.waitForTimeout(600);
await p.locator(".luka-alive .la-fly .la-fly-row", { hasText: "" }).first();
await p.goto(`${BASE}/dashboard`); await p.locator(".luka-hdr-btn").click().catch(() => {}); await p.waitForTimeout(1200);
await p.getByText("Bank Reconciliation: October 2026").first().click().catch(async () => {
  await p.locator(".luka-alive .la-fly-mid").hover(); await p.waitForTimeout(600); await p.getByText("Bank Reconciliation: October 2026").first().click(); });
await p.waitForTimeout(1500); await p.mouse.move(700, 880);
// Default Luka (720px) only fits the 320px panel beside a ~334px chat, so resize is shown with Luka expanded
out.defaultSize = null;
if (process.argv[4] !== "default") { await p.locator('.luka-alive [aria-label="Expand Luka"]').click(); await p.waitForTimeout(600); }
const card = p.locator(".luka-alive .la-file-card", { hasText: "Bank statement" }).first();
await card.scrollIntoViewIfNeeded(); await card.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(900);
out.open = await st();
const d = await p.locator(".luka-alive .la-split-div").boundingBox();
const main = await p.locator(".luka-alive .la-split-div").evaluate((e) => { const r = e.parentElement.getBoundingClientRect(); return { l: r.left, r: r.right }; });
await p.mouse.move(d.x, d.y + 300); await p.waitForTimeout(300); out.hover = await st(); await shot("1-hover-line");
// Drag the chat as small as allowed
await p.mouse.down(); await p.mouse.move(main.l + 100, d.y + 300, { steps: 8 }); await p.waitForTimeout(150); out.chatMin = await st(); await p.mouse.up(); await p.waitForTimeout(200);
// Double-click resets
await p.locator(".luka-alive .la-split-div").dblclick(); await p.waitForTimeout(400); out.reset = await st();
// Drag past the panel minimum: red
const d2 = await p.locator(".luka-alive .la-split-div").boundingBox();
await p.mouse.move(d2.x, d2.y + 300); await p.mouse.down(); await p.mouse.move(main.r - 330, d2.y + 300, { steps: 6 }); await p.waitForTimeout(100); out.atMin = await st();
await p.mouse.move(main.r - 220, d2.y + 300, { steps: 6 }); await p.waitForTimeout(250); out.pastMin = await st(); await shot("2-dragging-at-red-limit");
await p.mouse.up(); await p.waitForTimeout(600); out.released = await st(); await shot("3-released-collapsed");
// Reopen from the tab: default width
await p.locator(".luka-alive .la-doc-tab").click(); await p.waitForTimeout(700); out.reopened = await st();
console.log(JSON.stringify(out, null, 1));
await b.close();
