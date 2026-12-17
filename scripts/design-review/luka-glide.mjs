// Settings modal fixed height + tab crossfade; Luka empty ↔ chat composer glide.
//   node scripts/design-review/luka-glide.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = path.resolve(process.argv[3] || "design-review/luka-glide");
fs.mkdirSync(OUT, { recursive: true });
const URL_ = `${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`;
const b = await chromium.launch({ channel: "chrome" });
const errors = [], c = {};
const run = async (reduced) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: reduced ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 160)); });
  await p.goto(URL_, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
  await p.waitForTimeout(1200); await p.mouse.move(300, 600);
  return p;
};
const geo = (p) => p.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
  const main = document.querySelector(".luka-alive .la-main").getBoundingClientRect();
  const hero = r(".luka-alive .la-hero"), comp = r(".luka-alive .la-glide");
  const sub = document.querySelector(".luka-alive .la-sub")?.getBoundingClientRect();
  const areaTop = sub ? sub.bottom : main.top;
  return { hero, comp, area: { top: Math.round(areaTop), bottom: Math.round(main.bottom) },
    // space above the orb group vs below the composer, inside the chat column
    ...(() => { const col = document.querySelector(".luka-alive .la-glide").parentElement.getBoundingClientRect(); const w = document.querySelector(".luka-alive .la-welcome");
      return { gapAbove: w ? Math.round(w.getBoundingClientRect().top - col.top) : null, gapBelow: comp ? Math.round(col.bottom - comp.bottom) : null }; })(),
    compTransform: getComputedStyle(document.querySelector(".luka-alive .la-glide")).transform,
    msgs: document.querySelectorAll(".luka-alive .la-convo .la-msg").length };
});

// 1. Settings: same height on every tab, crossfade
{
  const p = await run(false);
  await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(700);
  const dlg = () => p.evaluate(() => { const d = document.querySelector('[role="dialog"][data-state="open"]').getBoundingClientRect(); const host = d && document.querySelector(".luka-alive").getBoundingClientRect(); return { w: Math.round(d.width), h: Math.round(d.height), top: Math.round(d.top), left: Math.round(d.left), lukaH80: Math.round(host.height * 0.8) }; });
  c.modal = {};
  c.modal.general = await dlg(); await p.screenshot({ path: path.join(OUT, "01-settings-general.png") });
  c.modal.generalScroll = await p.evaluate(() => { const a = document.querySelector('[role="tabpanel"][data-state="active"]'); return { scrollH: a.scrollHeight, clientH: a.clientHeight, overflowY: getComputedStyle(a).overflowY }; });
  await p.keyboard.press("Tab"); // focus tabs: active trigger is focused first? ensure via click
  await p.locator('[role="dialog"] [role="tab"]', { hasText: "Usage" }).click();
  await p.waitForTimeout(60);
  c.modal.midCrossfade = await p.evaluate(() => [...document.querySelectorAll('[role="tabpanel"]')].map((t) => `${t.getAttribute("data-state")}:${(+getComputedStyle(t).opacity).toFixed(2)}`).join(" "));
  await p.waitForTimeout(400);
  c.modal.usage = await dlg(); await p.screenshot({ path: path.join(OUT, "02-settings-usage.png") });
  await p.locator('[role="dialog"] [role="tab"]', { hasText: "Help & feedback" }).click(); await p.waitForTimeout(400);
  c.modal.help = await dlg(); await p.screenshot({ path: path.join(OUT, "03-settings-help-feedback.png") });
  c.modal.transition = await p.evaluate(() => { const t = document.querySelector('[role="tabpanel"]'); const s = getComputedStyle(t); return `${s.transitionProperty} ${s.transitionDuration} ${s.transitionTimingFunction}`; });
  c.modal.inactiveHidden = await p.evaluate(() => [...document.querySelectorAll('[role="tabpanel"][data-state="inactive"]')].every((t) => getComputedStyle(t).visibility === "hidden"));
  // keyboard: arrow keys still switch tabs
  await p.locator('[role="dialog"] [role="tab"][aria-selected="true"]').focus(); await p.keyboard.press("ArrowUp"); await p.waitForTimeout(300);
  c.modal.arrowUp = await p.evaluate(() => document.querySelector('[role="dialog"] [role="tab"][aria-selected="true"]').textContent);
  await p.keyboard.press("Escape"); await p.waitForTimeout(600);
  await p.close();
}

