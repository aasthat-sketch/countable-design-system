// The sparkle while Luka works: twinkle (default), rotate and pulse through the flag, reduced motion, and the finished state.
// Three real-time frames of the status line and the Ask Luka button per motion, and a filmstrip of them.
// Usage: node scripts/design-review/luka-working-motion.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5175", OUT = "design-review/luka-working-motion";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" }); const errors = []; const strips = {};
const run = async (name, { motion = "twinkle", path = "dashboard", theme = "a", reduce = false } = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 6, reducedMotion: reduce ? "reduce" : "no-preference" });
  await ctx.addInitScript((t) => { localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.setItem("luka-dev-hidden-v1", t === "b" ? "0" : "1"); sessionStorage.setItem("luka-theme-demo-v1", t); }, theme);
  const p = await ctx.newPage(); p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  if (motion !== "twinkle") await p.route(/luka\/featureFlags\.ts/, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace('lukaWorkingMotion: "twinkle"', `lukaWorkingMotion: "${motion}"`) }); });
  await p.goto(`${BASE}/${path}`, { waitUntil: "load" }); if (theme === "b") await p.locator(".luka-dev-x").click();
  await p.locator(".luka-pill").click(); await p.locator(".la-hdr").waitFor(); await p.waitForTimeout(600);
  const state = (sel) => p.evaluate((q) => { const e = document.querySelector(q); const a = [e, ...e.querySelectorAll("path")].map((x) => getComputedStyle(x)).map((c) => c.animationName === "none" ? "-" : `${c.animationName} ${c.animationDuration} ${c.animationDelay}`); const r = e.parentElement.getBoundingClientRect(); return { box: `${e.clientWidth || 16}@${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)}`, anim: a.join(" | "), playing: e.getAnimations({ subtree: true }).length }; }, sel);
  const snap = async (sel, w, file) => { const r = await p.locator(sel).last().boundingBox(); await p.screenshot({ path: `${OUT}/${file}.png`, clip: { x: r.x - 4, y: r.y - 2, width: w, height: 32 } }); (strips[name] ||= []).push(file); };
  const rest = await state(".luka-pill .la-mark");
  await p.locator(".luka-alive textarea").last().fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
  await p.locator(".la-status.is-working").waitFor(); await p.waitForTimeout(500);
  const line = await state(".la-status.is-working .la-mark"), pill = await state(".luka-pill .la-mark");
  for (let i = 1; i <= 3; i++) await snap(".la-status.is-working", 110, `${name}-status-${i}`);
  for (let i = 1; i <= 3 && (await p.locator(".luka-pill.is-working").count()); i++) await snap(".luka-pill", 126, `${name}-button-${i}`);
  await p.locator(".la-status.is-done").first().waitFor(); await p.waitForTimeout(700);
  const done = await state(".la-status.is-done .la-mark"), after = await state(".luka-pill .la-mark");
  await snap(".la-status.is-done", 150, `${name}-done-status`); await snap(".luka-pill", 126, `${name}-done-button`);
  console.log(`\n${name}\n line ${JSON.stringify(line)}\n pill ${JSON.stringify(pill)}\n done ${JSON.stringify(done)} ${JSON.stringify(after)}\n shifted: ${rest.box !== pill.box || rest.box !== after.box}`);
};
const r = await Promise.allSettled([run("twinkle"), run("rotate", { motion: "rotate" }), run("reduced", { reduce: true })]);
const r2 = await Promise.allSettled([run("pulse", { motion: "pulse" }), run("checklist", { path: "engagements/AUD-NPM-Dec312025/checklist/aud-form-410" }), run("gradient", { theme: "b" })]);
[...r, ...r2].forEach((x) => x.status === "rejected" && console.log("FAIL", String(x.reason).split("\n").slice(0, 3).join(" ")));
const p = await (await b.newContext({ viewport: { width: 1560, height: 600 } })).newPage();
await p.setContent(`<body style="margin:16px;font:14px Inter,sans-serif">` + Object.entries(strips).map(([n, f]) => `<p style="margin:12px 0 4px">${n}</p><div style="display:flex;gap:6px">${f.map((x) => `<img height="44" src="data:image/png;base64,${readFileSync(`${OUT}/${x}.png`).toString("base64")}">`).join("")}</div>`).join(""));
await p.screenshot({ path: `${OUT}/filmstrip.png`, fullPage: true });
console.log("\nconsole errors:", [...new Set(errors)]); process.exit(0);
