// Luka brief 18: no row hover tooltip; Pin and Delete look the same on every thread row.
// Usage: node scripts/design-review/luka-brief-18.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-18";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {}, pages: {} };
const shots = [];

for (const [key, path] of [["checklist", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"], ["dashboard", "/dashboard"]]) {
  const res = { rows: {} };
  out.pages[key] = res;
  try {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); });
    const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(`${key}: ${e}`));
    const L = (s) => p.locator(`.luka-alive ${s}`);
    await p.goto(`${BASE}${path}`, { waitUntil: "load" });
    await p.locator(".luka-pill").click({ timeout: 60000 });
    await L("textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(800);
    await L('[aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(500);
    // Make sure there is an active row
    await L(".luka-thread-item").first().click(); await p.waitForTimeout(900);
    const pick = async () => p.evaluate(() => {
      const rows = [...document.querySelectorAll(".luka-alive .luka-thread-item")];
      const idx = (f) => rows.findIndex(f);
      const inPinned = (r) => { let e = r; while ((e = e.previousElementSibling)) { if (e.matches?.(".la-sec")) return e.dataset.sec === "pinned"; } return false; };
      return {
        active: idx((r) => r.classList.contains("is-active")),
        unread: idx((r) => !r.classList.contains("is-active") && r.querySelector(".la-ri-dot")),
        normal: idx((r) => !r.classList.contains("is-active") && !r.querySelector(".la-ri-dot") && !inPinned(r)),
        pinned: idx((r) => !r.classList.contains("is-active") && !r.querySelector(".la-ri-dot") && inPinned(r)),
      };
    });
    const which = await pick();
    res.which = which;
    const read = (btn) => btn.evaluate((el) => { const c = getComputedStyle(el), s = getComputedStyle(el.querySelector("svg")), r = el.getBoundingClientRect(), sr = el.querySelector("svg").getBoundingClientRect(); return { box: `${Math.round(r.width)}×${Math.round(r.height)} r${c.borderRadius}`, icon: `${Math.round(sr.width)}px sw${s.strokeWidth} fill:${s.fill}`, color: s.color, bg: c.backgroundColor }; });
    for (const [kind, i] of Object.entries(which)) {
      if (i < 0) { res.rows[kind] = "none on this page"; continue; }
      const row = L(".luka-thread-item").nth(i);
      const pin = row.locator(".la-act").first(), del = row.locator(".la-act.is-delete");
      await p.mouse.move(5, 5); await p.waitForTimeout(150);
      await row.hover({ position: { x: 40, y: 10 } }); await p.waitForTimeout(800);
      const tip = await p.locator("[role=tooltip]").count();
      const gap = await row.locator(".la-acts").evaluate((el) => { const [a, b] = el.querySelectorAll(".la-act"); return Math.round(b.getBoundingClientRect().left - a.getBoundingClientRect().right); });
      const rest = { pin: await read(pin), del: await read(del) };
      const box = await row.boundingBox(); const clip = { x: box.x - 8, y: box.y - 6, width: box.width + 16, height: box.height + 12 };
      if (key === "checklist") { await p.screenshot({ path: `${OUT}/${kind}-1-rest.png`, clip }); shots.push([`${kind}-1-rest.png`, `${kind}: row hover`]); }
      await pin.hover(); await p.waitForTimeout(250);
      const pinHover = await read(pin);
      if (key === "checklist") { await p.screenshot({ path: `${OUT}/${kind}-2-pin-hover.png`, clip }); shots.push([`${kind}-2-pin-hover.png`, `${kind}: Pin hover`]); }
      await del.hover(); await p.waitForTimeout(250);
      const delHover = await read(del);
      if (key === "checklist") { await p.screenshot({ path: `${OUT}/${kind}-3-delete-hover.png`, clip }); shots.push([`${kind}-3-delete-hover.png`, `${kind}: Delete hover`]); }
      await p.mouse.move(5, 5); await row.focus(); await p.keyboard.press("Tab"); await p.waitForTimeout(150); const focus = await p.evaluate(() => { const a = document.activeElement; return `${a?.getAttribute("aria-label")} ${getComputedStyle(a).boxShadow} r${getComputedStyle(a).borderRadius}`; });
      if (key === "checklist" && kind === "normal") { await p.screenshot({ path: `${OUT}/normal-4-pin-focus.png`, clip }); shots.push(["normal-4-pin-focus.png", "normal: Pin keyboard focus"]); }
      res.rows[kind] = { tooltipOnRowHover: tip, gap, rest, pinHover, delHover, focus };
    }
    await ctx.close();
  } catch (e) { out.fails[key] = String(e).split("\n")[0]; }
}

// Contact sheet: one line per row kind (rest · Pin hover · Delete hover)
const kinds = [...new Set(shots.map(([f]) => f.split("-")[0]))];
writeFileSync("/tmp/luka-b18-sheet.html", `<html><body style="margin:0;padding:24px;background:#fff;font:600 13px system-ui;color:#181b1f;display:grid;gap:18px">
${kinds.map((k) => `<div style="display:flex;gap:20px;align-items:flex-start">${shots.filter(([f]) => f.startsWith(k + "-")).map(([f, c]) => `<figure style="margin:0"><figcaption style="margin:0 0 6px">${c}</figcaption><img src="file://${resolve(`${OUT}/${f}`)}" style="zoom:0.5;border:1px solid #eee;border-radius:6px"></figure>`).join("")}</div>`).join("")}
<p style="font-weight:400;margin:0">Row hover shows no tooltip; Pin and Delete keep their own (“Pin”/“Unpin”, “Delete”).</p></body></html>`);
const sp = await (await b.newContext({ viewport: { width: 900, height: 500 }, deviceScaleFactor: 2 })).newPage();
await sp.goto("file:///tmp/luka-b18-sheet.html"); await sp.waitForTimeout(400);
await sp.screenshot({ path: `${OUT}/brief-18-sheet.png`, fullPage: true });
await b.close();
console.log(JSON.stringify(out, null, 1));
