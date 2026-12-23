// Luka brief 24: new thread centred start; the composer glides down on the first send and back on New thread.
// Usage: node scripts/design-review/luka-brief-24.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-24";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {} };
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n")[0]; } };

const open = async (opts = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, ...opts });
  await ctx.addInitScript(() => localStorage.setItem("luka-intro-seen-v1", "1"));
  const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  await p.addStyleTag({ content: ".luka-dev,.luka-dev-pos{display:none!important}" });
  await p.locator(".luka-pill").click(); await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
  return { ctx, p };
};
// Geometry of the group: greeting bottom → composer card top, and the group's centre vs the chat column's
const geo = (p) => p.evaluate(() => {
  const g = document.querySelector(".la-glide"), col = g.parentElement, wrap = g.firstElementChild;
  const card = [...wrap.children].find((c) => getComputedStyle(c).position !== "absolute" && c.getBoundingClientRect().height > 40);
  const hint = wrap.querySelector(".la-hint");
  const w = document.querySelector(".la-home .la-welcome"), h2 = w?.querySelector("h2"), sub = w?.querySelector("p");
  const c = col.getBoundingClientRect(), cr = card.getBoundingClientRect(), hr = hint?.getBoundingClientRect();
  const orb = w?.querySelector(".la-hero")?.getBoundingClientRect();
  const r = (n) => Math.round(n * 10) / 10;
  return {
    glideTransform: getComputedStyle(g).transform,
    cardTop: r(cr.top), cardBottomGapToColBottom: r(c.bottom - cr.bottom),
    gapGreetingToComposer: sub ? r(cr.top - sub.getBoundingClientRect().bottom) : null,
    groupCentreOffset: orb && hr ? r((orb.top + hr.bottom) / 2 - (c.top + c.bottom) / 2) : null,
    cardWidth: r(cr.width), hint: hint?.textContent,
    welcomeOpacity: w ? getComputedStyle(w.closest(".la-home")).opacity : null,
  };
});
const sample = async (p, ms, label, file) => {
  const t0 = Date.now(); const frames = [];
  while (Date.now() - t0 < ms) {
    frames.push(await p.evaluate(() => {
      const g = document.querySelector(".la-glide"); const m = new DOMMatrix(getComputedStyle(g).transform);
      const home = document.querySelector(".la-home"); const msg = document.querySelector(".la-convo .la-msg");
      return { y: Math.round(m.m42), home: home ? +(+getComputedStyle(home).opacity).toFixed(2) : null, msg: msg ? +(+getComputedStyle(msg).opacity).toFixed(2) : null };
    }).then((f) => ({ t: Date.now() - t0, ...f }))); await p.waitForTimeout(35);
    if (file && !frames.shot && Date.now() - t0 > 180) { frames.shot = true; await p.screenshot({ path: `${OUT}/${file}.png`, clip: await p.locator(".luka-alive").boundingBox() }); }
  }
  out[label] = frames;
};

await step("start", async () => {
  const { ctx, p } = await open();
  out.start = await geo(p);
  await p.screenshot({ path: `${OUT}/1-new-thread-centred.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });
  // First send
  const t = p.locator(".luka-alive textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October");
  await p.keyboard.press("Enter");
  await sample(p, 900, "sendFrames");
  await p.waitForTimeout(400);
  out.settled = await geo(p);
  await p.screenshot({ path: `${OUT}/3-settled-chat.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });
  // New thread: back to the centre
  await p.waitForTimeout(3500);
  await p.locator('.luka-alive [aria-label="New thread"]:visible').first().click();
  await sample(p, 900, "backFrames");
  await p.waitForTimeout(400);
  out.back = await geo(p);
  // Open an existing thread from the rail: no glide
  await p.locator('.luka-alive [aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(500);
  await p.locator(".luka-alive .la-rail .luka-thread-item").nth(2).click();
  await sample(p, 300, "railFrames");
  out.rail = await geo(p);
  // Delete the open thread: back to the centre
  const row = p.locator(".luka-alive .la-rail .luka-thread-item.is-active, .luka-alive .la-rail .luka-thread-item[aria-current]").first();
  out.rowFound = await row.count();
  if (out.rowFound) {
    await row.hover(); await row.locator(".la-act.is-delete").click(); await p.waitForTimeout(200);
    const confirm = p.getByRole("button", { name: /^Delete$/ }).last(); if (await confirm.count()) await confirm.click().catch(() => {});
    await sample(p, 800, "deleteFrames");
    out.afterDelete = await geo(p);
  }
  await ctx.close();
});
// Mid-glide screenshots: the page's animations are paused ~180ms in, captured, then resumed
await step("midShots", async () => {
  const { ctx, p } = await open();
  const pauseAt = (ms) => p.evaluate((ms) => { window.__paused = new Promise((r) => setTimeout(() => { const a = document.getAnimations(); a.forEach((x) => x.pause()); window.__anims = a; r(a.length); }, ms)); }, ms);
  const resume = () => p.evaluate(() => window.__anims?.forEach((x) => x.play()));
  const glideY = () => p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".la-glide")).transform).m42);
  const shot = (f) => p.screenshot({ path: `${OUT}/${f}.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });
  const t = p.locator(".luka-alive textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October");
  await p.keyboard.press("Enter"); await pauseAt(120); await p.evaluate(() => window.__paused);
  out.midSend = await glideY(); await shot("2-mid-glide-first-send"); await resume();
  await p.waitForTimeout(5000);
  await p.locator('.luka-alive [aria-label="New thread"]:visible').first().click(); await p.mouse.move(900, 300);
  await pauseAt(80); await p.evaluate(() => window.__paused);
  out.midBack = await glideY(); await shot("4-mid-glide-back-to-centre"); await resume();
  await ctx.close();
});
await step("reduced", async () => {
  const { ctx, p } = await open({ reducedMotion: "reduce" });
  out.reducedStart = await geo(p);
  const t = p.locator(".luka-alive textarea").last(); await t.click(); await t.fill("Hi"); await p.keyboard.press("Enter");
  await sample(p, 250, "reducedFrames");
  await ctx.close();
});
await step("small", async () => {
  const { ctx, p } = await open({ viewport: { width: 1280, height: 640 } });
  out.smallStart = await geo(p);
  await ctx.close();
});
await b.close();
console.log(JSON.stringify(out, null, 1));
