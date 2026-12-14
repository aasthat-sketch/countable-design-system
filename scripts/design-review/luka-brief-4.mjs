// Luka brief 4 (New thread icon, rail resize, right panel header, Details + Share, prompt row, save icon).
// Usage: node scripts/design-review/luka-brief-4.mjs <section> [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = `design-review/luka-brief-4/${SEC}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const open = async (path = "/dashboard") => {
  await p.goto(`${BASE}${path}`, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
  await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
};
const L = (s) => p.locator(`.luka-alive ${s}`);
const shot = async (n, clip) => { await p.screenshot({ path: `${OUT}/${n}.png`, clip: clip ?? await p.locator(".luka-alive").boundingBox() }); };
const box = async (s) => { const r = await L(s).first().boundingBox(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cy: r.y + r.height / 2 }; };
const css = (s, props) => L(s).first().evaluate((el, props) => Object.fromEntries(props.map((k) => [k, getComputedStyle(el)[k]])), props);
const away = () => p.mouse.move(900, 450);
const setDev = (patch) => p.evaluate((patch) => { const k = "luka-dev-v1"; sessionStorage.setItem(k, JSON.stringify({ ...JSON.parse(sessionStorage.getItem(k) || "{}"), ...patch })); }, patch);
const pinRail = async () => {
  if (!(await L(".la-rail.is-collapsed").count())) return;
  await L(".la-fly-mid").hover(); await p.waitForTimeout(500);
  await L(".la-fly-menu").click(); await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
};
const railClip = async (h = 420) => { const r = await L(".la-rail").boundingBox(); return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, h) }; };

const pickMode = async (m) => { await p.locator(".luka-dev [role=radiogroup][aria-label='Mode switch'] button", { hasText: m }).click(); await p.waitForTimeout(300); };

if (SEC === "1") {
  await open("/dashboard"); await pinRail();
  for (const m of ["A", "B"]) {
    await pickMode(m);
    const nt = await box(".la-ptop.la-rail-top .la-new-c"); const ctl = await box(m === "A" ? ".la-ptop.la-rail-top .la-seg2" : ".la-ptop.la-rail-top .la-mode-pick"); const filt = await box(".la-ptop.la-rail-top .la-filter-btn");
    out[m] = { newThread: nt, toggle: ctl, filter: filt, rightEdgeDiff: (nt.x + nt.w) - (filt.x + filt.w), sameRow: Math.abs(nt.cy - ctl.cy) < 1, css: await css(".la-ptop.la-rail-top .la-new-c", ["backgroundColor", "color", "borderRadius", "width", "height"]), label: await L(".la-ptop.la-rail-top .la-new-c").getAttribute("aria-label"), text: await L(".la-ptop.la-rail-top .la-new-c").innerText() };
    await L(".la-ptop.la-rail-top .la-new-c").hover(); await p.waitForTimeout(800);
    out[m].tip = await p.locator("[role=tooltip]").first().textContent().catch(() => null);
    await shot(`${m}-hover`, await railClip(200)); await away(); await p.waitForTimeout(400);
  }
  await pickMode("A");
}
console.log(JSON.stringify(out, null, 1));
await b.close();
