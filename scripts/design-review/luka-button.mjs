// Section 6: platform top bar Luka button — Off, On, Working, Needs attention (via the dev-only toggle), plus live states.
// Usage: node scripts/design-review/luka-button.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/luka-polish/6-luka-button";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard?lukaDev`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").waitFor({ timeout: 60000 }); await p.waitForTimeout(800);
const btn = p.locator(".luka-hdr-btn");
const info = () => btn.evaluate((e) => ({ cls: e.className.split(" ").filter((c) => c.startsWith("is-")), label: e.getAttribute("aria-label"), filter: getComputedStyle(e).filter,
  badge: (() => { const x = e.querySelector(".luka-hdr-badge"); if (!x) return null; const r = x.getBoundingClientRect(), br = e.getBoundingClientRect(); return { w: r.width, top: Math.round(r.top - br.top), right: Math.round(br.right - r.right), bg: getComputedStyle(x).backgroundColor }; })(),
  orbAnim: getComputedStyle(e.querySelector(".luka-hdr-orb")).animationName }));
const shot = async (n) => { const r = await btn.boundingBox(); await p.screenshot({ path: `${OUT}/${n}.png`, clip: { x: r.x - 40, y: r.y - 14, width: r.width + 80, height: r.height + 30 } }); };
const bell = await p.evaluate(() => { const s = [...document.querySelectorAll("header span.bg-destructive, span.bg-destructive")][0]; if (!s) return null; const r = s.getBoundingClientRect(), pr = s.parentElement.getBoundingClientRect(); return { w: r.width, top: Math.round(r.top - pr.top), right: Math.round(pr.right - r.right) }; });
out.notificationBadge = bell;
for (const [k, t] of [["off", "Off"], ["on", "On"], ["working", "Working"], ["attention", "Attention"]]) {
  await p.locator('.luka-dev [aria-label="Luka button"]').getByRole("radio", { name: t, exact: true }).click(); await p.mouse.move(700, 600); await p.waitForTimeout(500);
  out[k] = await info(); await shot(`${["off", "on", "working", "attention"].indexOf(k) + 1}-${k}`);
}
await p.locator('.luka-dev [aria-label="Luka button"]').getByRole("radio", { name: "Live", exact: true }).click(); await p.waitForTimeout(200);
out.liveClosed = await info();
await btn.click(); await p.waitForTimeout(900); out.liveOpen = await info();
await p.screenshot({ path: `${OUT}/5-dev-toggle-panel.png`, clip: { x: 0, y: 760, width: 420, height: 140 } });
console.log(JSON.stringify(out, null, 1));
await b.close();
