// Phase 2 capture: the same states on the live target page, plus before/after pairs
// (before = the approved Phase 1 proposal, after = live). System Chrome; dev server on :5174.
//   node scripts/design-review/composer-enhance-live.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const TARGET = "http://localhost:5174/engagements/AUD-NPM-Dec312025/checklist/aud-form-410";
const ROOT = path.resolve("design-review/composer-enhance");
const LIVE = path.join(ROOT, "live");
const BA = path.join(ROOT, "before-after");
fs.mkdirSync(LIVE, { recursive: true });
fs.mkdirSync(BA, { recursive: true });

const SHORT = "reconcile october bank";
const LONG = "Can you look at the aged receivables and work out which customers are a problem. I think some of the over 90 day balances are disputes and some are just slow payers. Also compare to last year if you can and tell me if the allowance looks too low.";
const MOD = process.platform === "darwin" ? "Meta" : "Control";

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const files = [];
const checks = {};
const PAD = { t: 16, r: 16, b: 16, l: 16 };
const TIP = { t: 52, r: 16, b: 16, l: 16 };

async function shot(p, file, pad = PAD) {
  const box = await p.locator(".luka-alive .lc").boundingBox();
  await p.screenshot({ path: path.join(LIVE, file), clip: { x: box.x - pad.l, y: box.y - pad.t, width: box.width + pad.l + pad.r, height: box.height + pad.t + pad.b } });
  files.push(`live/${file}`);
}
async function open({ fail = false, attach = true, draft = "" } = {}) {
  const p = await ctx.newPage();
  if (fail) await p.addInitScript(() => { window.__lukaEnhanceFail = true; });
  await p.goto(TARGET, { waitUntil: "networkidle" });
  await p.locator(".luka-hdr-btn").click();
  await p.waitForSelector(".luka-alive .lc .lc-input");
  await p.waitForTimeout(900);
  if (attach) {
    await p.locator('.lc [aria-label="Attach files"]').click();
    await p.getByText("Upload from Computer").click();
    await p.waitForSelector(".lc-file");
    await p.getByText("Upload from Computer").waitFor({ state: "detached" }); // tray exit animation
  }
  if (draft) await p.locator(".lc-input").fill(draft);
  await p.mouse.move(5, 895);
  await p.waitForTimeout(250);
  return p;
}
const wand = (p) => p.locator('.lc [aria-label="Enhance prompt"]');
const settle = async (p) => { await p.mouse.move(5, 895); await p.waitForTimeout(300); };

let p = await open({ attach: false });
checks.context = await p.locator(".lc-context").innerText();
checks.disclaimer = await p.locator(".luka-alive .lc .la-hint").innerText();
await shot(p, "01-idle-empty.png"); await p.close();

p = await open({ draft: SHORT });
await shot(p, "02-idle-draft.png"); await p.close();

p = await open({ draft: SHORT });
await wand(p).click();
await p.locator('.lc [aria-label="Cancel enhance"]').hover();
await p.waitForTimeout(450);
await shot(p, "03-enhancing.png", TIP);
await p.keyboard.press("Escape");
checks.escCancelKeepsDraft = (await p.locator(".lc-input").inputValue()) === SHORT && (await wand(p).count()) === 1;
await p.close();

p = await open({ draft: SHORT });
await p.locator(".lc-input").focus();
await p.locator(".lc-input").evaluate((el) => el.setSelectionRange(10, 10));
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Undo enhance"]');
await settle(p);
await shot(p, "04-rewritten-short.png");
await p.locator(".lc-input").focus();
await p.keyboard.press(`${MOD}+z`);
await p.waitForTimeout(150);
checks.undoRestoresDraft = (await p.locator(".lc-input").inputValue()) === SHORT;
checks.undoRestoresCursor = await p.locator(".lc-input").evaluate((el) => el.selectionStart === 10 && document.activeElement === el);
checks.attachmentKept = (await p.locator(".lc-file").count()) === 1;
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Undo enhance"]');
await p.locator(".lc-input").press("End");
await p.keyboard.type(" ");
checks.typingRestoresWand = (await wand(p).count()) === 1;
await p.close();

p = await open({ draft: LONG });
await wand(p).click();
await p.waitForSelector(".lc-preview");
await settle(p);
await shot(p, "05-long-preview.png");
checks.previewKeepsOriginal = (await p.locator(".lc-input").inputValue()) === LONG;
await p.locator(".lc-primary", { hasText: "Replace" }).click();
checks.replaceFills = (await p.locator(".lc-input").inputValue()).startsWith("Review aged receivables");
await p.close();

p = await open({ fail: true, draft: SHORT });
await wand(p).click();
await p.waitForSelector(".lc-fail");
await settle(p);
await shot(p, "06-enhance-failed.png");
checks.failKeepsDraft = (await p.locator(".lc-input").inputValue()) === SHORT;
checks.failAnnounced = await p.locator('.lc [role="status"]').innerText();
await p.close();

