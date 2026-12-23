// Usage dial (arc + needle, colour by level) and the popover bars at 30 / 70 / 95 (dev ?usagePct) and the default.
//   node scripts/design-review/usage-dial.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/usage-dial");
fs.mkdirSync(OUT, { recursive: true });
const URL_ = `${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`;
const b = await chromium.launch({ channel: "chrome" });
const errors = [], c = {};
for (const [q, name] of [[30, "30-purple"], [70, "70-amber"], [95, "95-red"], [0, "default-62"]]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 160)); });
  await p.goto(q ? `${URL_}?usagePct=${q}` : URL_, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1200);
  const btn = p.locator(".la-rail-foot .la-usage-b");
  const bb = await btn.boundingBox();
  await p.mouse.move(bb.x + 200, bb.y - 120, { steps: 3 }); await p.mouse.move(bb.x + 16, bb.y + 16, { steps: 6 }); await p.waitForTimeout(1200);
  const r = {};
  Object.assign(r, await p.evaluate(() => {
    const svg = document.querySelector(".la-rail-foot .la-usage-dial"), arc = svg.querySelector(".la-usage-dial-arc"), nd = svg.querySelector(".la-usage-dial-needle"), tr = svg.querySelector(".la-usage-dial-track");
    const settingsIc = document.querySelector('.la-rail-foot [aria-label="Settings"] svg');
    const a = getComputedStyle(arc), n = getComputedStyle(nd);
    // needle tip in screen space vs. the arc's end point
    const m = nd.getScreenCTM(), tip = new DOMPoint(8, 4.25).matrixTransform(m);
    const len = 100, pct = parseFloat(arc.getAttribute("stroke-dasharray"));
    const ang = (pct / 100) * 2 * Math.PI, end = new DOMPoint(8 + 6.25 * Math.sin(ang), 8 - 6.25 * Math.cos(ang)).matrixTransform(svg.getScreenCTM());
    const centre = new DOMPoint(8, 8).matrixTransform(svg.getScreenCTM());
    const dir = (p) => Math.atan2(p.x - centre.x, -(p.y - centre.y));
    const tip_ = [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join();
    return {
      level: svg.classList[1], arcDash: a.strokeDasharray, arc: a.stroke, needle: n.stroke, track: getComputedStyle(tr).stroke,
      needlePointsAtArcEnd: Math.abs(((dir(tip) - dir(end) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) < 0.02,
      size: `${Math.round(svg.getBoundingClientRect().width)}x${Math.round(svg.getBoundingClientRect().height)}`,
      strokeW: a.strokeWidth, settingsIcon: settingsIc ? `${Math.round(settingsIc.getBoundingClientRect().width)}px sw ${getComputedStyle(settingsIc).strokeWidth}` : null,
      transitions: `${a.transitionProperty} ${a.transitionDuration} ${a.transitionTimingFunction} | ${n.transitionProperty}`,
      label: svg.closest("button").getAttribute("aria-label"), tip: tip_,
    };
  }));
  const L = await p.locator(".luka-alive").boundingBox();
  await p.screenshot({ path: path.join(OUT, `icon-${name}.png`), clip: { x: L.x, y: L.y + L.height - 120, width: 320, height: 120 } });
  await btn.click(); await p.waitForTimeout(500);
  r.popover = await p.evaluate(() => {
    const m = document.querySelector(".la-usage-mini");
    return { text: m.innerText.replace(/\s+/g, " "), bars: [...m.querySelectorAll(".la-usage-mini-row")].map((row) => { const s = row.querySelector(".la-usage-mini-bar > span"), bar = row.querySelector(".la-usage-mini-bar"); return `${row.className.split(" ")[1]} ${s.style.width} fill=${getComputedStyle(s).backgroundColor} track=${getComputedStyle(bar).backgroundColor}`; }) };
  });
  const pb = await p.locator(".la-usage-mini").boundingBox();
  await p.screenshot({ path: path.join(OUT, `popover-${name}.png`), clip: { x: L.x, y: pb.y - 20, width: pb.x + pb.width + 20 - L.x, height: L.y + L.height - pb.y + 20 } });
  c[name] = r;
  await ctx.close();
}
// reduced motion: no transitions
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage(); await p.goto(URL_, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1200);
  c.reduced = await p.evaluate(() => getComputedStyle(document.querySelector(".la-usage-dial-arc")).transitionProperty + " / " + getComputedStyle(document.querySelector(".la-usage-dial-needle")).transitionProperty);
  await ctx.close();
}
c.tokens = await (async () => { const ctx = await b.newContext(); const p = await ctx.newPage(); await p.goto(URL_, { waitUntil: "load" }); const t = await p.evaluate(() => { const s = getComputedStyle(document.documentElement); return { warn: `hsl(${s.getPropertyValue("--connection-warning").trim()})`, red: `hsl(${s.getPropertyValue("--destructive").trim()})`, border: `hsl(${s.getPropertyValue("--border").trim()})` }; }); await ctx.close(); return t; })();
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