// 2. Empty → chat glide, then New thread back
{
  const p = await run(false);
  c.empty = await geo(p);
  await p.screenshot({ path: path.join(OUT, "04-luka-empty.png") });
  const ta = p.locator(".luka-alive textarea").first();
  await ta.click(); await ta.fill("Summarise the trial balance movements over 10% for FY2023");
  // sample the composer position through the glide
  await p.evaluate(() => {
    window.__glide = []; const el = document.querySelector(".luka-alive .la-glide"); const t0 = performance.now();
    const tick = () => { const now = performance.now() - t0; const orb = document.querySelector(".luka-alive .la-hero"); window.__glide.push([Math.round(now), Math.round(el.getBoundingClientRect().top), +getComputedStyle(document.querySelector(".luka-alive .la-convo .la-msg") || el).opacity, orb ? Math.round(orb.getBoundingClientRect().top) : null]); if (now < 900) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await p.keyboard.press("Enter");
  await p.waitForTimeout(180);
  await p.screenshot({ path: path.join(OUT, "05-mid-glide.png") });
  await p.waitForTimeout(900);
  const samples = await p.evaluate(() => window.__glide);
  const tops = samples.map((s) => s[1]);
  let monotonic = true; for (let i = 1; i < tops.length; i++) if (tops[i] < tops[i - 1] - 0.5) monotonic = false;
  const settled = samples.find((s, i) => i > 0 && s[1] === tops[tops.length - 1]);
  c.glide = { from: tops[0], to: tops[tops.length - 1], movesDownOnly_noOvershoot: monotonic && Math.max(...tops) === tops[tops.length - 1], settledAtMs: settled?.[0], firstMsgOpacityAt200: samples.find((s) => s[0] >= 200)?.[2], fadingOrbTops: [...new Set(samples.map((s) => s[3]).filter((v) => v != null))] };
  await p.waitForTimeout(3500);
  c.chat = await geo(p);
  c.chatHasReply = await p.evaluate(() => !!document.querySelector(".luka-alive .la-convo .la-reply"));
  await p.screenshot({ path: path.join(OUT, "06-chat-settled.png") });
  // New thread: back to centre
  await p.evaluate(() => {
    window.__back = []; const el = document.querySelector(".luka-alive .la-glide"); const t0 = performance.now();
    const tick = () => { const now = performance.now() - t0; window.__back.push([Math.round(now), Math.round(el.getBoundingClientRect().top)]); if (now < 900) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await p.locator('.luka-alive [aria-label="New thread"]').first().click();
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, "07-new-thread-mid-glide.png") });
  await p.waitForTimeout(900);
  const back = (await p.evaluate(() => window.__back)).map((s) => s[1]);
  let up = true; for (let i = 1; i < back.length; i++) if (back[i] > back[i - 1] + 0.5) up = false;
  c.back = { from: back[0], to: back[back.length - 1], movesUpOnly_noOvershoot: up && Math.min(...back) === back[back.length - 1], equalsEmpty: back[back.length - 1] === c.empty.comp.top };
  c.afterNew = await geo(p);
  await p.screenshot({ path: path.join(OUT, "08-back-to-empty.png") });
  await p.close();
}

// 3. Reduced motion: instant, no movement
{
  const p = await run(true);
  const ta = p.locator(".luka-alive textarea").first();
  await ta.click(); await ta.fill("Reconcile accounts receivable");
  await p.keyboard.press("Enter"); await p.waitForTimeout(40);
  c.reduced = await p.evaluate(() => ({ anims: document.querySelector(".luka-alive .la-glide").getAnimations().length, transform: getComputedStyle(document.querySelector(".luka-alive .la-glide")).transform, msgAnim: getComputedStyle(document.querySelector(".luka-alive .la-convo .la-msg")).animationName }));
  await p.locator('.la-rail-foot [aria-label="Settings"]').click(); await p.waitForTimeout(500);
  c.reduced.tabTransition = await p.evaluate(() => getComputedStyle(document.querySelector('[role="tabpanel"]')).transitionProperty);
  await p.close();
}
c.errors = errors;
await b.close();
console.log(JSON.stringify(c, null, 1));
