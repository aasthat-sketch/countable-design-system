// Luka brief 26: new-thread empty state spacing (no subline; orb 32px above the greeting; greeting 24px above the
// composer; group centre at 40% of the chat area, at least 48px from its top), at every Luka size; the glide still works.
// Usage: node scripts/design-review/luka-brief-26.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-26";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {} };
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n")[0]; } };
const page = async (viewport = { width: 1440, height: 900 }, url = "/dashboard") => {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => localStorage.setItem("luka-intro-seen-v1", "1"));
  const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(`${BASE}${url}`, { waitUntil: "load" });
  await p.addStyleTag({ content: ".luka-dev,.luka-dev-pos{display:none!important}" });
  if (url === "/dashboard") await p.locator(".luka-pill").click();
  await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(1200);
  return { ctx, p };
};
const geo = (p) => p.evaluate(() => {
  const g = document.querySelector(".la-glide"), col = g.parentElement.getBoundingClientRect();
  const q = (s) => document.querySelector(s)?.getBoundingClientRect();
  const orb = q(".la-home .la-hero"), h2 = q(".la-home .la-welcome h2"), hint = q(".la-glide .la-hint");
  const card = [...document.querySelector(".la-composer-wrap").children].find((c) => c.getBoundingClientRect().height > 40).getBoundingClientRect();
  const r = (n) => Math.round(n * 10) / 10;
  return {
    subline: !!document.querySelector(".la-home .la-welcome p"),
    orbToGreeting: r(h2.top - orb.bottom), greetingToComposer: r(card.top - h2.bottom),
    centrePct: r(((orb.top + hint.bottom) / 2 - col.top) / col.height * 100), aboveOrb: r(orb.top - col.top),
    composerWidth: r(card.width), hint: document.querySelector(".la-glide .la-hint")?.textContent,
  };
});
const shot = (p, f) => p.screenshot({ path: `${OUT}/${f}.png`, clip: { x: 0, y: 0, ...p.viewportSize() } });

await step("docked", async () => {
  const { ctx, p } = await page();
  out.docked = await geo(p); await shot(p, "1-new-thread-50");
  // Expanded
  await p.locator('.luka-alive [aria-label="Expand Luka"]').click(); await p.waitForTimeout(900);
  out.expanded = await geo(p); await shot(p, "2-new-thread-expanded");
  await p.locator('.luka-alive [aria-label="Restore Luka"]').click(); await p.waitForTimeout(900);
  // First send: pause ~120ms in for the mid-glide shot
  const t = p.locator(".luka-alive textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October");
  await p.keyboard.press("Enter");
  await p.evaluate(() => new Promise((r) => setTimeout(() => { window.__a = document.getAnimations(); window.__a.forEach((a) => a.pause()); r(); }, 120)));
  out.midSendY = await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".la-glide")).transform).m42);
  await shot(p, "3-mid-glide-first-send");
  await p.evaluate(() => window.__a.forEach((a) => a.play())); await p.waitForTimeout(800);
  out.settledY = await p.evaluate(() => getComputedStyle(document.querySelector(".la-glide")).transform);
  // Glide back on New thread, sampled
  await p.waitForTimeout(3500);
  await p.locator('.luka-alive [aria-label="New thread"]:visible').first().click(); await p.mouse.move(900, 300);
  const ys = []; for (let i = 0; i < 12; i++) { ys.push(Math.round(await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".la-glide")).transform).m42))); await p.waitForTimeout(40); }
  out.backYs = ys; await p.waitForTimeout(300);
  out.back = await geo(p);
  await ctx.close();
});
await step("popout", async () => {
  const { ctx, p } = await page({ width: 900, height: 760 }, "/luka");
  out.popout = await geo(p);
  await ctx.close();
});
await step("short", async () => {
  const { ctx, p } = await page({ width: 1280, height: 560 });
  out.short = await geo(p); await shot(p, "4-short-window");
  await ctx.close();
});
await b.close();
console.log(JSON.stringify(out, null, 1));
