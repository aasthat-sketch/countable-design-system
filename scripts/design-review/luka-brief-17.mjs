// Luka brief 17: red Delete icon on thread rows and the Delete thread dialog inside Luka.
// Usage: node scripts/design-review/luka-brief-17.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-17";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {} };
const step = async (name, fn) => { try { await fn(); } catch (e) { out.fails[name] = String(e).split("\n")[0]; } };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const clipOf = async (loc, pad = 10) => { const r = await loc.boundingBox(); return { x: r.x - pad, y: r.y - pad, width: r.width + pad * 2, height: r.height + pad * 2 }; };
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-pill").click({ timeout: 60000 });
await L("textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(800);
await L('[aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(500);
await L(".luka-thread-item").first().click(); await p.waitForTimeout(1000);
out.panel = await L("").first().evaluate((el) => `${Math.round(el.getBoundingClientRect().width)} of ${innerWidth}`).catch(() => null);

// 1. Red trash icon: row hover (icon at rest) and icon hover
const row = L(".luka-thread-item").nth(3);
const trash = row.locator('[aria-label="Delete"]');
await step("icon", async () => {
  await row.hover(); await p.waitForTimeout(200);
  out.iconRest = await trash.evaluate((el) => { const c = getComputedStyle(el), r = el.getBoundingClientRect(); return { color: c.color, bg: c.backgroundColor, size: `${Math.round(r.width)}×${Math.round(r.height)}`, radius: c.borderRadius, title: el.title }; });
  await p.screenshot({ path: `${OUT}/1a-row-hover-trash-rest.png`, clip: await clipOf(row) });
  await trash.hover(); await p.waitForTimeout(250);
  out.iconHover = await trash.evaluate((el) => { const c = getComputedStyle(el); return { color: c.color, bg: c.backgroundColor }; });
  await p.screenshot({ path: `${OUT}/1b-row-trash-hover.png`, clip: await clipOf(row) });
});

// 2. Dialog
await step("dialog", async () => {
  const name = await row.locator("span.truncate").textContent();
  await trash.click(); await p.waitForTimeout(400);
  const dlg = p.locator(".la-del-dlg");
  out.dialog = await dlg.evaluate((el) => {
    const c = getComputedStyle(el), r = el.getBoundingClientRect(), host = el.parentElement.getBoundingClientRect(), luka = document.querySelector(".luka-alive").getBoundingClientRect();
    const t = getComputedStyle(el.querySelector(".la-del-title")), d = getComputedStyle(el.querySelector(".la-del-body"));
    const btns = [...el.querySelectorAll("button")].map((x) => { const s = getComputedStyle(x), br = x.getBoundingClientRect(); return { t: x.textContent, h: Math.round(br.height), bg: s.backgroundColor, color: s.color, x: Math.round(br.left) }; });
    const ov = document.querySelector(".la-del-dlg")?.previousElementSibling; const ovr = ov?.getBoundingClientRect();
    return {
      text: el.innerText, size: `${Math.round(r.width)}×${Math.round(r.height)}`, padding: c.padding, radius: c.borderRadius, border: `${c.borderTopWidth} ${c.borderTopColor}`, bg: c.backgroundColor,
      centreInLuka: [Math.round(r.left + r.width / 2 - (luka.left + luka.width / 2)), Math.round(r.top + r.height / 2 - (luka.top + luka.height / 2))],
      overlay: ovr ? { bg: getComputedStyle(ov).backgroundColor, x: Math.round(ovr.left), w: Math.round(ovr.width), lukaX: Math.round(luka.left), lukaW: Math.round(luka.width) } : null,
      title: `${t.fontSize}/${t.fontWeight} ${t.color}`, body: `${d.fontSize} ${d.color}`, btns, gap: btns.length === 2 ? Math.round(el.querySelectorAll("button")[1].getBoundingClientRect().left - el.querySelectorAll("button")[0].getBoundingClientRect().right) : null,
      focus: document.activeElement?.textContent, anim: c.animationName,
    };
  });
  out.dialog.nameShown = out.dialog.text.includes(name);
  await p.screenshot({ path: `${OUT}/2a-delete-dialog.png` });
  await p.keyboard.press("Tab"); out.tab1 = await p.evaluate(() => document.activeElement?.textContent);
  await p.keyboard.press("Tab"); out.tab2 = await p.evaluate(() => document.activeElement?.textContent);
  await dlg.locator(".la-del-btn").hover(); await p.waitForTimeout(250);
  out.deleteHover = await dlg.locator(".la-del-btn").evaluate((el) => getComputedStyle(el).backgroundColor);
  await p.screenshot({ path: `${OUT}/2b-delete-button-hover.png`, clip: await clipOf(dlg, 16) });
  // Esc cancels, focus back on the row
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  out.escFocus = await p.evaluate(() => document.activeElement?.classList.contains("luka-thread-item") ? document.activeElement.textContent.trim().slice(0, 30) : document.activeElement?.tagName);
  out.escKept = (await L(".luka-thread-item span.truncate").allTextContents()).includes(name);
  // Backdrop click cancels
  await row.hover(); await trash.click(); await p.waitForTimeout(300);
  await p.mouse.click(1000, 120); await p.waitForTimeout(300);
  out.backdropClosed = (await p.locator(".la-del-dlg").count()) === 0;
  // Delete a closed thread → toast
  await row.hover(); await trash.click(); await p.waitForTimeout(300);
  await p.locator(".la-del-dlg .la-del-btn").click(); await p.waitForTimeout(400);
  out.deleted = { gone: !(await L(".luka-thread-item span.truncate").allTextContents()).includes(name), toast: await p.locator("[data-sonner-toast]").last().innerText().catch(() => null) };
  await p.screenshot({ path: `${OUT}/3-thread-deleted-toast.png` });
  // Delete the open thread → new empty thread
  await p.waitForTimeout(2200);
  const act = L(".luka-thread-item.is-active"); const an = await act.locator("span.truncate").textContent();
  await act.hover(); await act.locator('[aria-label="Delete"]').click(); await p.waitForTimeout(300);
  await p.locator(".la-del-dlg .la-del-btn").click(); await p.waitForTimeout(600);
  out.deleteOpen = { name: an, activeLeft: await L(".luka-thread-item.is-active").count(), msgs: await L(".la-msg").count(), focus: await p.evaluate(() => document.activeElement?.tagName) };
});
// Reduced motion
await step("reduced", async () => {
  const c2 = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await c2.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); });
  const q = await c2.newPage(); await q.goto(`${BASE}/dashboard`); await q.locator(".luka-pill").click({ timeout: 60000 });
  await q.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 });
  await q.locator('.luka-alive [aria-label="Keep sidebar open"]').first().click(); await q.waitForTimeout(400);
  const r = q.locator(".luka-alive .luka-thread-item").nth(3); await r.hover(); await r.locator('[aria-label="Delete"]').click(); await q.waitForTimeout(200);
  out.reducedAnim = await q.locator(".la-del-dlg").evaluate((el) => getComputedStyle(el).animationName);
  await c2.close();
});

