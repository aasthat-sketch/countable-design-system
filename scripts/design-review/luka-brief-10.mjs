// Luka brief 10: the new "Ask Luka" pill on the platform top bar, its states, ⌘J, and the one-time intro.
// Usage: node scripts/design-review/luka-brief-10.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-10";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };

// A page with a given dev state; introSeen=false gives a first visit
const page = async ({ btnStyle = "new", button = "live", introSeen = true, reduced = false } = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.addInitScript(([d, seen]) => {
    if (sessionStorage.getItem("__init")) return;
    sessionStorage.setItem("__init", "1");
    sessionStorage.setItem("luka-dev-v1", JSON.stringify(d));
    if (seen) localStorage.setItem("luka-intro-seen-v1", "1"); else localStorage.removeItem("luka-intro-seen-v1");
  }, [{ btnStyle, button }, introSeen]);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
  await p.locator(btnStyle === "new" ? ".luka-pill" : ".luka-hdr-btn").waitFor({ timeout: 60000 });
  await p.waitForTimeout(600);
  return p;
};
const bar = (p, name, h = 72) => p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: 760, y: 0, width: 680, height: h } });

// 1. Current vs New
{ const p = await page({ btnStyle: "current" }); await bar(p, "1a-current"); await p.context().close(); }
const p = await page();
await bar(p, "1b-new");
out.metrics = await p.evaluate(() => {
  const pill = document.querySelector(".luka-pill");
  const cs = getComputedStyle(pill); const r = pill.getBoundingClientRect();
  const orb = pill.querySelector(".luka-pill-orb").getBoundingClientRect();
  const div = document.querySelector(".luka-pill-divider"); const d = div.getBoundingClientRect();
  const next = div.nextElementSibling.getBoundingClientRect();
  const prevGroup = pill.closest("div").firstElementChild === pill;
  return {
    h: r.height, padL: cs.paddingLeft, padR: cs.paddingRight, radius: cs.borderRadius, font: `${cs.fontSize}/${cs.fontWeight}`, color: cs.color,
    bg: cs.backgroundImage, shadow: cs.boxShadow, orb: orb.width, orbAnim: getComputedStyle(pill.querySelector(".luka-pill-orb")).animationName + " " + getComputedStyle(pill.querySelector(".luka-pill-orb")).animationDuration,
    text: pill.textContent.trim(), firstInGroup: prevGroup,
    divider: { w: d.width, h: d.height, bg: getComputedStyle(div).backgroundColor, gapLeft: Math.round(d.left - r.right), gapRight: Math.round(next.left - d.right) },
    nextIconH: next.height,
  };
});
// 2. Hover: glow 30%, brighter, tooltip
await p.locator(".luka-pill").hover(); await p.waitForTimeout(900);
out.hover = await p.evaluate(() => { const cs = getComputedStyle(document.querySelector(".luka-pill")); return { shadow: cs.boxShadow, filter: cs.filter, tip: document.querySelector("[role=tooltip]")?.textContent }; });
await bar(p, "2-new-hover", 112);
await p.mouse.move(1000, 600); await p.waitForTimeout(300);
// Pressed
await p.locator(".luka-pill").hover(); await p.mouse.down(); await p.waitForTimeout(250);
out.pressed = await p.evaluate(() => getComputedStyle(document.querySelector(".luka-pill")).transform);
await p.mouse.up(); await p.waitForTimeout(800);
out.clickOpens = await p.locator(".luka-alive").count() > 0;
// ⌘J closes, ⌘J opens again (from an input too)
await p.keyboard.press("Meta+j"); await p.waitForTimeout(800);
out.cmdJCloses = await p.locator(".luka-alive").count() === 0;
await p.keyboard.press("Control+j"); await p.waitForTimeout(800);
out.ctrlJOpens = await p.locator(".luka-alive").count() > 0;
await p.keyboard.press("Meta+j"); await p.waitForTimeout(800);
await p.context().close();

