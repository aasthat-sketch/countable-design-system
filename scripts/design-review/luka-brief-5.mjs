// Luka brief 5 (top bar right side, right panel header and version menu).
// Usage: node scripts/design-review/luka-brief-5.mjs <section> [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = "design-review/luka-brief-5";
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
const openBankThread = async () => {
  await open("/dashboard"); await pinRail();
  await L(".la-rail").getByText("Bank Reconciliation: October 2026").first().click(); await p.waitForTimeout(1500); await away();
};
const hoverTip = async (sel, text) => { const bb = await L(sel).boundingBox(); await p.mouse.move(900, 600); await p.waitForTimeout(500); await p.mouse.move(bb.x + 16, bb.y + 16, { steps: 5 }); await p.waitForTimeout(1100); return p.locator("[role=tooltip]", { hasText: text }).count(); };

await openBankThread();
const bar = await L(".la-bar").boundingBox();
const barClip = { x: bar.x + bar.width - 360, y: bar.y, width: 360, height: bar.height };
// Top bar at rest
const all = await p.evaluate(() => [...document.querySelectorAll(".luka-alive .la-bar-acts > *, .luka-alive .la-winctl button")].map((e) => { const r = e.getBoundingClientRect(); const svg = e.querySelector("svg"); const s = svg && getComputedStyle(svg); const cs = getComputedStyle(e); return { el: e.getAttribute("aria-label") || e.className, x: r.x, w: r.width, h: r.height, cy: r.y + r.height / 2, radius: cs.borderRadius, icon: s && [s.width, s.strokeWidth, svg.getAttribute("class")], bg: e.classList.contains("la-bar-div") ? cs.backgroundColor : undefined }; }));
const gaps = all.slice(1).map((b2, i) => Math.round((b2.x - (all[i].x + all[i].w)) * 10) / 10);
out.bar = { items: all.map((i) => `${i.el} ${i.w}x${i.h} cy${i.cy} r${i.radius} ${i.icon ? i.icon.join(" ") : i.bg}`), gaps, details: await L('.la-bar [aria-label="Details"]').count(), popOutInWinctl: await L('.la-winctl [aria-label="Pop out"]').count() };
await shot("1-top-bar-rest", barClip);
out.tips = { share: await hoverTip('.la-bar-acts [aria-label="Share thread"]', "Share thread"), more: await hoverTip('.la-bar-acts [aria-label="More"]', "More") };
await away(); await p.waitForTimeout(400);
// ⋯ menu
await L('.la-bar-acts [aria-label="More"]').click(); await p.waitForTimeout(400);
out.menu = await p.locator(".la-more-menu [role=menuitem]").evaluateAll((els) => els.map((e) => `${e.textContent.trim()} ${getComputedStyle(e).color}`));
await p.screenshot({ path: `${OUT}/2-more-menu.png`, clip: { x: bar.x + bar.width - 360, y: bar.y, width: 360, height: 280 } });
// Pin from the menu
await p.locator(".la-more-menu [role=menuitem]", { hasText: "Pin" }).click(); await p.waitForTimeout(400);
out.pinnedAfter = await L(".la-rail").getByText("Bank Reconciliation: October 2026").count();
await L('.la-bar-acts [aria-label="More"]').click(); await p.waitForTimeout(300);
out.menuAfterPin = await p.locator(".la-more-menu [role=menuitem]").allInnerTexts();
await p.keyboard.press("Escape"); await p.waitForTimeout(400);
// Rename
await L('.la-bar-acts [aria-label="More"]').click(); await p.waitForTimeout(300);
await p.locator(".la-more-menu [role=menuitem]", { hasText: "Rename" }).click(); await p.waitForTimeout(500);
await p.locator('[role=dialog] input').fill("Bank Reconciliation: Oct 2026 (final)"); await p.screenshot({ path: `${OUT}/3-rename.png` });
await p.locator('[role=dialog] button[type=submit]').click(); await p.waitForTimeout(400);
out.renamed = await L(".la-rail").getByText("Bank Reconciliation: Oct 2026 (final)").count();
// Share popover
await L('.la-bar-acts [aria-label="Share thread"]').click(); await p.waitForTimeout(500);
await p.screenshot({ path: `${OUT}/4-share-popover.png`, clip: { x: bar.x + bar.width - 460, y: bar.y, width: 460, height: 440 } });
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// Right panel header
await L('[aria-label="Expand Luka"]').click(); await p.waitForTimeout(600);
const card = L(".la-file-card").filter({ hasText: "Bank statement" }).first(); await card.scrollIntoViewIfNeeded(); await card.click(); await p.waitForTimeout(900); await away();
const head = await L(".la-file-head").boundingBox();
out.header = await L(".la-file-actions button[aria-label]").evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => `${e.getAttribute("aria-label")} bg=${getComputedStyle(e).backgroundColor}`));
await shot("5-right-panel-header", { x: head.x, y: head.y, width: head.width, height: head.height + 10 });
out.saveTip = await hoverTip('.la-file-actions .la-btn-pri', "Save to engagement");
await away(); await p.waitForTimeout(300);
// Version menu with other files
await L(".la-file-ver").click(); await p.waitForTimeout(400);
out.verMenu = await p.locator(".la-file-ver-menu [role=menuitem], .la-file-ver-menu .la-menu-label").allInnerTexts();
const vm = await p.locator(".la-file-ver-menu").last().boundingBox();
await p.screenshot({ path: `${OUT}/6-version-menu-other-files.png`, clip: { x: vm.x - 20, y: head.y, width: vm.width + 40, height: vm.y + vm.height - head.y + 20 } });
await p.locator(".la-menu-file").first().click(); await p.waitForTimeout(800);
out.openedFromMenu = await L(".la-file-title").innerText();
// Delete with confirm
await L('.la-bar-acts [aria-label="More"]').click(); await p.waitForTimeout(300);
await p.locator(".la-more-menu [role=menuitem]", { hasText: "Delete" }).click(); await p.waitForTimeout(500);
out.confirm = await p.locator("[role=alertdialog]").innerText();
await p.screenshot({ path: `${OUT}/7-delete-confirm.png` });
await p.locator("[role=alertdialog] button", { hasText: "Delete" }).click(); await p.waitForTimeout(700);
out.deleted = { inRail: await L(".la-rail").getByText("Bank Reconciliation: Oct 2026 (final)").count(), home: await L(".la-welcome, .la-home").count() };
console.log(JSON.stringify(out, null, 1));
await b.close();
