// Luka brief 16: Show Read aloud setting, double-click rename + Delete on hover, no "Create engagement".
// Usage: node scripts/design-review/luka-brief-16.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-16";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {} };
const step = async (name, fn) => { try { await fn(); } catch (e) { out.fails[name] = String(e).split("\n")[0]; } };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => { if (!sessionStorage.getItem("__i")) { sessionStorage.setItem("__i", "1"); localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.removeItem("luka-prefs-v1"); } });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const shot = async (path, loc, pad = 12, extraH = 0) => { const r = await loc.boundingBox(); await p.screenshot({ path: `${OUT}/${path}`, clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2 + extraH } }); };
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-pill").click({ timeout: 60000 });
await L("textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(800);
await L('[aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(500);
await L(".luka-thread-item").first().click(); await p.waitForTimeout(1200);
const row = () => L(".la-msg-acts.is-luka").first();
const rowInfo = () => row().evaluate((el) => { const bs = [...el.querySelectorAll(".la-msg-act")].filter((x) => x.offsetParent); const rs = bs.map((x) => x.getBoundingClientRect()); return { order: bs.map((x) => x.getAttribute("aria-label")), gaps: rs.slice(1).map((r, i) => Math.round(r.left - rs[i].right)) }; });

// 1. Settings: Show Read aloud on / off, with a reply for each
const openSettings = async () => { await L(".la-foot-txt", { hasText: "Settings" }).first().click(); await p.getByRole("switch", { name: "Show Read aloud" }).waitFor(); await p.waitForTimeout(900); };
const msgBox = () => p.locator("[role=dialog] section, [role=dialog] div").filter({ hasText: "Message box" }).filter({ hasText: "Show Read aloud" }).last();
await step("readaloud", async () => {
  out.readOn = await rowInfo();
  await shot("1a-reply-read-aloud-on.png", row(), 12);
  await openSettings();
  const sw = p.getByRole("switch", { name: "Show Read aloud" });
  out.switchDefault = await sw.getAttribute("aria-checked");
  await sw.scrollIntoViewIfNeeded(); await msgBox().evaluate((el) => el.scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
  await shot("1b-settings-read-aloud-on.png", msgBox(), 8);
  await sw.click(); await p.waitForTimeout(300);
  out.switchAfter = await sw.getAttribute("aria-checked");
  await shot("1c-settings-read-aloud-off.png", msgBox(), 8);
  out.readOffLive = await rowInfo(); // applies immediately, settings still open
  await p.keyboard.press("Escape"); await p.waitForTimeout(500);
  out.readOff = await rowInfo();
  await shot("1d-reply-read-aloud-off.png", row(), 12);
  await openSettings(); await p.getByRole("switch", { name: "Show Read aloud" }).click(); await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  out.readBackOn = (await rowInfo()).order.includes("Read aloud");
});

// 2. Rename by double-click
await step("rename", async () => {
  const r = L(".luka-thread-item").nth(2);
  const name = await r.locator("span.truncate").textContent();
  await r.locator("span.truncate").dblclick(); await p.waitForTimeout(300);
  const inp = L(".la-rename");
  out.rename = { from: name, selected: await inp.evaluate((i) => i.selectionStart === 0 && i.selectionEnd === i.value.length) };
  await shot("2a-rename-mode.png", L(".luka-thread-item.is-editing"), 10);
  await inp.fill("Q3 variance review"); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
  out.rename.enter = await L(".luka-thread-item").nth(2).locator("span.truncate").textContent();
  await L(".luka-thread-item").nth(2).locator("span.truncate").dblclick(); await L(".la-rename").fill("Throwaway"); await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  out.rename.esc = await L(".luka-thread-item").nth(2).locator("span.truncate").textContent();
  await L(".luka-thread-item").nth(2).locator("span.truncate").dblclick(); await L(".la-rename").fill("   "); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
  out.rename.empty = await L(".luka-thread-item").nth(2).locator("span.truncate").textContent();
  await L(".luka-thread-item").nth(2).locator("span.truncate").dblclick(); await L(".la-rename").fill("Saved on blur"); await L(".la-search, .la-find-field").first().click().catch(() => p.mouse.click(1100, 500)); await p.waitForTimeout(200);
  out.rename.blur = await L(".luka-thread-item").nth(2).locator("span.truncate").textContent();
});

// 3. Hover actions + delete confirm
await step("delete", async () => {
  const r = L(".luka-thread-item").nth(3);
  await r.hover(); await p.waitForTimeout(200);
  out.hoverActs = await r.locator(".la-act").evaluateAll((bs) => bs.map((x) => `${x.getAttribute("aria-label")} (${x.getAttribute("title")})`));
  await shot("3a-hover-actions.png", r, 10);
  await r.locator('[aria-label="Delete"]').click(); await p.waitForTimeout(400);
  const pop = p.locator(".la-del-pop");
  out.confirm = await pop.evaluate((el) => { const d = el.querySelector(".is-danger"), c = getComputedStyle(d); return { text: el.innerText, focus: document.activeElement?.textContent, del: `${c.backgroundColor} ${c.color}`, box: getComputedStyle(el).borderRadius }; });
  const pr = await pop.boundingBox(), rr = await r.boundingBox();
  await p.screenshot({ path: `${OUT}/3b-delete-confirm.png`, clip: { x: rr.x - 10, y: rr.y - 10, width: Math.max(rr.width, pr.x + pr.width - rr.x) + 20, height: pr.y + pr.height - rr.y + 20 } });
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  out.cancelKeeps = await L(".luka-thread-item").count();
  // Delete a closed thread
  const n0 = await L(".luka-thread-item").count(); const nm = await r.locator("span.truncate").textContent();
  await r.hover(); await r.locator('[aria-label="Delete"]').click(); await p.locator(".la-del-pop .is-danger").click(); await p.waitForTimeout(400);
  out.deleteClosed = { before: n0, after: await L(".luka-thread-item").count(), gone: !(await L(".luka-thread-item span.truncate").allTextContents()).includes(nm) };
  // Delete the open thread → new empty thread
  const act = L(".luka-thread-item.is-active"); const an = await act.locator("span.truncate").textContent();
  await act.hover(); await act.locator('[aria-label="Delete"]').click(); await p.locator(".la-del-pop .is-danger").click(); await p.waitForTimeout(600);
  out.deleteOpen = { name: an, activeLeft: await L(".luka-thread-item.is-active").count(), msgs: await L(".la-msg").count(), gone: !(await L(".luka-thread-item span.truncate").allTextContents()).includes(an) };
});

// 4. Engagement dropdown for a client with no engagements
await step("eng", async () => {
  // The engagement half of the breadcrumb hides when the bar is narrow; give Luka room (sidebar unpinned)
  await L('[aria-label="Keep sidebar open"], [aria-label="Unpin sidebar"], .la-panel-btn.is-on').first().click().catch(() => {}); await p.waitForTimeout(600);
  await L(".la-crumb-seg:not(.is-eng)").first().click(); await p.waitForTimeout(400);
  const opt = p.locator(".la-eng-list [role=option]", { hasText: "No engagements" }).first();
  out.noEngClient = (await opt.innerText()).replace(/\s+/g, " ");
  await opt.click(); await p.waitForTimeout(500);
  const crumb = L(".la-crumb-seg.is-eng");
  out.crumb = await crumb.evaluate((el) => ({ text: el.innerText.trim(), none: el.classList.contains("is-none"), color: getComputedStyle(el.querySelector(".la-eng-pick-ye")).color }));
  await p.waitForTimeout(600);
  if (!(await p.locator(".la-eng-list").count())) {
    await crumb.click({ timeout: 5000 }); await p.waitForTimeout(400); }
  const menu = p.locator(".la-eng-menu").last();
  out.engMenu = (await menu.innerText()).replace(/\s+/g, " ");
  const cr = await L(".la-bar-ctx").first().boundingBox(), mr = await menu.boundingBox();
  await p.screenshot({ path: `${OUT}/4-engagement-no-engagements.png`, clip: { x: Math.min(cr.x, mr.x) - 12, y: cr.y - 8, width: Math.max(mr.x + mr.width, cr.x + cr.width) - Math.min(cr.x, mr.x) + 24, height: mr.y + mr.height - cr.y + 20 } });
  await p.keyboard.press("Escape");
});

// Contact sheet
const fig = (f, cap) => `<figure style="margin:0"><figcaption style="margin:0 0 8px">${cap}</figcaption><img src="file://${resolve(`${OUT}/${f}`)}" style="zoom:0.5;border:1px solid #eee;border-radius:6px"></figure>`;
writeFileSync("/tmp/luka-b16-sheet.html", `<html><body style="margin:0;padding:24px;background:#fff;font:600 14px system-ui;color:#181b1f;display:grid;gap:28px">
<div style="display:flex;gap:24px;align-items:flex-start">${fig("1b-settings-read-aloud-on.png", "Show Read aloud: on")}${fig("1a-reply-read-aloud-on.png", "Reply (on)")}</div>
<div style="display:flex;gap:24px;align-items:flex-start">${fig("1c-settings-read-aloud-off.png", "Show Read aloud: off")}${fig("1d-reply-read-aloud-off.png", "Reply (off)")}</div>
<div style="display:flex;gap:24px;align-items:flex-start">${fig("2a-rename-mode.png", "Double-click: rename")}${fig("3a-hover-actions.png", "Hover: Pin · Delete")}${fig("3b-delete-confirm.png", "Delete confirm")}</div>
<div>${fig("4-engagement-no-engagements.png", "Client with no engagements")}</div></body></html>`);
const sp = await (await b.newContext({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 2 })).newPage();
await sp.goto("file:///tmp/luka-b16-sheet.html"); await sp.waitForTimeout(500);
await sp.screenshot({ path: `${OUT}/brief-16-sheet.png`, fullPage: true });
await b.close();
console.log(JSON.stringify(out, null, 2));
