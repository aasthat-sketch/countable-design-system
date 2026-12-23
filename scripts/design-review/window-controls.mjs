// Luka window controls: size, spacing, alignment and tooltips on the live page.
//   node scripts/design-review/window-controls.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const OUT = path.resolve("design-review/window-controls");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
const errors = []; p.on("pageerror", (e) => errors.push(e.message));
await p.goto("http://localhost:5174/engagements/AUD-NPM-Dec312025/checklist/aud-form-410", { waitUntil: "networkidle" });
await p.locator(".luka-hdr-btn").click(); await p.waitForSelector(".luka-alive .la-winctl"); await p.waitForTimeout(900);
const measure = () => p.evaluate(() => {
  const r = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  const L = r(document.querySelector(".luka-alive")), bar = r(document.querySelector(".la-bar")), btns = [...document.querySelectorAll(".la-winctl button")];
  const bb = btns.map(r);
  return {
    order: btns.map((x) => x.getAttribute("aria-label")),
    size: bb.map((x) => `${x.w}×${x.h}`), icon: btns.map((x) => Math.round(x.querySelector("svg").getBoundingClientRect().width)),
    gaps: bb.slice(1).map((x, i) => Math.round(x.x - (bb[i].x + bb[i].w))),
    rightInset: Math.round(L.x + L.w - (bb[3].x + bb[3].w)),
    centreOffset: Math.round(((bb[0].y + bb[0].h / 2) - (bar.y + (bar.h - 1) / 2)) * 10) / 10,
    titleCentreOffset: (() => { const t = document.querySelector(".la-bar .la-icon-btn"); if (!t) return null; const tb = t.getBoundingClientRect(); return Math.round(((tb.top + tb.height / 2) - (bar.y + (bar.h - 1) / 2)) * 10) / 10; })(),
    colour: getComputedStyle(btns[0]).color, lukaW: Math.round(L.w),
  };
});
const tip = async (label, file) => {
  // Move like a real pointer (in steps): a single jump can skip the pointermove a tooltip opens on
  const bb = await p.locator(`.la-winctl [aria-label="${label}"]`).boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height + 30, { steps: 4 });
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 6 });
  await p.waitForTimeout(1100);
  const text = await p.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join(" | "));
  const w = await p.locator(".la-winctl").boundingBox();
  await p.screenshot({ path: path.join(OUT, file), clip: { x: w.x - 160, y: w.y - 14, width: w.width + 176, height: w.height + 64 } });
  await p.mouse.move(700, 880); await p.waitForTimeout(300);
  return text;
};
const checks = { default: await measure() };
await p.mouse.move(700, 880); await p.waitForTimeout(300);
await p.screenshot({ path: path.join(OUT, "01-top-bar.png"), clip: { x: 632 + 792 - 520, y: 62, width: 528, height: 84 } });
checks.tooltips = {
  minimize: await tip("Minimize Luka", "02-tooltip-minimize.png"),
  expand: await tip("Expand Luka", "03-tooltip-expand.png"),
  popout: await tip("Pop out", "04-tooltip-pop-out.png"),
  close: await tip("Close Luka", "05-tooltip-close.png"),
};
// Behaviour unchanged: expand fills the platform width, then collapses back
await p.locator('.la-winctl [aria-label="Expand Luka"]').click(); await p.waitForTimeout(500);
checks.expanded = await measure();
checks.tooltips.collapse = await tip("Collapse Luka", "06-tooltip-collapse-expanded.png");
await p.locator('.la-winctl [aria-label="Collapse Luka"]').click(); await p.waitForTimeout(500);
checks.collapsedBackTo = (await measure()).lukaW;
await p.locator('.la-winctl [aria-label="Minimize Luka"]').click(); await p.waitForTimeout(500);
checks.minimizeHides = await p.evaluate(() => getComputedStyle(document.querySelector(".luka-alive")).visibility === "hidden");
await p.locator(".luka-hdr-btn").click(); await p.waitForTimeout(600);
await p.locator('.la-winctl [aria-label="Close Luka"]').click(); await p.waitForTimeout(500);
checks.closeCloses = (await p.locator(".luka-alive").count()) === 0;
checks.errors = errors;
await b.close();
console.log(JSON.stringify(checks, null, 1));
