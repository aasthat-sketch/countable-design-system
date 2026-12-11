// Settings opens inside Luka (Luka maximizes first, restores on close); Usage meter colours.
//   node scripts/design-review/settings-in-luka.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/settings-in-luka");
fs.mkdirSync(OUT, { recursive: true });
const URL_ = `${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`;
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const errors = [], c = {};
const p = await ctx.newPage();
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 160)); });
const openLuka = async (url) => { await p.goto(url, { waitUntil: "load" }); await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1200); await p.mouse.move(300, 600); };
const geo = () => p.evaluate(() => {
  const L = document.querySelector(".luka-alive").getBoundingClientRect();
  const d = document.querySelector('[role="dialog"][data-state="open"]'), ov = document.querySelector('.fixed.z-\\[51\\] [data-state="open"]:not([role="dialog"])');
  const r = d?.getBoundingClientRect(), o = ov?.getBoundingClientRect();
  // anything dimming the platform outside Luka?
  const outside = document.elementFromPoint(300, 500);
  return {
    luka: { left: Math.round(L.left), width: Math.round(L.width), pct: Math.round((L.width / innerWidth) * 100) },
    modal: r ? { w: Math.round(r.width), h: Math.round(r.height), maxH: Math.round(L.height * 0.8), centredX: Math.abs((r.left + r.right) / 2 - (L.left + L.right) / 2) < 2, centredY: Math.abs((r.top + r.bottom) / 2 - (L.top + L.bottom) / 2) < 2, insideLuka: r.left >= L.left && r.right <= L.right } : null,
    backdrop: o ? { left: Math.round(o.left), width: Math.round(o.width), matchesLuka: Math.abs(o.left - L.left) < 2 && Math.abs(o.width - L.width) < 2 } : null,
    platformAt300x500: outside?.closest(".luka-alive, [role=dialog]") ? "luka/modal" : (outside?.className?.toString().includes("bg-black") ? "overlay" : "platform"),
    tab: d ? [...d.querySelectorAll('[role="tab"][aria-selected="true"]')].map((t) => t.textContent).join() : null,
    font: d ? getComputedStyle(d).fontFamily.split(",")[0] : null,
  };
});
const shot = (f) => p.screenshot({ path: path.join(OUT, f) });

await openLuka(URL_);
c.before = await geo();
await shot("01-luka-at-50.png");
await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(700);
c.open = await geo();
c.platformFontOutsideLuka = await p.evaluate(() => getComputedStyle(document.querySelector(".layout-content")).fontFamily.split(",")[0]);
await shot("02-settings-open-luka-maximized.png");
await p.keyboard.press("Escape"); await p.waitForTimeout(700);
c.afterEsc = { ...(await geo()), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
await shot("03-settings-closed-luka-back-to-50.png");
// X and backdrop also restore
await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(600);
await p.locator('[role="dialog"] button.absolute.right-4').click(); await p.waitForTimeout(600);
c.afterX = { width: (await geo()).luka.width, focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(600);
const g = await geo(); // click the backdrop inside Luka, left of the modal
await p.mouse.click(g.luka.left + 60, 450); await p.waitForTimeout(600);
c.afterBackdrop = { width: (await geo()).luka.width, focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
// Already expanded: Settings keeps it expanded after close
await p.locator('.la-winctl [aria-label="Expand Luka"]').click(); await p.waitForTimeout(500);
await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(600);
await p.keyboard.press("Escape"); await p.waitForTimeout(600);
c.expandedStaysExpanded = (await geo()).luka.pct;
await p.locator('.la-winctl [aria-label="Collapse Luka"]').click(); await p.waitForTimeout(500);
// See all → Usage tab, same flow
await p.locator(".la-rail-foot .la-usage-b").click(); await p.waitForTimeout(450);
c.popover = await p.evaluate(() => document.querySelector(".la-usage-mini")?.innerText.replace(/\s+/g, " "));
await p.locator(".la-usage-mini-all").click(); await p.waitForTimeout(700);
c.seeAll = await geo();
await shot("04-see-all-usage-tab.png");
await p.keyboard.press("Escape"); await p.waitForTimeout(700);
c.seeAllClosed = { width: (await geo()).luka.width, focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };

// Usage meter at 30 / 70 / 95 (dev preview) and the default
const meter = async (q, file) => {
  await openLuka(q ? `${URL_}?usagePct=${q}` : URL_);
  const bb = await p.locator(".la-rail-foot .la-usage-b").boundingBox();
  await p.mouse.move(bb.x + 200, bb.y - 120, { steps: 3 }); await p.mouse.move(bb.x + 16, bb.y + 16, { steps: 6 }); await p.waitForTimeout(1200);
  const info = await p.evaluate(() => {
    const svg = document.querySelector(".la-rail-foot .la-usage-meter"), fill = svg.querySelector(".la-usage-meter-fill"), track = svg.querySelector(".la-usage-meter-track"), b = svg.getBoundingClientRect();
    const tip = [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join();
    return { level: svg.classList[1], fill: getComputedStyle(fill).fill, fillW: fill.getAttribute("width"), track: getComputedStyle(track).fill, size: `${Math.round(b.width)}x${Math.round(b.height)}`, outline: getComputedStyle(svg.querySelector("rect")).stroke, label: svg.closest("button").getAttribute("aria-label"), tip };
  });
  const L = await p.locator(".luka-alive").boundingBox();
  await p.screenshot({ path: path.join(OUT, file), clip: { x: L.x, y: L.y + L.height - 120, width: 320, height: 120 } });
  return info;
};
c.meter30 = await meter(30, "05-usage-30-blue.png");
c.meter70 = await meter(70, "06-usage-70-amber.png");
c.meter95 = await meter(95, "07-usage-95-red.png");
c.meterDefault = await meter(0, "08-usage-default.png");
c.tokens = await p.evaluate(() => { const s = getComputedStyle(document.documentElement); return { link: s.getPropertyValue("--link").trim(), warn: s.getPropertyValue("--connection-warning").trim(), destructive: s.getPropertyValue("--destructive").trim(), border: s.getPropertyValue("--border").trim() }; });
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
