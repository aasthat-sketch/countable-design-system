// Luka's mark (Lucide Sparkles) in place of the orb, aurora off: button (rest, working), empty state, Working / Worked for, both themes,
// Workspaces, reduced motion, the design system tab, and the custom sparkle and the orb restored through the flag.
// Usage: node scripts/design-review/luka-sparkle.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174", OUT = "design-review/luka-sparkles-lucide";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const errors = [];
const page = async ({ theme = "a", dev = {}, reduce = false, flag = null, path = "dashboard" } = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: reduce ? "reduce" : "no-preference" });
  await ctx.addInitScript(([t, d]) => { localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.setItem("luka-dev-hidden-v1", t === "b" ? "0" : "1"); sessionStorage.setItem("luka-theme-demo-v1", t); sessionStorage.setItem("luka-dev-v1", JSON.stringify(d)); }, [theme, dev]);
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  // The flags as if edited in the file (dev server only)
  if (flag) await p.route(/luka\/featureFlags\.ts/, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace('lukaMark: "sparkles"', `lukaMark: "${flag}"`).replace("aurora: false", `aurora: ${flag === "orb"}`) }); });
  await p.goto(`${BASE}/${path}`, { waitUntil: "load" });
  // The gradient applies once the review panel has shown; then tuck the panel away
  if (theme === "b") { await p.locator(".luka-dev-x").click(); await p.waitForTimeout(400); }
  return p;
};
const mark = (p, sel) => p.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const c = getComputedStyle(e), s = e.querySelector("stop"), r = e.getBoundingClientRect(); return { size: `${r.width}x${r.height}`, icon: e.classList.contains("lucide-sparkles") ? "lucide" : "custom", strokeW: c.strokeWidth, colour: s ? [...e.querySelectorAll("stop")].map((x) => getComputedStyle(x).stopColor).join(" → ") : c.stroke, anim: c.animationName === "none" ? "still" : `${c.animationName} ${c.animationDuration}`, filter: c.filter, shadow: c.boxShadow }; }, sel);
const open = async (p) => { await p.locator(".luka-pill").click(); await p.locator(".la-hdr").waitFor(); await p.mouse.move(300, 870); await p.waitForTimeout(900); };
const clip = async (p, sel, name, pad = 14) => { const r = await p.locator(sel).last().boundingBox(); await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: r.x - pad, y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2 } }); };
const log = (k, v) => console.log(k, JSON.stringify(v));

const run = async (theme) => {
  const t = theme === "a" ? "purple" : "gradient", p = await page({ theme });
  await p.locator(".luka-pill").waitFor(); await p.waitForTimeout(500);
  await clip(p, ".luka-pill", `button-rest-${t}`); log(`${t} button rest`, await mark(p, ".luka-pill .la-mark"));
  await open(p); await p.screenshot({ path: `${OUT}/empty-${t}.png` });
  log(`${t} greeting`, await mark(p, ".la-hero .la-mark"));
  log(`${t} layout`, await p.evaluate(() => { const g = (q) => document.querySelector(q).getBoundingClientRect(); return { markToGreeting: g(".la-home .la-welcome h2").top - g(".la-home .la-hero").bottom, auroraBlobs: document.querySelectorAll(".la-aurora span").length, bg: getComputedStyle(document.querySelector(".luka-alive")).backgroundColor, orbs: document.querySelectorAll("[class*='-orb']:not([class*='proc'])").length }; }));
  await p.locator(".luka-alive textarea").last().fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
  await p.locator(".la-status.is-working").waitFor(); await p.waitForTimeout(1300);
  await p.screenshot({ path: `${OUT}/working-${t}.png` }); await clip(p, ".la-status", `status-working-${t}`);
  log(`${t} status working`, await mark(p, ".la-status.is-working .la-mark")); log(`${t} button working`, await mark(p, ".luka-pill .la-mark"));
  await clip(p, ".luka-pill", `button-working-${t}`);
  await p.locator(".la-status.is-done").first().waitFor(); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/worked-for-${t}.png` }); await clip(p, ".la-status.is-done", `status-worked-for-${t}`);
  log(`${t} status done`, await mark(p, ".la-status.is-done .la-mark")); log(`${t} button after`, await mark(p, ".luka-pill .la-mark"));
};
const workspace = async () => {
  const p = await page(); await open(p); await p.locator('[aria-label="Keep sidebar open"]').click();
  await p.locator('.la-seg2 [role=tab][aria-label="Workspaces"]').first().dispatchEvent("click"); await p.locator(".la-ws-open").first().click(); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/workspaces.png` }); log("workspace", await mark(p, ".la-ws .la-mark"));
};
const reduced = async () => {
  const p = await page({ reduce: true, dev: { button: "working" } }); log("reduced button working", [await p.locator(".luka-pill.is-working").count(), await mark(p, ".luka-pill .la-mark")]);
  await open(p); await p.locator(".luka-alive textarea").last().fill("Reconcile"); await p.keyboard.press("Enter"); await p.locator(".la-status.is-working").waitFor(); log("reduced status", await mark(p, ".la-status .la-mark"));
};
const restored = async (flag) => {
  const p = await page({ flag }); await open(p); await p.screenshot({ path: `${OUT}/flag-${flag}.png` });
  log(`flag ${flag}`, await p.evaluate(() => ({ lucide: document.querySelectorAll(".la-mark.lucide").length, heroOrb: !!document.querySelector(".la-hero-orb"), blobs: document.querySelectorAll(".la-aurora span").length, sparkles: document.querySelectorAll(".la-mark").length })));
};
const ds = async () => {
  const p = await page({ path: "design-system" }); await p.getByRole("tab", { name: /Luka/ }).first().click();
  for (const [tab, find] of [["Colors", "Luka sparkle"], ["Motion", "Luka sparkle pulse"], ["Components", "Luka sparkle"]]) {
    await p.getByRole("tab", { name: tab, exact: true }).last().click(); await p.waitForTimeout(400);
    const e = p.getByText(find).first(); await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/design-system-${tab.toLowerCase()}.png` });
    log(`ds ${tab}`, { orbText: await p.evaluate(() => (document.querySelector("main") || document.body).innerText.match(/[^\n]*\borb\b[^\n]*/gi)) });
  }
};
const r = await Promise.allSettled([run("a"), run("b"), workspace(), reduced(), restored("custom"), restored("orb"), ds()]);
r.forEach((x, i) => x.status === "rejected" && console.log("FAIL", i, String(x.reason).split("\n").slice(0, 3).join(" ")));
console.log("console errors:", [...new Set(errors)]);
process.exit(0);
