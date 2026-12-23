// Luka brief 15: Ask Luka pill with its 1px border (off, hover, on + working/attention checks),
// Report = Flag only, and even 4px gaps in the reply action row.
// Usage: node scripts/design-review/luka-brief-15.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-15";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], pill: {} };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
const pill = p.locator(".luka-pill"); await pill.waitFor({ timeout: 60000 });
const readPill = () => pill.evaluate((el) => { const c = getComputedStyle(el), r = el.getBoundingClientRect(); const ic = document.querySelector(".luka-pill-divider")?.nextElementSibling?.getBoundingClientRect(); return { centreVsIcons: ic ? Math.round((r.top + r.height / 2) - (ic.top + ic.height / 2)) : null, padding: c.padding, border: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`, size: `${Math.round(r.width)}×${Math.round(r.height)}`, shadow: c.boxShadow, filter: c.filter }; });
const clip = async () => { const r = await pill.boundingBox(); return { x: r.x - 24, y: Math.max(0, r.y - 14), width: r.width + 48, height: r.height + 30 }; };
await p.mouse.move(700, 600); await p.waitForTimeout(400);
out.pill.off = await readPill(); await p.screenshot({ path: `${OUT}/pill-1-off.png`, clip: await clip() });
await pill.hover(); await p.waitForTimeout(500);
out.pill.hover = await readPill(); await p.screenshot({ path: `${OUT}/pill-2-hover.png`, clip: await clip() });
out.dev = await p.evaluate(() => [...document.querySelectorAll(".luka-dev-label")].map((x) => x.textContent));
// Working / attention via the dev State preview
for (const st of ["Working", "Attention"]) {
  await p.locator(`.luka-dev [role=radiogroup][aria-label="State"] button`, { hasText: st }).click(); await p.mouse.move(700, 600); await p.waitForTimeout(300);
  out.pill[st.toLowerCase()] = await readPill();
}
await p.locator(`.luka-dev [role=radiogroup][aria-label="State"] button`, { hasText: "Live" }).click();
await pill.click(); await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.mouse.move(700, 600); await p.waitForTimeout(800);
out.pill.on = await readPill(); await p.screenshot({ path: `${OUT}/pill-3-on.png`, clip: await clip() });
// A Luka reply and its action row
await p.locator('.luka-alive [aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(500);
await p.locator(".luka-alive .luka-thread-item").first().click(); await p.waitForTimeout(1200);
const row = p.locator(".luka-alive .la-msg-acts.is-luka").first(); await row.waitFor();
out.row = await row.evaluate((el) => {
  const bs = [...el.querySelectorAll(".la-msg-act")].filter((x) => x.offsetParent);
  const rs = bs.map((x) => x.getBoundingClientRect());
  return { order: bs.map((x) => x.getAttribute("aria-label")), gaps: rs.slice(1).map((r, i) => Math.round(r.left - rs[i].right)), report: el.querySelector('[aria-label="Report a problem"] svg')?.getAttribute("class") };
});
await p.mouse.move(5, 5); await p.waitForTimeout(400);
const msg = p.locator(".luka-alive .la-msg:has(> .la-msg-acts.is-luka)").first();
const mr = await msg.boundingBox();
await p.screenshot({ path: `${OUT}/reply-action-row.png`, clip: { x: mr.x - 16, y: mr.y - 16, width: mr.width + 32, height: mr.height + 32 } });
const rr = await row.boundingBox();
await p.screenshot({ path: `${OUT}/action-row-zoom.png`, clip: { x: rr.x - 12, y: rr.y - 10, width: rr.width + 24, height: rr.height + 20 } });

await row.locator('[aria-label="Report a problem"]').hover(); await p.waitForTimeout(700);
out.reportTip = await p.locator("[role=tooltip]").last().textContent().catch(() => null);

// Contact sheet
const img = (f, cap) => `<figure style="margin:0"><figcaption style="margin:0 0 8px">${cap}</figcaption><img src="file://${resolve(`${OUT}/${f}`)}" style="zoom:0.5;border-radius:6px"></figure>`;
writeFileSync("/tmp/luka-b15-sheet.html", `<html><body style="margin:0;padding:24px;background:#fff;font:600 15px system-ui;color:#181b1f">
<div style="display:flex;gap:24px;margin-bottom:28px">${img("pill-1-off.png", "Off")}${img("pill-2-hover.png", "Hover")}${img("pill-3-on.png", "On")}</div>
<div style="display:flex;gap:28px;align-items:flex-start">${img("reply-action-row.png", "Luka reply")}${img("action-row-zoom.png", "Action row: 4px between every icon")}</div></body></html>`);
const sp = await (await b.newContext({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: 2 })).newPage();
await sp.goto("file:///tmp/luka-b15-sheet.html"); await sp.waitForTimeout(400);
await sp.screenshot({ path: `${OUT}/brief-15-sheet.png`, fullPage: true });
await b.close();
console.log(JSON.stringify(out, null, 2));
