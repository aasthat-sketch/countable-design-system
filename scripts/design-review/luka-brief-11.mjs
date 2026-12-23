// Luka brief 11: reply action row in two groups (Copy · Read aloud · Share | Feedback · Report) and Share response.
// Usage: node scripts/design-review/luka-brief-11.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-11";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, permissions: ["clipboard-read", "clipboard-write"] });
await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-pill").click({ timeout: 60000 });
await L("textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(800);
const t = L("textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
await L(".la-msg-acts.is-luka").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(1500);
const row = L(".la-msg-acts.is-luka").last();
await row.scrollIntoViewIfNeeded(); await p.mouse.move(5, 5); await p.waitForTimeout(400);
const rowShot = async (name, padB = 20, w = 420) => { const r = await row.boundingBox(); await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: r.x - 16, y: r.y - 60, width: w, height: r.height + 60 + padB } }); };
out.row = await row.evaluate((el) => {
  const btns = [...el.querySelectorAll(".la-msg-act")];
  const rs = btns.map((x) => x.getBoundingClientRect());
  return {
    order: btns.map((x) => x.getAttribute("aria-label")),
    groups: [...el.querySelectorAll(":scope > .la-msg-grp")].map((g) => g.getAttribute("aria-label") + ": " + [...g.querySelectorAll(".la-msg-act")].map((x) => x.getAttribute("aria-label")).join(", ")),
    gaps: rs.slice(1).map((r, i) => Math.round(r.left - rs[i].right)),
    sizes: [...new Set(rs.map((r) => `${r.width}x${r.height}`))],
    icon: [...new Set(btns.map((x) => { const s = x.querySelector("svg"); return `${s.getAttribute("width")}/${s.getAttribute("stroke-width")}`; }))],
    opacity: getComputedStyle(el).opacity,
    divider: [...el.querySelectorAll("*")].some((x) => /div|sep/.test(x.className?.baseVal ?? x.className) && x.getBoundingClientRect().width === 1),
  };
});
await rowShot("1-action-row");
// Tooltip
await L('.la-msg-acts.is-luka [aria-label="Share response"]').last().hover(); await p.waitForTimeout(900);
out.tip = await p.evaluate(() => document.querySelector("[role=tooltip]")?.textContent);
await rowShot("2-share-tooltip", 40);
// Open the popover
await L('.la-msg-acts.is-luka [aria-label="Share response"]').last().click(); await p.waitForTimeout(600);
const pop = p.locator(".la-share-pop");
out.pop = await pop.evaluate((el) => ({ cls: el.className.split(" ").filter((c) => c.startsWith("la-")), title: el.querySelector(".la-share-title")?.textContent, text: el.innerText, w: el.getBoundingClientRect().width, focus: document.activeElement?.getAttribute("aria-label") }));
const pr = await pop.boundingBox(); const rr = await row.boundingBox();
await p.screenshot({ path: `${OUT}/3-share-popover.png`, clip: { x: rr.x - 16, y: rr.y - 40, width: Math.max(440, pr.x + pr.width - rr.x + 32), height: pr.y + pr.height - rr.y + 60 } });
// Search a person and add
await p.keyboard.type("gra"); await p.waitForTimeout(300);
out.search = await pop.locator(".la-share-list.is-results").innerText().catch(() => null);
await p.keyboard.press("Enter"); await p.waitForTimeout(300);
out.afterAdd = await pop.locator('[aria-label="People with access"]').innerText();
// Copy link → toast
await pop.getByRole("button", { name: "Copy link" }).click(); await p.waitForTimeout(500);
out.link = await p.evaluate(() => navigator.clipboard.readText());
out.toast = await p.locator("[data-sonner-toast]").first().innerText().catch(() => null);
await p.screenshot({ path: `${OUT}/4-link-copied.png`, clip: { x: 0, y: 500, width: 1440, height: 400 } });
const tb = await p.locator("[data-sonner-toast]").first().boundingBox().catch(() => null);
if (tb) await p.screenshot({ path: `${OUT}/4-link-copied.png`, clip: { x: tb.x - 40, y: tb.y - 40, width: tb.width + 80, height: tb.height + 80 } });
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
out.focusBack = await p.evaluate(() => document.activeElement?.getAttribute("aria-label"));
// Opening the link: scroll to the response and highlight it
await p.evaluate(() => { document.querySelectorAll(".luka-alive *").forEach((e) => { if (e.scrollHeight > e.clientHeight + 10) e.scrollTop = 0; }); });
await p.evaluate((u) => { window.location.hash = new URL(u).hash.slice(1); }, out.link); await p.waitForTimeout(900);
out.linked = await p.evaluate(() => { const el = document.querySelector(".luka-alive .la-msg.is-linked"); if (!el) return null; const r = el.getBoundingClientRect(); return { bg: getComputedStyle(el).backgroundColor, inView: r.top >= 0 && r.bottom <= innerHeight, hashCleared: !location.hash }; });
await rowShot("5-link-opened-highlight", 20, 700);
await p.waitForTimeout(3200);
out.highlightGone = await p.locator(".luka-alive .la-msg.is-linked").count() === 0;
// Share off (dev switch): hidden here and in the top bar
await p.locator('.luka-dev [role="radiogroup"][aria-label="Share"] button', { hasText: "Off" }).click(); await p.waitForTimeout(400);
out.shareOff = { rowShare: await L('.la-msg-acts.is-luka [aria-label="Share response"]').count(), barShare: await L('[aria-label="Share thread"]').count(), order: await row.evaluate((el) => [...el.querySelectorAll(".la-msg-act")].map((x) => x.getAttribute("aria-label"))) };
await p.mouse.move(5, 5); await p.waitForTimeout(300);
await rowShot("6-share-off");
await p.locator('.luka-dev [role="radiogroup"][aria-label="Share"] button', { hasText: "On" }).click(); await p.waitForTimeout(300);
out.shareBackOn = await L('.la-msg-acts.is-luka [aria-label="Share response"]').count();
out.barShareOn = await L('[aria-label="Share thread"]').count();
// The top bar Share thread still works the same
if (out.barShareOn) { await L('[aria-label="Share thread"]').click(); await p.waitForTimeout(500); out.threadPop = await p.locator(".la-share-pop").evaluate((el) => ({ title: el.querySelector(".la-share-title")?.textContent ?? null, label: el.getAttribute("aria-label") })); await p.keyboard.press("Escape"); }
console.log(JSON.stringify(out, null, 2));
await b.close();