// 3. States
for (const st of ["off", "on", "working", "attention"]) {
  const q = await page({ button: st });
  await q.mouse.move(1000, 600); await q.waitForTimeout(300);
  await bar(q, `3-new-${st}`);
  out[`state_${st}`] = await q.evaluate(() => {
    const pill = document.querySelector(".luka-pill"); const cs = getComputedStyle(pill);
    const orb = getComputedStyle(pill.querySelector(".luka-pill-orb"));
    const after = getComputedStyle(pill, "::after");
    const badge = pill.querySelector(".luka-pill-badge");
    const nb = [...document.querySelectorAll("header span.bg-destructive")][0];
    const pr = pill.getBoundingClientRect();
    const rel = (el, host) => { if (!el) return null; const a = el.getBoundingClientRect(), h = host.getBoundingClientRect(); return { w: a.width, h: a.height, top: Math.round(a.top - h.top), right: Math.round(h.right - a.right) }; };
    return { cls: pill.className, shadow: cs.boxShadow, orbAnim: `${orb.animationName} ${orb.animationDuration}`, dot: after.content !== "none" ? { bottom: after.bottom, bg: after.backgroundColor } : null,
      badge: badge && { ...rel(badge, pill), bg: getComputedStyle(badge).backgroundColor }, notifBadge: nb && rel(nb, nb.parentElement), label: pill.getAttribute("aria-label"), text: pill.textContent.trim() };
  });
  await q.context().close();
}
// Reduced motion
{ const q = await page({ button: "working", reduced: true });
  out.reduced = await q.evaluate(() => [...document.querySelectorAll(".luka-pill-orb")].map((o) => getComputedStyle(o).animationName));
  await q.context().close();
  const q2 = await page({ button: "off", reduced: true });
  out.reducedOff = await q2.evaluate(() => getComputedStyle(document.querySelector(".luka-pill-orb")).animationName);
  await q2.context().close(); }

// 4. Intro: first visit
{ const q = await page({ introSeen: false });
  await q.mouse.move(1000, 600); await q.waitForTimeout(500);
  out.intro = await q.evaluate(() => {
    const d = document.querySelector(".luka-intro"); if (!d) return null;
    const r = d.getBoundingClientRect(), pr = document.querySelector(".luka-pill").getBoundingClientRect();
    return { text: d.innerText, role: d.getAttribute("role"), w: r.width, gapBelow: Math.round(r.top - pr.bottom), centreOff: Math.round((r.left + r.width / 2) - (pr.left + pr.width / 2)), focus: document.activeElement?.tagName };
  });
  await q.screenshot({ path: `${OUT}/4-intro.png`, clip: { x: 760, y: 0, width: 680, height: 230 } });
  // Outside click keeps it; Dismiss closes and sets the flag
  await q.mouse.click(600, 500); await q.waitForTimeout(300);
  out.introAfterOutside = await q.locator(".luka-intro").count();
  await q.getByRole("button", { name: "Dismiss" }).click(); await q.waitForTimeout(400);
  out.introAfterDismiss = { shown: await q.locator(".luka-intro").count(), flag: await q.evaluate(() => localStorage.getItem("luka-intro-seen-v1")), focus: await q.evaluate(() => document.activeElement?.className) };
  await q.reload({ waitUntil: "load" }); await q.locator(".luka-pill").waitFor(); await q.waitForTimeout(600);
  out.introAfterReload = await q.locator(".luka-intro").count();
  // Reset intro (dev) shows it again; Try it opens Luka and sets the flag
  await q.getByRole("button", { name: "Reset intro" }).click(); await q.waitForTimeout(400);
  out.introAfterReset = await q.locator(".luka-intro").count();
  await q.getByRole("button", { name: "Try it" }).click(); await q.waitForTimeout(900);
  out.tryIt = { open: await q.locator(".luka-alive").count() > 0, shown: await q.locator(".luka-intro").count(), flag: await q.evaluate(() => localStorage.getItem("luka-intro-seen-v1")) };
  await q.context().close(); }
// Esc on the intro also counts as dismissed
{ const q = await page({ introSeen: false });
  await q.keyboard.press("Escape"); await q.waitForTimeout(300);
  out.introEsc = { shown: await q.locator(".luka-intro").count(), flag: await q.evaluate(() => localStorage.getItem("luka-intro-seen-v1")) };
  await q.context().close(); }
// Current mode: no intro, no shortcut
{ const q = await page({ btnStyle: "current", introSeen: false });
  out.currentNoIntro = await q.locator(".luka-intro").count();
  await q.keyboard.press("Meta+j"); await q.waitForTimeout(600);
  out.currentNoShortcut = await q.locator(".luka-alive").count() === 0;
  await q.context().close(); }

console.log(JSON.stringify(out, null, 2));
await b.close();
