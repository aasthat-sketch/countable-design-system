// Luka brief 22: one small tooltip. Measures the tooltip on the review chip, a rail icon, a window control, a message
// action and Ask Luka (⌘J), plus timing (400ms delay, instant between icons, hides at once), keyboard focus, reduced
// motion and staying inside Luka; screenshots each next to a 14px heading for scale.
// Usage: node scripts/design-review/luka-brief-22.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-22";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {}, tips: {}, timing: {} };
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n")[0]; } };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, acceptDownloads: true });
await ctx.addInitScript(() => localStorage.setItem("luka-intro-seen-v1", "1"));
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
const tipLoc = () => p.locator('[data-radix-popper-content-wrapper] [role=tooltip], .la-tooltip').last();
const readTip = async (trigger) => p.evaluate((tr) => {
  const t = [...document.querySelectorAll(".la-tooltip")].pop(); if (!t) return null;
  const c = getComputedStyle(t), r = t.getBoundingClientRect(), g = tr.getBoundingClientRect();
  const kbd = t.querySelector(".la-tip-kbd, .luka-pill-kbd");
  const gap = r.top >= g.bottom ? r.top - g.bottom : r.left >= g.right ? r.left - g.right : g.top - r.bottom;
  return {
    text: t.textContent, font: `${c.fontSize}/${c.lineHeight} ${c.fontWeight}`, padding: c.padding, radius: c.borderRadius, bg: c.backgroundColor, color: c.color,
    maxWidth: c.maxWidth, arrow: !!t.querySelector("svg"), side: t.getAttribute("data-side"), gap: Math.round(gap),
    kbd: kbd ? { gap: getComputedStyle(kbd).marginLeft, opacity: getComputedStyle(kbd).opacity } : null,
  };
}, await trigger.elementHandle());
const clipAround = async (trigger, file) => {
  const a = await trigger.boundingBox(), t = await p.locator(".la-tooltip").last().boundingBox();
  const x = Math.min(a.x, t.x) - 12, y = Math.min(a.y, t.y) - 12;
  await p.screenshot({ path: `${OUT}/${file}.png`, clip: { x: Math.max(0, x), y: Math.max(0, y), width: Math.max(a.x + a.width, t.x + t.width) - x + 12, height: Math.max(a.y + a.height, t.y + t.height) - y + 12 } });
};
const hoverTip = async (name, trigger) => {
  await p.mouse.move(700, 450); await p.waitForTimeout(500);
  await trigger.hover(); await p.waitForTimeout(650);
  out.tips[name] = await readTip(trigger);
  await clipAround(trigger, name);
};

await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-pill").waitFor({ timeout: 60000 });

