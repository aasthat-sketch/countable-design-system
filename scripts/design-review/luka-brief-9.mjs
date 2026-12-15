// Luka brief 9: rail sections (headings, collapse, filters) and the search dialog in Luka colours.
// Usage: node scripts/design-review/luka-brief-9.mjs <section 1-5> [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = "design-review/luka-brief-9";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const away = () => p.mouse.move(1300, 120);
const rect = async (loc) => { const r = await loc.boundingBox(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
if (await L(".la-rail.is-collapsed").count()) {
  await L(".la-fly-mid").hover(); await p.waitForTimeout(500);
  await L(".la-fly-menu").click(); await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
}
const rail = await rect(L(".la-rail"));
const railShot = (name, h = 640) => p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: rail.x, y: rail.y, width: rail.w, height: h } });
const head = (sec) => L(`.la-rail [data-sec="${sec}"]`);
// Heading metrics: font, colour, space above (from the previous row) and to the first row
const metrics = () => p.evaluate(() => {
  const r = {};
  for (const sec of ["pinned", "recents"]) {
    const h = document.querySelector(`.luka-alive .la-rail [data-sec="${sec}"]`);
    if (!h) continue;
    const label = h.querySelector(".la-sec-btn") || h;
    const cs = getComputedStyle(label);
    const hb = h.getBoundingClientRect();
    // The heading text's own box (not the padded row)
    const tn = [...label.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || label.querySelector(".la-sec-txt")?.firstChild;
    const rg = document.createRange(); rg.selectNodeContents(tn); const tb = rg.getBoundingClientRect();
    let prev = h.previousElementSibling; while (prev && !prev.getBoundingClientRect().height) prev = prev.previousElementSibling;
    let next = h.nextElementSibling; while (next && !next.classList.contains("luka-thread-item") && !next.querySelector?.(".luka-thread-item")) next = next.nextElementSibling;
    const nb = next?.querySelector?.(".luka-thread-item")?.getBoundingClientRect() || next?.getBoundingClientRect();
    r[sec] = {
      font: `${cs.fontSize}/${cs.fontWeight} ${cs.color}`,
      icon: h.querySelectorAll(":scope > svg").length,
      above: prev ? Math.round(tb.top - prev.getBoundingClientRect().bottom) : null,
      toRow: nb ? Math.round(nb.top - tb.bottom) : null,
      rowH: nb ? Math.round(nb.height) : null,
      rowFont: next ? getComputedStyle(next.querySelector?.(".truncate") || next).fontSize : null,
      hb: Math.round(hb.height),
    };
  }
  return r;
});

if (SEC === "1") {
  out.metrics = await metrics();
  await railShot("1-sections-open");
}
console.log(JSON.stringify(out, null, 1));
await b.close();