// Contact sheet
const fig = (f, cap, z = 0.5) => `<figure style="margin:0"><figcaption style="margin:0 0 8px">${cap}</figcaption><img src="file://${resolve(`${OUT}/${f}`)}" style="zoom:${z};border:1px solid #eee;border-radius:6px"></figure>`;
writeFileSync("/tmp/luka-b17-sheet.html", `<html><body style="margin:0;padding:24px;background:#fff;font:600 14px system-ui;color:#181b1f;display:grid;gap:28px">
<div style="display:flex;gap:24px;align-items:flex-start">${fig("1a-row-hover-trash-rest.png", "Row hover: trash at rest")}${fig("1b-row-trash-hover.png", "Trash hover")}${fig("2b-delete-button-hover.png", "Delete button hover")}</div>
<div style="display:flex;gap:24px;align-items:flex-start">${fig("2a-delete-dialog.png", "Delete dialog over Luka at 50%", 0.3)}${fig("3-thread-deleted-toast.png", "“Thread deleted” toast", 0.3)}</div></body></html>`);
const sp = await (await b.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: 2 })).newPage();
await sp.goto("file:///tmp/luka-b17-sheet.html"); await sp.waitForTimeout(500);
await sp.screenshot({ path: `${OUT}/brief-17-sheet.png`, fullPage: true });
await b.close();
console.log(JSON.stringify(out, null, 2));