// 1. Ask Luka (⌘J): also the 400ms delay and hide-at-once
await step("ask-luka", async () => {
  const pill = p.locator(".luka-pill");
  await p.mouse.move(700, 450); await p.waitForTimeout(400);
  await pill.hover();
  await p.waitForTimeout(300); out.timing.at300ms = await p.locator(".la-tooltip").count();
  await p.waitForTimeout(250); out.timing.at550ms = await p.locator(".la-tooltip").count();
  await p.mouse.move(700, 450); await p.waitForTimeout(40); out.timing.leave40ms = await p.locator(".la-tooltip").count();
  await hoverTip("5-ask-luka", pill);
});
// 2. Review chip
await step("review-chip", async () => {
  await p.locator(".luka-dev-x").click(); await p.waitForTimeout(400);
  await hoverTip("1-review-chip", p.locator(".luka-dev-chip"));
  await p.locator(".luka-dev-chip").click(); await p.waitForTimeout(300);
});
// Open Luka
await p.mouse.move(700, 450);
await p.locator(".luka-pill").click(); await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(900);
// 3. Rail icon (the collapsed strip: Search ⌘K, to the right) and instant move to the next icon
await step("rail", async () => {
  // The collapsed strip shows labels on hover instead of tooltips, so open the thread list and use its icons
  await p.locator('.luka-alive [aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(600);
  await hoverTip("2-rail-icon", p.locator('.luka-alive .la-rail [aria-label="New thread"]:visible').first());
  // Move straight to another rail icon: its tooltip shows at once (no second 400ms wait)
  await p.locator('.luka-alive .la-rail [aria-label="Workspaces"]:visible').first().hover(); await p.waitForTimeout(60);
  out.timing.nextIcon60ms = await p.evaluate(() => [...document.querySelectorAll(".la-tooltip")].map((t) => t.textContent));
  await p.locator('.luka-alive .la-rail [aria-label="Workspaces"]:visible').first().hover(); await p.waitForTimeout(300);
  out.tips.wrap = await p.evaluate(() => { const t = [...document.querySelectorAll(".la-tooltip")].pop(); return t && { w: Math.round(t.getBoundingClientRect().width), lines: Math.round(t.getBoundingClientRect().height / 16) }; });
});
// 4. Window control, and moving across the window controls
await step("window", async () => {
  const m = p.locator('.luka-alive .la-winctl [aria-label="Minimize Luka"]');
  await hoverTip("3-window-control", m);
});
// 5. Message action (Copy) on a reply; and the composer (bottom of Luka: flips up to stay inside)
await step("message", async () => {
  const t = p.locator(".luka-alive textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
  await p.locator(".luka-alive .la-msg-acts.is-luka").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(1500);
  const copy = p.locator('.luka-alive .la-msg-acts.is-luka').last().locator('[aria-label="Copy"]');
  await copy.scrollIntoViewIfNeeded(); await hoverTip("4-message-action", copy);
  const attach = p.locator('.luka-alive [aria-label="Attach files"]').last();
  await p.mouse.move(700, 300); await p.waitForTimeout(400); await attach.hover(); await p.waitForTimeout(650);
  out.tips.composer = await readTip(attach);
  out.tips.composer.insideLuka = await p.evaluate(() => { const t = [...document.querySelectorAll(".la-tooltip")].pop().getBoundingClientRect(), l = document.querySelector(".luka-alive").getBoundingClientRect(); return t.left >= l.left && t.right <= l.right && t.top >= l.top && t.bottom <= l.bottom; });
});
// 6. Keyboard focus opens it
await step("focus", async () => {
  await p.mouse.move(700, 300); await p.waitForTimeout(300);
  const m = p.locator('.luka-alive .la-winctl [aria-label="Minimize Luka"]');
  await p.keyboard.press("Shift"); await m.focus(); await p.waitForTimeout(600);
  out.timing.focusOpens = await p.evaluate(() => [...document.querySelectorAll(".la-tooltip")].map((t) => t.textContent));
});
// 7. Thread row Pin (was a browser tooltip)
await step("row", async () => {
  await p.keyboard.press("Escape");
  const row = p.locator(".luka-alive .la-rail .luka-thread-item").nth(1); await row.hover(); await p.waitForTimeout(200);
  const pin = row.locator(".la-act").first(); await pin.hover(); await p.waitForTimeout(650);
  out.tips.rowPin = await readTip(pin); out.tips.rowPinTitleAttr = await pin.getAttribute("title");
});
// 8. Reduced motion and fade
await step("motion", async () => {
  out.timing.fade = await p.evaluate(() => { const t = document.querySelector(".la-tooltip"); return t && `${getComputedStyle(t).animationName} ${getComputedStyle(t).animationDuration}`; });
  const rm = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await rm.addInitScript(() => localStorage.setItem("luka-intro-seen-v1", "1"));
  const q = await rm.newPage(); await q.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  await q.locator(".luka-pill").hover(); await q.waitForTimeout(600);
  out.timing.reduced = await q.evaluate(() => { const t = document.querySelector(".la-tooltip"); return t && getComputedStyle(t).animationName; });
  await rm.close();
});
// 9. The Luka design system tab: Tooltip under Components, with a live sample open
await step("ds", async () => {
  const d = await (await b.newContext({ viewport: { width: 1440, height: 1600 }, deviceScaleFactor: 2, acceptDownloads: true })).newPage();
  d.on("pageerror", (e) => out.errors.push(String(e)));
  await d.goto(`${BASE}/design-system`, { waitUntil: "load" });
  await d.addStyleTag({ content: ".luka-dev,.luka-dev-pos{display:none!important}" });
  await d.getByRole("tab", { name: "Luka", exact: true }).click(); await d.getByRole("tab", { name: "Components", exact: true }).click();
  const card = d.locator("div.rounded-xl", { has: d.getByRole("heading", { name: "Tooltip", exact: true }) }).last();
  await card.scrollIntoViewIfNeeded();
  await card.getByRole("button", { name: "With a shortcut" }).hover(); await d.waitForTimeout(700);
  out.ds = { tip: await d.evaluate(() => [...document.querySelectorAll(".la-tooltip")].map((t) => t.textContent)), text: (await card.innerText()).replace(/\n+/g, " | ").slice(0, 600) };
  const r = await card.boundingBox();
  await d.screenshot({ path: `${OUT}/6-design-system-tooltip.png`, clip: { x: r.x - 8, y: r.y - 8, width: r.width + 16, height: r.height + 16 } });
  out.dsExport = await (async () => {
    const [dl] = await Promise.all([d.waitForEvent("download"), d.getByRole("button", { name: "Download JSON" }).click()]);
    return JSON.parse((await import("node:fs")).readFileSync(await dl.path(), "utf8")).luka.tooltip;
  })();
});
await b.close();

// Sheet: each tooltip at 1:1 next to a 14px heading
const items = [["1-review-chip", "Review chip"], ["2-rail-icon", "Rail icon"], ["3-window-control", "Window control"], ["4-message-action", "Message action"], ["5-ask-luka", "Ask Luka (⌘J)"]];
writeFileSync("/tmp/luka-b22-sheet.html", `<html><body style="margin:0;padding:24px;background:#fff;font-family:Inter,system-ui;display:grid;gap:20px">
${items.map(([f, t]) => `<div style="display:flex;align-items:center;gap:24px"><h4 style="margin:0;width:170px;font-size:14px;line-height:20px;font-weight:600;color:#181b1f">${t} <span style="font-weight:400;color:#7d8288">14px heading</span></h4><img src="file://${resolve(`${OUT}/${f}.png`)}" style="zoom:0.5;border:1px solid #eee;border-radius:6px"></div>`).join("")}
</body></html>`);
const b2 = await chromium.launch({ channel: "chrome" });
const sp = await (await b2.newContext({ viewport: { width: 760, height: 400 }, deviceScaleFactor: 2 })).newPage();
await sp.goto("file:///tmp/luka-b22-sheet.html"); await sp.waitForTimeout(400);
await sp.screenshot({ path: `${OUT}/brief-22-sheet.png`, fullPage: true }); await b2.close();
console.log(JSON.stringify(out, null, 1));
