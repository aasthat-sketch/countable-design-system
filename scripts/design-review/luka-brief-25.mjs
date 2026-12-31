// Luka brief 25: review controls relabelled and grouped; Share removed (forced off).
// Usage: node scripts/design-review/luka-brief-25.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-25";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {} };
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n")[0]; } };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
// An older session that had Share on: it must stay off
await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.setItem("luka-dev-hidden-v1", "0"); if (!sessionStorage.getItem("b25")) { sessionStorage.setItem("b25", "1"); sessionStorage.setItem("luka-dev-v1", JSON.stringify({ share: "on" })); } });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
const panel = p.locator(".luka-dev");
await panel.waitFor();
const shotPanel = async (f) => { const r = await panel.boundingBox(); await p.screenshot({ path: `${OUT}/${f}.png`, clip: { x: r.x - 12, y: r.y - 12, width: r.width + 24, height: r.height + 24 } }); };

await step("panel", async () => {
  out.text = (await panel.innerText()).replace(/\n+/g, " | ");
  out.spacing = await panel.evaluate((el) => {
    const top = (q) => el.querySelector(q).getBoundingClientRect();
    const groups = [...el.querySelectorAll(".luka-dev-group")];
    const rows = (g) => [...g.querySelectorAll(".luka-dev-row")].map((r) => r.getBoundingClientRect());
    const g1 = rows(groups[0]), g2 = rows(groups[1]);
    const lab = (g) => g.querySelector(".luka-dev-glabel").getBoundingClientRect();
    const cs = (q) => { const c = getComputedStyle(el.querySelector(q)); return `${c.fontSize} ${c.fontWeight} ${c.color}`; };
    return {
      title: cs(".luka-dev-title"), groupLabel: cs(".luka-dev-glabel"), rowLabel: cs(".luka-dev-label"),
      rowGaps: [g1[1].top - g1[0].bottom, ...g2.slice(1).map((r, i) => r.top - g2[i].bottom)].map(Math.round),
      groupGap: Math.round(groups[1].getBoundingClientRect().top - groups[0].getBoundingClientRect().bottom),
      labelToRow: [Math.round(g1[0].top - lab(groups[0]).bottom), Math.round(g2[0].top - lab(groups[1]).bottom)],
      border: getComputedStyle(el).borderStyle, selected: [...el.querySelectorAll("button.is-on")].map((x) => x.textContent),
    };
  });
  await shotPanel("1-panel-all-labels");
});
await step("tooltips", async () => {
  out.tips = {};
  for (const name of ["Menu with descriptions", "Needs attention", "Super admin", "Blue–magenta gradient", "Show again"]) {
    await p.mouse.move(900, 400); await p.waitForTimeout(400);
    await panel.getByRole(/Show again/.test(name) ? "button" : "radio", { name, exact: true }).hover(); await p.waitForTimeout(650);
    out.tips[name] = await p.evaluate(() => [...document.querySelectorAll(".la-tooltip")].map((t) => t.textContent).pop());
  }
  await p.mouse.move(900, 400); await p.waitForTimeout(300);
});
await step("theme", async () => {
  await p.locator(".luka-pill").click(); await p.locator(".luka-alive textarea").last().waitFor(); await p.waitForTimeout(800);
  const t = p.locator(".luka-alive textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
  await p.locator(".luka-alive .la-msg-acts.is-luka").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(800);
  out.share = await p.evaluate(() => ({ shareButtons: document.querySelectorAll('[aria-label^="Share"]').length, state: JSON.parse(sessionStorage.getItem("luka-dev-v1") || "{}").share }));
  await p.mouse.move(900, 300);
  await p.screenshot({ path: `${OUT}/2-theme-purple.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });
  await panel.getByRole("radio", { name: "Blue–magenta gradient", exact: true }).click(); await p.mouse.move(900, 300); await p.waitForTimeout(400);
  out.themeAttr = await p.evaluate(() => document.documentElement.getAttribute("data-luka-theme"));
  await p.screenshot({ path: `${OUT}/3-theme-gradient.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });
  await panel.getByRole("radio", { name: "Purple", exact: true }).click(); await p.waitForTimeout(200);
  out.themeBack = await p.evaluate(() => document.documentElement.getAttribute("data-luka-theme"));
  // Controls still do the same: mode B shows the mode picker
  await panel.getByRole("radio", { name: "Menu with descriptions", exact: true }).click(); await p.waitForTimeout(400);
  out.modeB = await p.locator(".luka-alive .la-mode-pick").count();
  await panel.getByRole("radio", { name: "Icon toggle", exact: true }).click(); await p.waitForTimeout(300);
  await panel.getByRole("radio", { name: "Needs attention", exact: true }).click(); await p.waitForTimeout(200);
  out.pillAttention = await p.locator(".luka-pill.is-attention").count();
  await panel.getByRole("radio", { name: "Live", exact: true }).click();
});
await step("chip", async () => {
  await p.keyboard.press("Escape").catch(() => {});
  await p.locator(".luka-dev-x").click(); await p.waitForTimeout(400);
  const c = await p.locator(".luka-dev-chip").boundingBox();
  await p.screenshot({ path: `${OUT}/4-collapsed-chip.png`, clip: { x: 0, y: c.y - 80, width: 360, height: 900 - (c.y - 80) } });
  await p.locator(".luka-dev-chip").click();
});
await b.close();
console.log(JSON.stringify(out, null, 1));
