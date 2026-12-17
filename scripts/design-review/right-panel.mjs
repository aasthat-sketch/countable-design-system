// Document panel (right panel) capture on the live page. System Chrome; dev server on :5174.
//   node scripts/design-review/right-panel.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const TARGET = "http://localhost:5174/engagements/AUD-NPM-Dec312025/checklist/aud-form-410";
const OUT = path.resolve("design-review/right-panel");
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const checks = {};
const files = [];
const shot = async (file, clip) => { await page.screenshot({ path: path.join(OUT, file), ...(clip ? { clip } : {}) }); files.push(file); };
const rest = async (ms = 450) => { await page.mouse.move(700, 880); await page.waitForTimeout(ms); };
const pane = () => page.evaluate(() => document.querySelector(".la-file-pane")?.className.replace("la-file-pane ", "") ?? "none");
const box = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; }, sel);
const visible = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; }, sel);
const card = (name) => page.locator(".la-file-card", { hasText: name }).first();

await page.goto(TARGET, { waitUntil: "networkidle" });
await page.locator(".luka-hdr-btn").click();
await page.waitForSelector(".luka-alive .lc");
await page.waitForTimeout(900);
await page.getByText("Bank Reconciliation: October 2026").first().click();
await rest(600);

// 01 Luka default, no document open
checks.defaultWidth = (await box(".luka-alive")).w;
await shot("01-luka-default-no-document.png");

// 02 Document open, split 45/55
await card("Bank statement").scrollIntoViewIfNeeded();
await card("Bank statement").focus();
await page.keyboard.press("Enter");
await rest(500);
const body = await box(".la-body"), chat = await box(".la-chat-col"), doc = await box(".la-file-pane");
checks.split = `${Math.round((chat.w / body.w) * 100)}/${Math.round((doc.w / body.w) * 100)}`;
checks.focusMovesIntoPanel = await page.evaluate(() => !!document.activeElement?.closest(".la-file-pane"));
checks.cardSelected = await card("Bank statement").evaluate((e) => e.classList.contains("is-open"));
checks.lukaSizeUnchangedOnOpen = (await box(".luka-alive")).w === checks.defaultWidth;
await shot("02-document-open-split.png");

// 03 Document expanded inside Luka: top bar, rail and window controls still visible
await page.locator('[aria-label="Expand document"]').click();
await rest();
checks.expandedKeepsTopBar = await visible(".la-bar") && await visible(".la-winctl");
checks.expandedKeepsRail = await visible(".la-rail");
checks.expandedKeepsModeSwitch = (await page.locator(".la-rail").getByRole("button", { name: /Threads|Workspace/ }).count()) > 0 || (await page.locator(".la-rail [aria-label*='Thread'], .la-rail [aria-label*='Workspace']").count()) > 0;
const bar = await box(".la-bar"), docX = await box(".la-file-pane");
checks.expandedBelowTopBar = docX.y >= bar.y + bar.h - 1;
await shot("03-document-expanded.png");

// Esc: expanded → split → collapsed tab; never minimizes or closes Luka
await page.keyboard.press("Escape"); await page.waitForTimeout(300);
const esc1 = await pane();
await page.keyboard.press("Escape"); await page.waitForTimeout(300);
const esc2 = await pane();
await page.keyboard.press("Escape"); await page.waitForTimeout(300);
checks.escOrder = `${esc1} → ${esc2} → ${await pane()}`;
checks.escKeepsLuka = await visible(".luka-alive .la-bar");

// 04 Collapsed to the slim tab (chat gets the space back)
await rest();
checks.tabWidth = (await box(".la-file-pane")).w;
await shot("04-document-collapsed-tab.png");
await page.locator(".la-doc-tab").click();
await page.waitForTimeout(400);
checks.tabReopensSplit = await pane();

// Close document: Luka stays open, focus back on the card
await page.locator('[aria-label="Close document"]').click();
await page.waitForTimeout(400);
checks.closeDocumentKeepsLuka = (await visible(".luka-alive .la-bar")) && (await pane()) === "none";
checks.focusBackToCard = await page.evaluate(() => !!document.activeElement?.closest(".la-file-card"));

