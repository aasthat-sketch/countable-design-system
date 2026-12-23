// Luka brief 12, section 3: one popover look across Luka. Opens every Luka popover/menu/coachmark,
// reads its container, text and button styles, and screenshots each one plus a side-by-side sheet.
// Usage: node scripts/design-review/luka-brief-12.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-12";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {}, pops: {} };
const shots = [];

const read = (sel) => (el) => {
  const cs = getComputedStyle(el);
  const pick = (q) => { const t = el.querySelector(q); if (!t) return null; const c = getComputedStyle(t); return `${c.fontSize}/${c.fontWeight}/${c.lineHeight} ${c.color}`; };
  const btns = [...el.querySelectorAll(".la-pop-btn, button")].filter((x) => /Send|Copy link|Try it|Dismiss|Connect/.test(x.textContent)).map((x) => { const c = getComputedStyle(x); return `${x.textContent.trim()}: ${c.backgroundColor} ${c.color}`; });
  return {
    cls: [...el.classList].filter((c) => c.startsWith("la-")).join(" "),
    bg: cs.backgroundColor, border: `${cs.borderTopWidth} ${cs.borderTopColor}`, radius: cs.borderRadius, padding: cs.padding, shadow: cs.boxShadow.slice(0, 60),
    anim: `${cs.animationName} ${cs.animationDuration}`,
    title: pick(".la-pop-title, .la-share-title, .la-act-pop-label, .la-usage-pop-title, .la-usage-mini-title"),
    body: pick(".la-pop-body, .la-usage-pop-sub, .la-act-pop-done"),
    row: pick(".la-menu-title"),
    btns,
  };
};
const grab = async (p, name, sel, pad = 16) => {
  const loc = p.locator(sel).last();
  await loc.waitFor({ timeout: 5000 }); await p.waitForTimeout(350);
  out.pops[name] = await loc.evaluate(read(sel));
  const r = await loc.boundingBox();
  const path = `${OUT}/pop-${name}.png`;
  await p.screenshot({ path, clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2 } });
  shots.push({ name, path: resolve(path) });
};
const step = async (name, fn) => { try { await fn(); } catch (e) { out.fails[name] = String(e).split("\n")[0]; } };

// 1. Intro coachmark (first visit)
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem("__i")) { sessionStorage.setItem("__i", "1"); localStorage.removeItem("luka-intro-seen-v1"); } });
  const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  await p.locator(".luka-pill").waitFor({ timeout: 60000 }); await p.mouse.move(900, 600);
  await step("coach", async () => {
    await grab(p, "coach", ".la-coach");
    out.coachArrow = await p.evaluate(() => { const a = document.querySelector(".la-coach-arrow"), pill = document.querySelector(".luka-pill"); if (!a) return null; const ar = a.getBoundingClientRect(), pr = pill.getBoundingClientRect(); return { centreOff: Math.round((ar.left + ar.width / 2) - (pr.left + pr.width / 2)), tipToPill: Math.round(ar.top - pr.bottom) }; });
    await p.screenshot({ path: `${OUT}/1-intro-coachmark.png`, clip: { x: 760, y: 0, width: 680, height: 240 } });
  });
  await ctx.close();
}

// 2. Everything inside Luka
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, permissions: ["clipboard-read", "clipboard-write"] });
await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const esc = async () => { await p.keyboard.press("Escape"); await p.waitForTimeout(300); await p.mouse.move(5, 5); };
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-pill").click({ timeout: 60000 });
await L("textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(800);

await step("attach", async () => {
  await L('[aria-label="Attach files"]').last().click(); await p.waitForTimeout(400);
  await p.waitForFunction(() => [...document.querySelectorAll(".la-attach-menu img")].every((i) => i.complete), null, { timeout: 8000 }).catch(() => {});
  out.logos = await p.evaluate(() => [...document.querySelectorAll(".la-attach-menu .la-attach-list .la-menu-row")].map((r) => `${r.querySelector(".la-menu-title")?.textContent}: ${r.querySelector("img") ? (r.querySelector("img").naturalWidth ? "logo" : "img-broken") : "globe"}`));
  await grab(p, "attach", ".la-attach-menu");
  await p.screenshot({ path: `${OUT}/2-attach-menu.png`, clip: await (async () => { const r = await p.locator(".la-attach-menu").boundingBox(); return { x: r.x - 16, y: r.y - 16, width: r.width + 32, height: r.height + 72 }; })() });
  await esc();
});
await step("client", async () => { await L(".la-eng-pick").first().click(); await grab(p, "choose-client", ".la-eng-menu"); await esc(); });
await step("usage", async () => {
  const t = L('[aria-label^="Usage:"]').first(); await t.click(); await p.waitForTimeout(400);
  await grab(p, "usage", ".la-usage-pop, .la-usage-mini"); await esc();
});
await step("filter", async () => {
  await L('[aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(600);
  await L('.la-rail [data-sec="recents"]').first().hover(); await p.waitForTimeout(200);
  await L('.la-rail [aria-label^="Filter Recents"]').first().click(); await grab(p, "filter", ".la-menu[role=menu]"); await esc();
});
await step("expand", async () => {
  const ex = L('[aria-label="Expand Luka"]').first();
  await ex.hover(); await p.waitForTimeout(700); await grab(p, "expand", ".la-expand-menu"); await esc();
});

// A reply for the action-row popovers
const t = L("textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
await L(".la-msg-acts.is-luka").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(1500);
const row = L(".la-msg-acts.is-luka").last(); await row.scrollIntoViewIfNeeded();
await step("share", async () => { await row.locator('[aria-label="Share response"]').click(); await grab(p, "share", ".la-share-pop"); await esc(); });
await step("feedback", async () => {
  await row.locator('.la-msg-act[aria-label="Feedback"]').click(); await grab(p, "feedback-menu", ".la-menu[role=menu]");
  await p.getByRole("menuitem", { name: /Bad response/ }).click(); await p.waitForTimeout(400);
  await grab(p, "feedback-note", ".la-act-pop"); await esc();
});
await step("report", async () => {
  await row.locator('[aria-label="Report a problem"]').click(); await p.keyboard.type("Totals are off"); await grab(p, "report", ".la-act-pop"); await esc();
});
await step("version", async () => {
  await p.locator('.luka-alive button[aria-label="Search"]:visible').first().click(); await p.waitForTimeout(500);
  await p.getByRole("tab", { name: /Artifacts/ }).click(); await p.waitForTimeout(300);
  await p.locator('.la-srch [data-type]').first().click(); await p.waitForTimeout(1200);
  await L(".la-file-ver").first().click(); await grab(p, "version", ".la-ver-menu"); await esc();
});

// Side-by-side sheet: the attach menu first, then every other popover
const order = ["attach", ...shots.map((s) => s.name).filter((n) => n !== "attach")];
const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f5f6;font:12px Inter,system-ui;color:#4f545a">
<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start">${order.map((n) => { const s = shots.find((x) => x.name === n); return s ? `<figure style="margin:0"><img src="file://${s.path}" style="display:block;zoom:0.5"><figcaption style="margin-top:6px">${n}</figcaption></figure>` : ""; }).join("")}</div></body></html>`;
const sheet = resolve("/tmp/luka-brief-12-sheet.html"); writeFileSync(sheet, html);
const sp = await ctx.newPage(); await sp.setViewportSize({ width: 1600, height: 900 }); await sp.goto(`file://${sheet}`); await sp.waitForTimeout(500);
await sp.screenshot({ path: `${OUT}/3-all-popovers.png`, fullPage: true });
console.log(JSON.stringify(out, null, 2));
await b.close();
