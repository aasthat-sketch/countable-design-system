// Message action rows: Luka's replies (Copy · Feedback · Read aloud · Report a bug) and your prompts (time · Copy · Save prompt · Edit).
// Usage: node scripts/design-review/message-actions.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/luka-polish/8-message-actions";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, permissions: ["clipboard-read", "clipboard-write"] });
await ctx.addInitScript(() => { try { localStorage.removeItem("luka-saved-prompts"); } catch {} });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
await p.goto(`${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(900);
const L = (s) => p.locator(`.luka-alive ${s}`);
const shot = async (n) => { const r = await p.locator(".luka-alive").boundingBox(); await p.screenshot({ path: `${OUT}/${n}.png`, clip: r }); };
const away = () => p.mouse.move(5, 450);
// Send a prompt and wait for Luka's reply
const box = L("textarea").last();
await box.click(); await box.fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
await L(".la-msg-acts.is-luka").first().waitFor({ timeout: 15000 }); await p.waitForTimeout(600);
await away(); await p.waitForTimeout(400);
const row = L(".la-msg-acts.is-luka").last();
out.lukaRow = await row.evaluate((el) => ({
  labels: [...el.querySelectorAll("button")].map((b) => b.getAttribute("aria-label")),
  opacity: getComputedStyle(el).opacity, gap: getComputedStyle(el).gap, marginTop: getComputedStyle(el).marginTop, justify: getComputedStyle(el).justifyContent,
  btn: (() => { const s = getComputedStyle(el.querySelector("button")); return { w: s.width, h: s.height, r: s.borderRadius, color: s.color, border: s.borderStyle }; })(),
  icon: (() => { const s = el.querySelector("button svg"); return { w: s.getBoundingClientRect().width, stroke: getComputedStyle(s).strokeWidth }; })(),
}));
await shot("1-luka-reply-row");
// Copied state
await row.locator('[aria-label="Copy"]').click(); await p.waitForTimeout(250);
out.copied = await row.locator("button").first().getAttribute("aria-label");
out.clip = (await p.evaluate(() => navigator.clipboard.readText())).slice(0, 120);
await shot("4-copied");
await p.waitForTimeout(1600); out.afterCopy = await row.locator("button").first().getAttribute("aria-label");
// Feedback menu
await row.locator('[aria-label="Feedback"]').click(); await p.waitForTimeout(400);
out.fbMenu = await p.locator('[role="menuitem"]').allInnerTexts();
await p.screenshot({ path: `${OUT}/2-feedback-menu.png`, clip: await p.locator(".luka-alive").boundingBox() });
await p.locator('[role="menuitem"]', { hasText: "Bad response" }).click(); await p.waitForTimeout(500);
out.fbComment = await p.locator(".la-act-pop input").getAttribute("placeholder").catch(() => null);
await p.keyboard.type("Wrong month");
await shot("2b-bad-response-comment");
await p.locator(".la-act-pop button", { hasText: "Send" }).click(); await p.waitForTimeout(300);
out.fbState = await row.locator("button").nth(1).getAttribute("aria-label");
// Read aloud toggles to Stop (speech may be silent headless)
await row.locator('[aria-label="Read aloud"]').click(); await p.waitForTimeout(300);
out.reading = await row.locator("button").nth(2).getAttribute("aria-label");
await row.locator("button").nth(2).click(); await p.waitForTimeout(200);
out.afterStop = await row.locator("button").nth(2).getAttribute("aria-label");
// Bug popover
await row.locator('[aria-label="Report a problem"]').click(); await p.waitForTimeout(400);
out.bugLabel = await p.locator(".la-act-pop .la-act-pop-label").innerText();
await p.keyboard.type("Balance column is off by one row");
await shot("3-bug-popover");
await p.locator(".la-act-pop button", { hasText: "Send" }).click(); await p.waitForTimeout(300);
out.bugThanks = await p.locator(".la-act-pop-done").innerText();
await shot("3b-bug-thanks");
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// User prompt: at rest vs hover
await away(); await p.waitForTimeout(400);
const umsg = L(".la-msg-u").last();
const urow = L(".la-msg-acts.is-user").last();
const geo = async () => ({ op: await urow.evaluate((el) => getComputedStyle(el).opacity), h: (await urow.boundingBox()).height, replyTop: (await L(".la-reply").last().boundingBox()).y });
out.userRest = await geo();
await shot("5-user-prompt-rest");
await umsg.hover(); await p.waitForTimeout(300);
out.userHover = await geo();
out.userRow = await urow.evaluate((el) => ({ time: el.querySelector("time")?.textContent, labels: [...el.querySelectorAll("button")].map((b) => b.getAttribute("aria-label")), transition: getComputedStyle(el).transition }));
await shot("6-user-prompt-hover");
// Move from the prompt into its row: stays
await urow.hover(); await p.waitForTimeout(250); out.onRow = await urow.evaluate((el) => getComputedStyle(el).opacity);
// Save prompt + toast
await urow.locator('[aria-label="Save prompt"]').click(); await p.waitForTimeout(500);
await away(); await p.waitForTimeout(400);
out.savedLabel = await urow.locator("button").nth(1).getAttribute("aria-label");
out.pinnedAfterSave = await urow.evaluate((el) => getComputedStyle(el).opacity);
out.toast = await p.locator("[data-sonner-toast]").allInnerTexts();
await p.screenshot({ path: `${OUT}/8-prompt-saved-toast.png` });
// Saved shows in the composer suggestions
await box.click(); await box.fill("/"); await p.waitForTimeout(600);
out.suggestFirst = (await L(".py-1 button").first().innerText().catch(() => null));
await shot("8b-saved-in-suggestions");
await box.fill(""); await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// Edit
await umsg.hover(); await p.waitForTimeout(250);
await urow.locator('[aria-label="Edit"]').click(); await p.waitForTimeout(400);
out.editing = await L(".la-msg-edit textarea").inputValue();
await away(); await p.waitForTimeout(300);
out.rowWhileEditing = await urow.evaluate((el) => getComputedStyle(el).opacity);
await shot("7-edit-mode");
await L(".la-msg-edit textarea").fill("Reconcile the bank account for September");
await L(".la-msg-edit .is-pri").click(); await p.waitForTimeout(3800);
out.afterEdit = { prompts: await L(".la-msg-u").allInnerTexts(), replies: await L(".la-reply").count() };
await shot("7b-after-edit");
// Reduced motion: no fade
const rm = await ctx.newPage(); await rm.emulateMedia({ reducedMotion: "reduce" });
await rm.goto(`${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`, { waitUntil: "load" });
await rm.locator(".luka-hdr-btn").click({ timeout: 60000 }); await rm.locator(".luka-alive").waitFor(); await rm.waitForTimeout(600);
const box2 = rm.locator(".luka-alive textarea").last(); await box2.click(); await box2.fill("Hello"); await rm.keyboard.press("Enter"); await rm.waitForTimeout(500);
out.reducedTransition = await rm.locator(".luka-alive .la-msg-acts.is-user").last().evaluate((el) => getComputedStyle(el).transitionDuration);
console.log(JSON.stringify(out, null, 1));
await b.close();