p = await open({ draft: "check this" });
await wand(p).click();
await p.waitForSelector(".lc-question");
await settle(p);
await shot(p, "07-too-vague.png"); await p.close();

p = await open({ draft: SHORT });
await p.locator(".lc-input").focus();
await p.keyboard.press("Tab"); // Attach (the file's Remove sits before the text)
await p.keyboard.press("Tab"); // Enhance
checks.tabReachesEnhance = await p.evaluate(() => document.activeElement?.getAttribute("aria-label"));
await p.waitForTimeout(450);
await shot(p, "08-focus-enhance.png", TIP); await p.close();

p = await open({ draft: SHORT });
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Undo enhance"]');
await p.locator('.lc [aria-label="Undo enhance"]').focus();
await p.keyboard.press("Shift+Tab");
await p.keyboard.press("Tab");
await p.waitForTimeout(450);
await shot(p, "09-focus-undo.png", TIP); await p.close();

p = await open({ attach: false, draft: SHORT });
await p.evaluate(() => localStorage.removeItem("luka-saved-prompts-v1"));
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Save prompt"]');
await p.locator('.lc [aria-label="Save prompt"]').click();
await p.waitForSelector(".lc-save");
await settle(p);
await shot(p, "11-save-prompt.png");
await p.locator(".lc-save .lc-text-btn").click();
checks.saveCancelLeavesNothing = (await p.evaluate(() => localStorage.getItem("luka-saved-prompts-v1"))) === null;
await p.locator('.lc [aria-label="Save prompt"]').click();
await p.locator(".lc-save input").fill("October bank rec");
await p.keyboard.press("Enter");
await p.waitForSelector('.lc [aria-label="Saved"]');
await p.locator('.lc [aria-label="Saved"]').hover();
await p.waitForTimeout(450);
await shot(p, "12-saved.png", TIP); await p.close();

p = await open({ attach: false, draft: LONG });
await wand(p).click();
await p.waitForSelector(".lc-preview");
await p.locator('.lc-preview [aria-label="Save prompt"]').click();
await p.waitForSelector(".lc-preview .lc-save");
await settle(p);
await shot(p, "13-save-from-preview.png"); await p.close();

// Sending still works: Enter sends, the box clears, Stop shows while Luka replies
p = await open({ draft: SHORT });
await wand(p).click();
await p.waitForSelector('.lc [aria-label="Undo enhance"]');
await p.locator(".lc-input").press("Enter");
await p.waitForTimeout(300);
checks.sendClears = (await p.locator(".lc-input").inputValue()) === "" && (await p.locator(".lc-file").count()) === 0;
checks.stopWhileRunning = (await p.locator('.lc [aria-label="Stop"]').count()) === 1;
checks.wandBackAfterSend = (await wand(p).count()) === 1;
await p.locator(".lc-input").fill("/");
checks.slashMenuOpens = await p.getByText("to navigate").isVisible();
await p.keyboard.press("Escape");
await p.close();

// Before/after per state: before = Phase 1 proposal, after = live
const b64 = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const pair = async (before, after, out, labels = ["Before · proposal", "After · live"]) => {
  const s = await ctx.newPage();
  await s.setContent(`<html><body style="margin:0;background:#eef0f3;font:500 13px Inter,system-ui,sans-serif;color:#4f545a">
  <div id="w" style="display:inline-flex;gap:32px;padding:24px;align-items:flex-start">
    <figure style="margin:0"><figcaption style="margin:0 0 8px">${labels[0]}</figcaption><img src="${b64(before)}" style="width:530px;display:block;border-radius:12px"></figure>
    <figure style="margin:0"><figcaption style="margin:0 0 8px">${labels[1]}</figcaption><img src="${b64(after)}" style="width:530px;display:block;border-radius:12px"></figure>
  </div></body></html>`);
  await s.waitForTimeout(200);
  await s.locator("#w").screenshot({ path: path.join(BA, out) });
  files.push(`before-after/${out}`);
  await s.close();
};
await pair(path.join(ROOT, "00-current-composer.png"), path.join(LIVE, "02-idle-draft.png"), "00-old-vs-new.png", ["Before · old composer", "After · live"]);
for (const f of ["01-idle-empty", "02-idle-draft", "03-enhancing", "04-rewritten-short", "05-long-preview", "06-enhance-failed", "07-too-vague", "08-focus-enhance", "09-focus-undo", "11-save-prompt", "12-saved", "13-save-from-preview"]) {
  await pair(path.join(ROOT, `${f}.png`), path.join(LIVE, `${f}.png`), `${f}.png`);
}

await browser.close();
console.log(JSON.stringify({ files: files.length, checks }, null, 1));
