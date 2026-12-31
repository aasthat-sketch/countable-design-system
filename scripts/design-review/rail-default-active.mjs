// Left panel: collapsed by default, hover to open, pin remembered; active-chat highlight.
// Usage: node scripts/design-review/rail-default-active.mjs [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = process.argv[3] || "design-review/rail-default-active";
mkdirSync(OUT, { recursive: true });
const DASH = `${BASE}/dashboard`;
const ENG = `${BASE}/engagements/COM-PSP-Dec312023/checklist/co-ca`;
const b = await chromium.launch({ channel: "chrome" });
const out = { dash: {}, eng: {}, reduced: {}, errors: [] };

const openLuka = async (p) => {
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
  await p.locator(".luka-alive").waitFor({ timeout: 60000 });
  await p.waitForTimeout(900);
};
const closeLuka = async (p) => { await p.locator('.luka-alive .la-winctl [aria-label="Close Luka"]').click(); await p.waitForTimeout(500); };
const lukaShot = async (p, name) => {
  const r = await p.locator(".luka-alive").boundingBox();
  await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: r.x, y: r.y, width: Math.min(r.width, 760), height: r.height } });
};
const state = (p) => p.evaluate(() => {
  const rail = document.querySelector(".luka-alive .la-rail");
  const fly = document.querySelector(".luka-alive .la-fly");
  const main = document.querySelector(".luka-alive .la-main");
  return {
    collapsed: rail?.classList.contains("is-collapsed"),
    peek: !!fly?.classList.contains("is-open"),
    flyW: fly ? Math.round(fly.getBoundingClientRect().width) : null,
    railW: rail ? Math.round(rail.getBoundingClientRect().width) : null,
    mainX: Math.round(main.getBoundingClientRect().x),
    pinnedStore: sessionStorage.getItem("luka-rail-pinned"),
  };
});
const rowInfo = (p) => p.evaluate(() => {
  const rows = [...document.querySelectorAll(".luka-alive .luka-thread-item")].filter((r) => r.offsetParent);
  const act = rows.filter((r) => r.classList.contains("is-active"));
  const sec = (el) => { let n = el; while ((n = n.previousElementSibling)) if (n.classList.contains("la-sec")) return n.dataset.sec; return null; };
  const st = (el) => { if (!el) return null; const cs = getComputedStyle(el); const sv = el.querySelector("svg.lucide"); const tx = el.querySelector("span.truncate") || el;
    return { bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, color: getComputedStyle(tx).color, weight: getComputedStyle(tx).fontWeight, icon: sv && getComputedStyle(sv).color }; };
  return { activeCount: act.length, activeSection: act[0] ? sec(act[0]) : null, activeName: act[0]?.innerText.split("\n")[0], active: st(act[0]) };
});

