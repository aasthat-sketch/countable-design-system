// Luka brief 13: demo-only theme switch. Same state in theme A and theme B (Luka open at 50%, a thread
// selected, the composer focused, the top-bar button visible), read the accent styles, and build a side-by-side.
// Usage: node scripts/design-review/luka-brief-13.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-13";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], themes: {} };

for (const theme of ["a", "b"]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((t) => { localStorage.setItem("luka-intro-seen-v1", "1"); sessionStorage.setItem("luka-theme-demo-v1", t); }, theme);
  const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(`${theme}: ${e}`));
  const L = (s) => p.locator(`.luka-alive ${s}`);
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  await p.locator(".luka-pill").click({ timeout: 60000 });
  await L("textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(800);
  await L('[aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(600);
  await L(".luka-thread-item").first().click(); await p.waitForTimeout(1200);
  const ta = L("textarea").last(); await ta.click(); await ta.fill("Summarise the open review points"); await p.mouse.move(700, 880);
  await p.waitForTimeout(500);
  out.themes[theme] = await p.evaluate(() => {
    const cs = (s, prop) => { const e = document.querySelector(s); return e ? getComputedStyle(e)[prop] : null; };
    const panel = document.querySelector(".luka-alive");
    return {
      attr: document.documentElement.getAttribute("data-luka-theme"),
      width: panel ? `${Math.round(panel.getBoundingClientRect().width)} of ${innerWidth}` : null,
      pill: cs(".luka-pill", "backgroundImage"),
      orb: cs(".luka-alive .la-orb, .luka-alive [class*='orb']", "backgroundImage"),
      send: cs(".luka-alive .luka-send-btn.enabled", "backgroundImage") + " | " + cs(".luka-alive .luka-send-btn.enabled", "backgroundColor"),
      newThread: cs(".luka-alive .la-new-c", "backgroundImage") + " | " + cs(".luka-alive .la-new-c", "backgroundColor"),
      row: cs(".luka-alive .luka-thread-item.is-active", "backgroundImage") + " | " + cs(".luka-alive .luka-thread-item.is-active", "backgroundColor"),
      rowText: cs(".luka-alive .luka-thread-item.is-active > span.truncate", "color"),
      composer: cs(".luka-alive .luka-input-wrapper", "borderColor"),
      focusVar: panel ? getComputedStyle(panel).getPropertyValue("--la-focus").trim() : null,
      accent: panel ? getComputedStyle(panel).getPropertyValue("--la-accent").trim() : null,
    };
  });
  await p.screenshot({ path: `${OUT}/theme-${theme}.png` });
  await ctx.close();
}

const html = `<html><body style="margin:0;padding:24px;background:#f1f2f3;font:600 20px system-ui;display:flex;gap:24px">
${["a", "b"].map((t) => `<figure style="margin:0"><figcaption style="margin:0 0 10px">Theme ${t.toUpperCase()}${t === "a" ? " (current purple)" : " (original gradient #1C63A6 → #7A31D8)"}</figcaption>
<img src="file://${resolve(`${OUT}/theme-${t}.png`)}" style="width:1440px;border:1px solid #ddd;border-radius:8px"></figure>`).join("")}</body></html>`;
writeFileSync("/tmp/luka-b13-sheet.html", html);
const ctx = await b.newContext({ viewport: { width: 2952, height: 1000 } });
const p = await ctx.newPage(); await p.goto("file:///tmp/luka-b13-sheet.html"); await p.waitForTimeout(500);
await p.screenshot({ path: `${OUT}/theme-a-b-side-by-side.png`, fullPage: true });
await b.close();
console.log(JSON.stringify(out, null, 2));
