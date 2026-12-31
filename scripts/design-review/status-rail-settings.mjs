// Run status, rail (collapsed / hover-expanded) and Settings-inside-Luka review shots.
// Usage: node scripts/design-review/status-rail-settings.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/status-rail-settings";
mkdirSync(OUT, { recursive: true });
const ENG = `${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`;
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const out = { status: {}, rail: {}, settings: {}, errors: [] };
const page = async (url = ENG) => {
  const p = await ctx.newPage();
  p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(url, { waitUntil: "load" });
  if (!url.endsWith("/luka")) { await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); }
  await p.locator(".luka-alive").waitFor({ timeout: 60000 });
  await p.waitForTimeout(1200);
  return p;
};
const shotAround = async (p, loc, name, pad = { x: 24, y: 16, w: 520 }) => {
  await loc.evaluate((el) => el.scrollIntoView({ block: "center" })); await p.waitForTimeout(150);
  const r = await loc.boundingBox();
  await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: r.x - pad.x, y: r.y - pad.y, width: pad.w, height: r.height + pad.y * 2 } });
};
const send = async (p, text) => { const t = p.locator(".luka-alive textarea").first(); await t.fill(text); await t.press("Enter"); };

// ── 1. Run status ──
{
  const p = await page();
  await send(p, "Reconcile the bank account for Dec 2025");
  const st = p.locator(".la-status.is-working");
  await st.waitFor(); await p.waitForTimeout(700);
  await shotAround(p, st, "status-1-working-collapsed");
  out.status.working = await st.evaluate((el) => {
    const orb = el.querySelector(".la-status-orb"); const cs = getComputedStyle(el);
    return { text: el.querySelector(".la-status-line").innerText.replace(/\s+/g, " "), orb: `${orb.offsetWidth}x${orb.offsetHeight}`, orbAnim: getComputedStyle(orb).animationName + " " + getComputedStyle(orb).animationDuration, bg: cs.backgroundColor, border: cs.borderTopWidth };
  });
  await st.locator(".la-status-line").click(); await p.waitForTimeout(450);
  await shotAround(p, st, "status-2-working-expanded");
  out.status.steps = await st.evaluate((el) => [...el.querySelectorAll(".la-status-step")].map((s) => `${s.className.replace("la-status-step ", "")} | ${getComputedStyle(s).color} | ${s.querySelector(".la-status-txt").innerText}`));
  out.status.listBox = await st.evaluate((el) => { const l = getComputedStyle(el.querySelector(".la-status-steps")); return { bg: l.backgroundColor, border: l.borderTopWidth, padLeft: l.paddingLeft }; });
  out.status.chevron = await st.evaluate((el) => getComputedStyle(el.querySelector(".la-status-chev")).transform);
  const done = p.locator(".la-status.is-done").last();
  await done.waitFor({ timeout: 8000 }); await p.waitForTimeout(400);
  out.status.doneCollapsed = await done.evaluate((el) => ({ text: el.querySelector(".la-status-line").innerText.replace(/\s+/g, " "), open: el.classList.contains("is-open"), orbAnim: getComputedStyle(el.querySelector(".la-status-orb")).animationName }));
  await shotAround(p, done, "status-3-done-collapsed");
  await done.locator(".la-status-line").click(); await p.waitForTimeout(300);
  await shotAround(p, done, "status-4-done-reopened");
  await send(p, "Review the draft financial statements");
  await p.locator(".la-status.is-working").waitFor(); await p.waitForTimeout(1100);
  await p.locator('.luka-alive [aria-label="Stop"]').click(); await p.waitForTimeout(300);
  const stopped = p.locator(".la-status.is-stopped").last();
  await stopped.locator(".la-status-line").click(); await p.waitForTimeout(300);
  await shotAround(p, stopped, "status-5-stopped");
  out.status.stopped = await stopped.evaluate((el) => [el.querySelector(".la-status-line").innerText.replace(/\s+/g, " "), ...[...el.querySelectorAll(".la-status-step")].map((s) => `${s.className.replace("la-status-step ", "")} icon=${!!s.querySelector("svg")} ${getComputedStyle(s).color}`)]);
  await p.close();
}
// Reduced motion: no pulse, shimmer or spin
{
  await ctx.close().catch(() => {});
}
const rctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
{
  const p = await rctx.newPage();
  await p.goto(ENG, { waitUntil: "load" }); await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1200);
  const t = p.locator(".luka-alive textarea").first(); await t.fill("Reconcile the bank account"); await t.press("Enter");
  const st = p.locator(".la-status.is-working"); await st.waitFor(); await st.locator(".la-status-line").click(); await p.waitForTimeout(800);
  out.status.reducedMotion = await st.evaluate((el) => ({
    orb: getComputedStyle(el.querySelector(".la-status-orb")).animationName,
    shimmer: getComputedStyle(el.querySelector(".la-status-label"), "::after").animationName,
    spin: getComputedStyle(el.querySelector(".la-spin")).animationName,
  }));
  await p.close(); await rctx.close();
}
const ctx2 = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page2 = async (url = ENG) => {
  const p = await ctx2.newPage();
  p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(url, { waitUntil: "load" });
  if (!url.endsWith("/luka")) await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
  await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1200);
  return p;
};
// ── 2. Rail ──
{
  const p = await page2();
  const railRows = () => p.evaluate(() => [...document.querySelectorAll(".la-rail :is(.la-nav-row, .la-fly-row, .la-foot-btn, .la-strip-btn)")].filter((e) => e.getBoundingClientRect().width && getComputedStyle(e).visibility !== "hidden").map((e) => { const r = e.getBoundingClientRect(); const bg = e.classList.contains("la-nav-row") ? getComputedStyle(e, "::before") : getComputedStyle(e); return `${e.getAttribute("aria-label")} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} tile=${bg.width}x${bg.height} r=${bg.borderRadius} bg=${bg.backgroundColor}`; }));
  out.rail.pinned = await railRows();
  const rail = async () => p.locator(".luka-alive .la-rail").boundingBox();
  let r = await rail();
  await p.screenshot({ path: `${OUT}/rail-1-pinned.png`, clip: { x: r.x, y: r.y, width: 300, height: r.height } });
  await p.locator('.luka-alive [aria-label="Collapse menu"]').click(); await p.mouse.move(1300, 500); await p.waitForTimeout(700);
  r = await rail();
  out.rail.collapsed = await railRows();
  await p.screenshot({ path: `${OUT}/rail-2-collapsed-top.png`, clip: { x: r.x, y: r.y, width: 300, height: 340 } });
  await p.screenshot({ path: `${OUT}/rail-3-collapsed-foot.png`, clip: { x: r.x, y: r.y + r.height - 130, width: 300, height: 130 } });
  // Hover-expanded: the strip opens on hover over its icons
  await p.mouse.move(r.x + 30, r.y + 180, { steps: 4 }); await p.mouse.move(r.x + 31, r.y + 183, { steps: 2 });
  await p.waitForTimeout(160); await p.screenshot({ path: `${OUT}/rail-4-opening-80ms.png`, clip: { x: r.x, y: r.y, width: 300, height: 340 } });
  await p.waitForTimeout(800);
  out.rail.expanded = await railRows();
  await p.screenshot({ path: `${OUT}/rail-5-expanded-top.png`, clip: { x: r.x, y: r.y, width: 300, height: 340 } });
  await p.screenshot({ path: `${OUT}/rail-6-expanded-foot.png`, clip: { x: r.x, y: r.y + r.height - 130, width: 300, height: 130 } });
  // Hover on Workspace while expanded
  const ws = p.locator('.la-fly .la-nav-row[aria-label="Workspace"]'); const wb = await ws.boundingBox();
  await p.mouse.move(wb.x + 100, wb.y + 20); await p.waitForTimeout(250);
  await p.screenshot({ path: `${OUT}/rail-7-expanded-hover-workspace.png`, clip: { x: r.x, y: r.y, width: 300, height: 340 } });
  await p.close();
}
// ── 3. Settings inside Luka ──
const settings = async (p, name) => {
  const opener = p.locator('.luka-alive [aria-label="Settings"]').first();
  await opener.click(); await p.waitForTimeout(500);
  const m = await p.evaluate(() => {
    const luka = document.querySelector(".luka-alive").getBoundingClientRect();
    const dlg = document.querySelector('[role="dialog"]').getBoundingClientRect();
    const ov = [...document.querySelectorAll("[data-state=open]")].find((e) => e.className.includes?.("bg-black"));
    const o = ov.getBoundingClientRect();
    const R = (x) => `${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}x${Math.round(x.height)}`;
    return { luka: R(luka), dialog: R(dlg), overlay: R(o), overlayBg: getComputedStyle(ov).backgroundColor, fullscreen: document.querySelector(".luka-alive").getBoundingClientRect().width };
  });
  await p.screenshot({ path: `${OUT}/${name}.png` });
  // Tabs keep the height
  const hs = [];
  for (const t of ["Usage", "Help", "General"]) { await p.getByRole("tab", { name: t }).click(); await p.waitForTimeout(250); hs.push(Math.round((await p.locator('[role="dialog"]').boundingBox()).height)); }
  m.heightsAcrossTabs = hs;
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  m.escCloses = !(await p.locator('[role="dialog"]').count());
  m.focusAfterEsc = await p.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  // Backdrop click closes
  await opener.click(); await p.waitForTimeout(500);
  const d = await p.locator('[role="dialog"]').boundingBox();
  await p.mouse.click(d.x + d.width / 2, d.y + d.height + 20); await p.waitForTimeout(400);
  m.backdropCloses = !(await p.locator('[role="dialog"]').count());
  out.settings[name] = m;
};
{
  const p = await page2(`${BASE}/dashboard`);
  await settings(p, "settings-1-half");
  await p.locator('.luka-alive [aria-label="Expand Luka"]').click(); await p.waitForTimeout(700);
  await settings(p, "settings-2-full");
  await p.close();
  const q = await page2(`${BASE}/luka`);
  await settings(q, "settings-3-popped-out");
  await q.close();
}
console.log(JSON.stringify(out, null, 1));
await b.close();
