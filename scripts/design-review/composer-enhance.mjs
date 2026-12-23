// TEMPORARY design-review capture for the Enhance prompt composer (Phase 1).
// Uses the system Chrome (no Playwright browser download). Run with the dev server on :5174:
//   node scripts/design-review/composer-enhance.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:5174";
const TARGET = `${BASE}/engagements/AUD-NPM-Dec312025/checklist/aud-form-410`;
const OUT = path.resolve("design-review/composer-enhance");
fs.mkdirSync(OUT, { recursive: true });

const SHORT = "reconcile october bank";
const LONG = "Can you look at the aged receivables and work out which customers are a problem. I think some of the over 90 day balances are disputes and some are just slow payers. Also compare to last year if you can and tell me if the allowance looks too low.";

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const log = [];

async function clipShot(page, sel, file, pad = { t: 16, r: 16, b: 16, l: 16 }) {
  const box = await page.locator(sel).first().boundingBox();
  await page.screenshot({ path: path.join(OUT, file), clip: { x: box.x - pad.l, y: box.y - pad.t, width: box.width + pad.l + pad.r, height: box.height + pad.t + pad.b } });
  log.push(file);
}

// ── Current composer on the target page ──
const page = await ctx.newPage();
await page.goto(TARGET, { waitUntil: "networkidle" });
await page.locator(".luka-hdr-btn").click();
await page.waitForSelector(".luka-alive .la-composer-wrap");
await page.waitForTimeout(1200);
await page.mouse.move(5, 895);
const colW = await page.evaluate(() => Math.round(document.querySelector(".luka-alive .la-composer-wrap").parentElement.getBoundingClientRect().width));
const panel = await page.evaluate(() => { const r = document.querySelector(".luka-alive").getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth }; });
await clipShot(page, ".luka-alive .la-composer-wrap", "00-current-composer.png", { t: 8, r: 0, b: 0, l: 0 });
await page.screenshot({ path: path.join(OUT, "00-current-window.png") });
log.push("00-current-window.png");
await page.close();

// ── Proposal states (isolated preview page, same chat-column width) ──
const P = (params) => `${BASE}/preview/composer-enhance.html?w=${colW}&${params}`;
async function open(params) {
  const p = await ctx.newPage();
  await p.goto(P(params), { waitUntil: "networkidle" });
  await p.waitForSelector(".lc");
  await p.mouse.move(5, 5);
  return p;
}
const TIP = { t: 52, r: 16, b: 16, l: 16 }; // room for a tooltip above the row
const wand = (p) => p.locator('.lc [aria-label="Enhance prompt"]');

let p = await open("files=0");
await clipShot(p, ".lc", "01-idle-empty.png"); await p.close();

p = await open(`draft=${encodeURIComponent(SHORT)}`);
await clipShot(p, ".lc", "02-idle-draft.png"); await p.close();

p = await open(`draft=${encodeURIComponent(SHORT)}`);
await wand(p).click();
await p.locator('.lc [aria-label="Cancel enhance"]').hover();
await p.waitForTimeout(450);
await clipShot(p, ".lc", "03-enhancing.png", TIP); await p.close();

p = await open(`draft=${encodeURIComponent(SHORT)}`);
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Undo enhance"]');
await p.mouse.move(5, 5);
await p.waitForTimeout(250);
await clipShot(p, ".lc", "04-rewritten-short.png"); await p.close();

p = await open(`draft=${encodeURIComponent(LONG)}`);
await wand(p).click();
await p.waitForSelector(".lc-preview");
await p.mouse.move(5, 5);
await p.waitForTimeout(300);
await clipShot(p, ".lc", "05-long-preview.png"); await p.close();

p = await open(`fail=1&draft=${encodeURIComponent(SHORT)}`);
await wand(p).click();
await p.waitForSelector(".lc-fail");
await p.mouse.move(5, 5);
await p.waitForTimeout(250);
await clipShot(p, ".lc", "06-enhance-failed.png"); await p.close();

p = await open(`draft=${encodeURIComponent("check this")}`);
await wand(p).click();
await p.waitForSelector(".lc-question");
await p.mouse.move(5, 5);
await p.waitForTimeout(250);
await clipShot(p, ".lc", "07-too-vague.png"); await p.close();

p = await open(`draft=${encodeURIComponent(SHORT)}`);
await p.locator(".lc-input").focus();
await p.keyboard.press("Tab"); // Attach
await p.keyboard.press("Tab"); // Enhance
await p.waitForTimeout(450);
await clipShot(p, ".lc", "08-focus-enhance.png", TIP); await p.close();

