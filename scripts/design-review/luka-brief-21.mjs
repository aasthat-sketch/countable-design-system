// Luka brief 21: hide and bring back the dev review controls. Panel with ×, the chip, the panel restored with the
// same selections; also Shift+D, typing in a field, reload memory, tooltips, focus and reduced motion.
// Usage: node scripts/design-review/luka-brief-21.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-21";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {} };
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n")[0]; } };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => localStorage.setItem("luka-intro-seen-v1", "1"));
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
const panel = p.locator(".luka-dev"), chip = p.locator(".luka-dev-chip"), x = p.locator(".luka-dev-x");
await panel.waitFor({ timeout: 60000 });
const corner = (file, h = 260) => p.screenshot({ path: `${OUT}/${file}.png`, clip: { x: 0, y: 900 - h, width: 520, height: h } });
const sel = () => p.evaluate(() => [...document.querySelectorAll(".luka-dev [role=radiogroup]")].map((g) => `${g.getAttribute("aria-label")}: ${g.querySelector("[aria-checked=true]")?.textContent}`));

await step("panel", async () => {
  // Change some selections first, so the restore can be checked
  await p.getByRole("radio", { name: "Working" }).click();
  await p.getByRole("radio", { name: "Basic" }).click();
  await p.locator('.luka-dev [aria-label="Share"]').getByRole("radio", { name: "Off" }).click();
  out.before = await sel();
  await x.hover(); await p.waitForTimeout(800);
  out.xTip = await p.locator("[role=tooltip]").last().textContent();
  out.x = await x.evaluate((el) => { const r = el.getBoundingClientRect(), pr = el.closest(".luka-dev").getBoundingClientRect(), c = getComputedStyle(el); return { size: `${r.width}×${r.height}`, fromTopRight: `${Math.round(pr.right - r.right)},${Math.round(r.top - pr.top)}`, hoverColour: c.color }; });
  await corner("1-panel-with-x", 300);
});
await step("chip", async () => {
  await x.click(); await p.waitForTimeout(400);
  out.chip = await chip.evaluate((el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return { h: r.height, left: r.left, bottom: Math.round(innerHeight - r.bottom), text: el.textContent, border: `${c.borderStyle} ${c.borderColor}`, bg: c.backgroundColor, focused: document.activeElement === el }; });
  out.panelGone = await panel.count();
  await p.mouse.move(700, 400); await p.waitForTimeout(200);
  await chip.hover(); await p.waitForTimeout(800);
  out.chipTip = await p.locator("[role=tooltip]").last().textContent();
  await corner("2-collapsed-chip", 120);
});
await step("reload-hidden", async () => { await p.reload({ waitUntil: "load" }); await chip.waitFor({ timeout: 60000 }); out.afterReloadHidden = { chip: await chip.count(), panel: await panel.count() }; });
await step("restore", async () => {
  await chip.click(); await p.waitForTimeout(400);
  out.after = await sel();
  out.sameSelections = JSON.stringify(out.after) === JSON.stringify(out.before);
  out.xFocused = await x.evaluate((el) => document.activeElement === el);
  await p.mouse.move(700, 400); await p.waitForTimeout(300);
  await corner("3-panel-restored", 300);
});
await step("shortcut", async () => {
  await p.locator("body").click({ position: { x: 700, y: 400 } });
  await p.keyboard.press("Shift+D"); await p.waitForTimeout(400);
  out.shiftD1 = { chip: await chip.count(), panel: await panel.count() };
  await p.keyboard.press("Shift+D"); await p.waitForTimeout(400);
  out.shiftD2 = { chip: await chip.count(), panel: await panel.count() };
  // Typing a capital D in a field must not toggle
  await p.locator(".luka-pill").click(); await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(600);
  await p.locator(".luka-alive textarea").last().click(); await p.keyboard.type("Draft D");
  out.typingD = { panel: await panel.count(), text: await p.locator(".luka-alive textarea").last().inputValue() };
});
await step("reload-shown", async () => { await p.reload({ waitUntil: "load" }); await panel.waitFor({ timeout: 60000 }); out.afterReloadShown = { chip: await chip.count(), panel: await panel.count() }; });
await step("motion", async () => {
  out.anim = await p.evaluate(async () => {
    const x = document.querySelector(".luka-dev-x"); x.click();
    await new Promise((r) => setTimeout(r, 40));
    const c = document.querySelector(".luka-dev-chip")?.parentElement, pnl = document.querySelector(".luka-dev");
    const s = (el) => el && { opacity: getComputedStyle(el).opacity, transform: getComputedStyle(el).transform, origin: getComputedStyle(el).transformOrigin };
    return { midway: s(pnl) || s(c) };
  });
  await p.waitForTimeout(500); await chip.click(); await p.waitForTimeout(400);
  const rm = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const q = await rm.newPage(); await q.goto(`${BASE}/dashboard`, { waitUntil: "load" }); await q.locator(".luka-dev").waitFor({ timeout: 60000 });
  out.reduced = await q.evaluate(async () => { document.querySelector(".luka-dev-x").click(); await new Promise((r) => setTimeout(r, 30)); return { panelLeft: !!document.querySelector(".luka-dev"), chip: !!document.querySelector(".luka-dev-chip"), chipOpacity: document.querySelector(".luka-dev-chip") && getComputedStyle(document.querySelector(".luka-dev-chip").parentElement).opacity }; });
  await rm.close();
});
await b.close();
console.log(JSON.stringify(out, null, 1));
