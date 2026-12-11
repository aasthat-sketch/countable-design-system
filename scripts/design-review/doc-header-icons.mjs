// Document panel header: Download and Save to engagement icon-only, on the live page.
//   node scripts/design-review/doc-header-icons.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const OUT = path.resolve("design-review/doc-header-icons");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errors = [], c = {};
p.on("pageerror", (e) => errors.push(e.message));
await p.addInitScript(() => { try { const k = "luka-last-v1"; const v = JSON.parse(localStorage.getItem(k) || "{}"); localStorage.setItem(k, JSON.stringify({ ...v, expanded: false })); } catch {} });
await p.goto("http://localhost:5174/engagements/AUD-NPM-Dec312025/checklist/aud-form-410", { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForSelector(".luka-alive .lc"); await p.waitForTimeout(900);
await p.getByText("Bank Reconciliation: October 2026").first().click(); await p.waitForTimeout(600);
const card = p.locator(".la-file-card", { hasText: "Bank statement" }).first();
await card.scrollIntoViewIfNeeded(); await card.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(600);
await p.mouse.move(300, 880);
const head = async () => p.evaluate(() => {
  const h = document.querySelector(".la-file-head");
  const btn = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { label: e.getAttribute("aria-label"), w: Math.round(r.width), h: Math.round(r.height), text: [...e.querySelectorAll(".la-btn-txt, .la-btn-caret")].filter((t) => getComputedStyle(t).display !== "none").length, bg: s.backgroundColor, icon: e.querySelector("svg")?.getAttribute("class")?.match(/lucide-[a-z-]+/g)?.filter((x) => x !== "lucide-icon")[0] }; };
  return {
    title: h.querySelector(".la-file-title")?.textContent, version: h.querySelector(".la-file-sub")?.textContent.trim(),
    actions: [...h.querySelectorAll(".la-file-actions > button, .la-file-actions > * > button")].filter((e) => !e.closest(".la-doc-ctl")).map(btn),
    panel: [...h.querySelectorAll(".la-doc-ctl button")].map((e) => e.getAttribute("aria-label")),
  };
});
c.head = await head();
const H = async (file, extra = 0) => { const r = await p.locator(".la-file-head").boundingBox(); await p.screenshot({ path: path.join(OUT, file), clip: { x: r.x - 4, y: r.y - 4, width: r.width + 8, height: r.height + 8 + extra } }); };
await H("01-header-icon-only.png");
const tip = async (sel) => {
  const bb = await p.locator(sel).first().boundingBox();
  await p.mouse.move(bb.x - 30, bb.y + 60, { steps: 4 }); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 6 }); await p.waitForTimeout(1100);
  return p.evaluate(() => [...document.querySelectorAll("[data-radix-popper-content-wrapper] .la-tooltip")].filter((t) => /open/.test(t.getAttribute("data-state") || "")).map((t) => t.querySelector("p")?.textContent).join(" | "));
};
c.tipDownload = await tip('.la-file-actions .la-btn-sec');
await H("02-tooltip-download.png", 44);
await p.mouse.move(300, 880); await p.waitForTimeout(400);
c.tipSave = await tip('.la-file-actions .la-btn-pri');
await H("03-tooltip-save.png", 44);
await p.mouse.move(300, 880); await p.waitForTimeout(400);
// Download menu still opens (PDF / Excel)
await p.locator('.la-file-actions .la-btn-sec').click(); await p.waitForTimeout(300);
c.downloadMenu = await p.evaluate(() => [...document.querySelectorAll(".la-file-ver-menu [role=menuitem]")].map((e) => e.textContent.trim()));
await H("04-download-menu.png", 100);
await p.keyboard.press("Escape"); await p.waitForTimeout(250);
// Save → saved state (check icon, tinted), tooltip names the engagement
await p.locator('.la-file-actions .la-btn-pri').click(); await p.waitForTimeout(400);
c.toast = await p.evaluate(() => document.querySelector("[data-sonner-toast]")?.textContent.trim());
// the platform's success toast sits over the header for a few seconds; capture once it has gone
await p.mouse.move(300, 880); await p.waitForSelector("[data-sonner-toast]", { state: "detached", timeout: 15000 }).catch(() => {}); await p.waitForTimeout(300);
c.afterSave = (await head()).actions;
c.tipSaved = await tip('.la-file-actions .la-btn-pri');
await H("05-saved-state.png", 44);
// Keyboard reachability: Tab order across the header
await p.mouse.move(300, 880); await p.waitForTimeout(300);
await p.locator(".la-file-pane").focus();
const order = [];
for (let i = 0; i < 9; i++) { await p.keyboard.press("Tab"); const l = await p.evaluate(() => document.activeElement?.closest(".la-file-head") ? (document.activeElement.getAttribute("aria-label") || document.activeElement.textContent.trim().slice(0, 30)) : null); if (l) order.push(l); }
c.tabOrder = order;
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