p = await open(`draft=${encodeURIComponent(SHORT)}`);
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Undo enhance"]');
await p.mouse.move(5, 5);
await p.locator(".lc-input").focus();
await p.keyboard.press("Tab");
await p.keyboard.press("Tab"); // Undo
await p.waitForTimeout(450);
await clipShot(p, ".lc", "09-focus-undo.png", TIP);

// Behaviour checks on the same page: Cmd/Ctrl+Z after a rewrite restores the exact draft; typing turns Undo back into the wand
const checks = {};
await p.locator(".lc-input").focus();
await p.keyboard.press(process.platform === "darwin" ? "Meta+z" : "Control+z");
checks.undoRestoresDraft = (await p.locator(".lc-input").inputValue()) === SHORT;
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Undo enhance"]');
await p.locator(".lc-input").press("End");
await p.keyboard.type(" ");
checks.typingRestoresWand = (await p.locator('.lc [aria-label="Enhance prompt"]').count()) === 1;
await p.close();

p = await open(`fail=1&draft=${encodeURIComponent(SHORT)}`);
await wand(p).click();
await p.waitForSelector(".lc-fail");
checks.failKeepsDraft = (await p.locator(".lc-input").inputValue()) === SHORT;
checks.failAnnounced = await p.locator('.lc [role="status"]').innerText();
await p.close();

p = await open(`draft=${encodeURIComponent(LONG)}`);
await wand(p).click();
await p.waitForSelector(".lc-preview");
checks.previewKeepsOriginal = (await p.locator(".lc-input").inputValue()) === LONG;
await p.close();

// ── Save prompt (after a rewrite, and from the long preview) ──
p = await open(`files=0&draft=${encodeURIComponent(SHORT)}`);
await p.evaluate(() => localStorage.removeItem("luka-saved-prompts-v1"));
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Save prompt"]');
await p.locator('.lc [aria-label="Save prompt"]').click();
await p.waitForSelector(".lc-save");
await p.mouse.move(5, 5);
await p.waitForTimeout(300);
await clipShot(p, ".lc", "11-save-prompt.png");
await p.locator(".lc-save .lc-text-btn").click(); // Cancel
checks.saveCancelLeavesNothing = (await p.locator(".lc-save").count()) === 0 && (await p.evaluate(() => localStorage.getItem("luka-saved-prompts-v1"))) === null;
await p.locator('.lc [aria-label="Save prompt"]').click();
await p.locator(".lc-save input").fill("October bank rec");
await p.keyboard.press("Enter");
await p.waitForSelector('.lc [aria-label="Saved"]');
await p.locator('.lc [aria-label="Saved"]').hover();
await p.waitForTimeout(450);
await clipShot(p, ".lc", "12-saved.png", TIP);
checks.saved = await p.evaluate(() => JSON.parse(localStorage.getItem("luka-saved-prompts-v1"))[0].name);
await p.close();

p = await open(`files=0&draft=${encodeURIComponent(LONG)}`);
await wand(p).click();
await p.waitForSelector(".lc-preview");
await p.locator('.lc-preview [aria-label="Save prompt"]').click();
await p.waitForSelector(".lc-preview .lc-save");
await p.mouse.move(5, 5);
await p.waitForTimeout(300);
await clipShot(p, ".lc", "13-save-from-preview.png");
await p.keyboard.press("Escape");
checks.escCancelsSave = (await p.locator(".lc-save").count()) === 0 && (await p.locator(".lc-preview").count()) === 1;
await p.close();

// ── Side by side: current vs proposed idle ──
const b64 = (f) => "data:image/png;base64," + fs.readFileSync(path.join(OUT, f)).toString("base64");
const s = await ctx.newPage();
await s.setContent(`<html><body style="margin:0;background:#eef0f3;font:500 13px Inter,system-ui,sans-serif;color:#4f545a">
<div id="w" style="display:inline-flex;gap:32px;padding:24px;align-items:flex-start">
  <figure style="margin:0"><figcaption style="margin:0 0 8px">Current</figcaption><img src="${b64("00-current-composer.png")}" style="width:${colW}px;display:block;background:#fcfcfd;border-radius:12px"></figure>
  <figure style="margin:0"><figcaption style="margin:0 0 8px">Proposed</figcaption><img src="${b64("02-idle-draft.png")}" style="width:${colW + 32}px;display:block;border-radius:12px"></figure>
</div></body></html>`);
await s.waitForTimeout(300);
await s.locator("#w").screenshot({ path: path.join(OUT, "10-side-by-side.png") });
log.push("10-side-by-side.png");

await browser.close();
console.log(JSON.stringify({ colW, panel, files: log, checks }, null, 1));