async function run(url, key, shots) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(url, { waitUntil: "load" });
  const o = out[key];
  await openLuka(p);
  o.opened = await state(p);
  o.openedThreadsOn = await p.locator(".luka-alive .la-fly .la-nav-row.is-on, .luka-alive .la-fly .la-mode-btn.is-on").count();
  o.openedVisibleActiveRows = await p.evaluate(() => [...document.querySelectorAll(".luka-alive .luka-thread-item.is-active")].filter((r) => getComputedStyle(r.closest(".la-fly-list") || r).visibility === "visible" && getComputedStyle(r.closest(".la-fly-list") || r).opacity !== "0").length);
  await lukaShot(p, `${key}-1-opened-collapsed`);

  // Hover anywhere on the rail (the Workspace row) → 150ms intent, over the chat
  const ws = p.locator(".luka-alive .la-fly .la-nav-row").nth(1);
  const wb = await ws.boundingBox();
  await p.mouse.move(wb.x + 16, wb.y + 20);
  await p.waitForTimeout(90); o.hover90 = (await state(p)).peek;
  await p.waitForTimeout(500); o.hoverOpen = await state(p);
  if (shots) await lukaShot(p, `${key}-2-hover-expanded`);
  await p.mouse.move(1300, 450);
  await p.waitForTimeout(200); o.leave200 = (await state(p)).peek;
  await p.waitForTimeout(350); o.leave550 = (await state(p)).peek;

  // Keyboard: the toggle opens and closes; focus inside keeps it open
  const tog = p.locator(".luka-alive .la-fly-menu");
  await tog.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  o.kbOpen = { peek: (await state(p)).peek, expanded: await tog.getAttribute("aria-expanded"), label: await tog.getAttribute("aria-label") };
  await p.keyboard.press("Tab"); await p.waitForTimeout(100);
  await p.mouse.move(wb.x + 16, wb.y + 20); await p.mouse.move(1300, 450); await p.waitForTimeout(600);
  o.kbFocusKeepsOpen = (await state(p)).peek;
  await tog.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  o.kbClosed = { peek: (await state(p)).peek, expanded: await tog.getAttribute("aria-expanded") };
  await p.evaluate(() => document.activeElement?.blur());

  // Pin
  await p.mouse.move(wb.x + 16, wb.y + 24); await p.mouse.move(wb.x + 18, wb.y + 20);
  await p.locator(".luka-alive .la-fly.is-open").waitFor(); await p.waitForTimeout(400);
  await p.locator(".luka-alive .la-fly-pin").click(); await p.waitForTimeout(450);
  o.pinned = await state(p);
  if (shots) await lukaShot(p, `${key}-3-pinned`);
  await p.mouse.move(1300, 450);

  // Active chat in Pinned
  const pinnedRows = p.locator('.luka-alive .la-sec[data-sec="pinned"] ~ .luka-thread-item');
  o.hasPinned = await pinnedRows.count() > 0;
  if (o.hasPinned) {
    await pinnedRows.first().click(); await p.waitForTimeout(500);
    o.activePinned = await rowInfo(p);
    if (shots) await lukaShot(p, `${key}-4-active-pinned`);
  }
  // Active chat in Recents
  const rec = p.locator('.luka-alive .la-sec[data-sec="recents"] ~ .luka-thread-item');
  const nRec = await rec.count(); o.recentsCount = nRec;
  await rec.nth(nRec > 1 ? 1 : 0).click(); await p.waitForTimeout(500);
  o.activeRecents = await rowInfo(p);
  await p.mouse.move(1300, 450); await p.waitForTimeout(200);
  if (shots) await lukaShot(p, `${key}-5-active-recents`);
  if (nRec > 2) {
    const next = rec.nth(2);
    await next.hover(); await p.waitForTimeout(250);
    o.hoverNeighbour = await next.evaluate((el) => getComputedStyle(el).backgroundColor);
    if (shots) await lukaShot(p, `${key}-6-hover-next-to-active`);
  }
  // New thread with nothing sent clears it
  await p.locator('.luka-alive .la-rail [aria-label="New thread"]').first().click(); await p.waitForTimeout(300);
  o.afterNewThread = (await rowInfo(p)).activeCount;

  // Pin remembered across close and reopen; unpin returns to collapsed and is remembered
  await closeLuka(p); await openLuka(p);
  o.reopenPinned = await state(p);
  await p.locator('.luka-alive [aria-label="Collapse menu"]').click(); await p.waitForTimeout(400);
  o.unpinned = await state(p);
  await closeLuka(p); await openLuka(p);
  o.reopenUnpinned = await state(p);
  await ctx.close();
}

await run(DASH, "dash", true);
await run(ENG, "eng", true);

// Reduced motion: instant
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.goto(DASH, { waitUntil: "load" }); await openLuka(p);
  out.reduced = await p.evaluate(() => { const f = getComputedStyle(document.querySelector(".luka-alive .la-fly")); const l = getComputedStyle(document.querySelector(".luka-alive .la-fly .la-fly-label"));
    return { fly: f.transitionDuration, label: l.transitionDuration }; });
  await ctx.close();
}
await b.close();
console.log(JSON.stringify(out, null, 1));