// 05 Luka maximized + document open (Excel: read-only table)
await page.locator('[aria-label="Expand Luka"]').click();
await page.waitForTimeout(400);
await card("workpaper").scrollIntoViewIfNeeded();
await card("workpaper").click();
await rest(500);
checks.maximizedWidth = (await box(".luka-alive")).w;
await shot("05-luka-maximized-document-open.png");

// 06 Luka maximized + document expanded
await page.locator('[aria-label="Expand document"]').click();
await rest();
await shot("06-luka-maximized-document-expanded.png");

// Collapse Luka keeps the panel state
await page.locator('[aria-label="Collapse Luka"]').click();
await page.waitForTimeout(400);
checks.restoreLukaKeepsPanel = await pane();

// 07 Minimize, then restore from the top-bar Luka button: panel state remembered
await page.locator('[aria-label="Expand document"], [aria-label="Restore document"]').first().click(); // back to split
await page.waitForTimeout(300);
await page.locator('[aria-label="Collapse document"]').click();
await page.waitForTimeout(300);
await page.locator(".la-doc-tab").click(); // split again
await page.waitForTimeout(300);
await page.locator('[aria-label="Expand document"]').click(); // expanded before minimizing
await page.waitForTimeout(300);
const before = await pane();
await page.locator('[aria-label="Minimize Luka"]').click();
await page.waitForTimeout(500);
checks.minimizedBadge = await page.locator(".luka-hdr-count").count();
await page.locator(".luka-hdr-btn").click();
await rest(600);
checks.restoredAfterMinimize = `${before} → ${await pane()}`;
await shot("07-luka-restored-after-minimize.png");

// 08 Both control groups with their tooltips. One tooltip shows at a time, so two captures are stacked:
// Luka's window controls (hover "Close Luka") and the document panel's controls (keyboard focus on "Close document")
await page.locator('[aria-label="Restore document"]').click();
await rest();
const L = await box(".luka-alive"), H = await box(".la-file-head");
const x0 = H.x - 8, w0 = Math.min(1440 - x0, L.x + L.w - x0 + 48);
await page.locator('[aria-label="Close Luka"]').hover();
await page.waitForTimeout(800);
const tipA = await page.evaluate(() => document.querySelector("[data-radix-popper-content-wrapper]")?.textContent?.trim());
const topBuf = await page.screenshot({ clip: { x: x0, y: L.y - 8, width: w0, height: 112 } });
await rest(300);
await page.locator('[aria-label="Collapse document"]').focus();
await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); // keyboard focus → Close document
await page.waitForTimeout(800);
const tipB = await page.evaluate(() => document.querySelector("[data-radix-popper-content-wrapper]")?.textContent?.trim());
const panelBuf = await page.screenshot({ clip: { x: x0, y: H.y - 8, width: w0, height: H.h + 56 } });
checks.tooltips = [tipA, tipB];
{
  const s = await ctx.newPage();
  const img = (b) => "data:image/png;base64," + b.toString("base64");
  await s.setContent(`<html><body style="margin:0;background:#eef0f3;font:500 13px Inter,system-ui,sans-serif;color:#4f545a">
  <div id="w" style="display:inline-flex;flex-direction:column;gap:12px;padding:20px">
    <figure style="margin:0"><figcaption style="margin:0 0 6px">A · Luka window controls (top bar)</figcaption><img src="${img(topBuf)}" style="width:${w0}px;display:block;border-radius:10px"></figure>
    <figure style="margin:0"><figcaption style="margin:0 0 6px">B · Document panel controls (panel header)</figcaption><img src="${img(panelBuf)}" style="width:${w0}px;display:block;border-radius:10px"></figure>
  </div></body></html>`);
  await s.waitForTimeout(200);
  await s.locator("#w").screenshot({ path: path.join(OUT, "08-control-groups-close-up.png") });
  files.push("08-control-groups-close-up.png");
  await s.close();
}

// Pop out carries the panel state into the new window
const [popup] = await Promise.all([ctx.waitForEvent("page"), page.locator('[aria-label="Pop out"]').click()]);
await popup.waitForLoadState("networkidle");
await popup.waitForTimeout(800);
checks.popOutKeepsPanel = await popup.evaluate(() => document.querySelector(".la-file-pane")?.className.replace("la-file-pane ", "") ?? "none");
await popup.close();

checks.errors = errors;
await browser.close();
console.log(JSON.stringify({ files, checks }, null, 1));
