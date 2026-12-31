// Luka brief 3 (window controls, New thread purple, report icon, clear filters, mode switch).
// Usage: node scripts/design-review/luka-brief-3.mjs <section> [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = `design-review/luka-brief-3/${SEC}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const open = async (path = "/dashboard") => {
  await p.goto(`${BASE}${path}`, { waitUntil: "load" });
  await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
  await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
};
const L = (s) => p.locator(`.luka-alive ${s}`);
const shot = async (n, clip) => { await p.screenshot({ path: `${OUT}/${n}.png`, clip: clip ?? await p.locator(".luka-alive").boundingBox() }); };
const box = async (s) => { const r = await L(s).first().boundingBox(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cy: r.y + r.height / 2 }; };
const css = (s, props) => L(s).first().evaluate((el, props) => Object.fromEntries(props.map((k) => [k, getComputedStyle(el)[k]])), props);
const away = () => p.mouse.move(900, 450);
const setDev = (patch) => p.evaluate((patch) => { const k = "luka-dev-v1"; sessionStorage.setItem(k, JSON.stringify({ ...JSON.parse(sessionStorage.getItem(k) || "{}"), ...patch })); }, patch);
const pinRail = async () => {
  if (!(await L(".la-rail.is-collapsed").count())) return;
  await L(".la-fly-mid").hover(); await p.waitForTimeout(500);
  await L(".la-fly-menu").click(); await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
};
const railClip = async (h = 420) => { const r = await L(".la-rail").boundingBox(); return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, h) }; };

if (SEC === "1") {
  for (const path of ["/dashboard", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"]) {
    await open(path); await pinRail();
    const k = path === "/dashboard" ? "dash" : "eng";
    const btns = await L(".la-winctl button").evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); const s = getComputedStyle(el.querySelector("svg")); return { label: el.getAttribute("aria-label"), x: r.x, w: r.width, h: r.height, cy: r.y + r.height / 2, radius: cs.borderRadius, color: cs.color, icon: [s.width, s.strokeWidth] }; }));
    const gaps = btns.slice(1).map((b2, i) => b2.x - (btns[i].x + btns[i].w));
    const rail = await css(".la-rail-top .la-filter-btn", ["width", "height", "borderRadius", "color"]);
    const client = await box(".la-bar-ctx .la-crumb-seg");
    await L(".la-winctl button").first().hover(); await p.waitForTimeout(200);
    const hover = await css(".la-winctl button", ["backgroundColor", "color"]);
    await L(".la-rail-top .la-filter-btn").hover(); await p.waitForTimeout(200);
    const railHover = await css(".la-rail-top .la-filter-btn", ["backgroundColor", "color"]);
    await away(); await p.waitForTimeout(200);
    await L(".la-winctl button").first().focus(); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab"); await p.waitForTimeout(150);
    const focus = await css(".la-winctl button", ["boxShadow"]);
    out[k] = { btns, gaps, rail, railHover, hover, focus, clientCy: client?.cy };
    const bar = await L(".la-bar").boundingBox();
    await shot(`${k}-topbar`, { x: bar.x, y: bar.y, width: bar.width, height: bar.height });
    await p.keyboard.press("Escape");
    await shot(`${k}-full`);
  }
}
if (SEC === "2") {
  for (const path of ["/dashboard", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"]) {
    await open(path); await pinRail();
    const k = path === "/dashboard" ? "dash" : "eng";
    const sel = ".la-new-c"; const props = ["backgroundColor", "color", "filter", "height", "borderRadius"];
    const icon = () => L(`${sel} svg`).first().evaluate((e) => getComputedStyle(e).color);
    out[k] = { rest: await css(sel, props), icon: await icon() };
    await shot(`${k}-1-rest`, await railClip(140));
    await L(sel).hover(); await p.waitForTimeout(250);
    out[k].hover = await css(sel, props); await shot(`${k}-2-hover`, await railClip(140));
    await p.mouse.down(); await p.waitForTimeout(150);
    out[k].pressed = await css(sel, props); await shot(`${k}-3-pressed`, await railClip(140));
    await p.mouse.move(900, 450); await p.mouse.up(); await p.waitForTimeout(200);
  }
}
if (SEC === "3") {
  await open("/dashboard");
  const t = L("textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
  await L(".la-msg-acts.is-luka").first().waitFor({ timeout: 15000 }); await p.waitForTimeout(800);
  for (const [v, name] of [["flag", "Flag"], ["message", "Message-alert"], ["circle", "Circle-alert"]]) {
    await p.locator(".luka-dev [role=radiogroup][aria-label='Report icon'] button", { hasText: name }).click(); await p.waitForTimeout(250);
    const row = L(".la-msg-acts.is-luka").last(); const btn = row.locator('[aria-label="Report a problem"]');
    await btn.hover(); await p.waitForTimeout(700);
    const tip = await p.locator(".la-tooltip").last().innerText().catch(() => null);
    const icon = await btn.locator("svg").evaluate((e) => ({ cls: e.getAttribute("class"), w: getComputedStyle(e).width, sw: getComputedStyle(e).strokeWidth, color: getComputedStyle(e).color }));
    const sib = await row.locator('[aria-label="Read aloud"] svg').evaluate((e) => ({ w: getComputedStyle(e).width, sw: getComputedStyle(e).strokeWidth }));
    out[v] = { tip, icon, sibling: sib, btn: await btn.evaluate((e) => [getComputedStyle(e).width, getComputedStyle(e).height]) };
    const r = await row.boundingBox();
    await shot(`${v}`, { x: r.x - 8, y: r.y - 8, width: 260, height: r.height + 52 });
    await away(); await p.waitForTimeout(300);
  }
  await L(".la-msg-acts.is-luka").last().locator('[aria-label="Report a problem"]').click(); await p.waitForTimeout(400);
  out.popover = await p.locator(".la-act-pop").getAttribute("aria-label");
  await shot("popover");
}
if (SEC === "4") {
  await open("/dashboard"); await pinRail();
  const fbtn = L(".la-rail-top .la-filter-btn");
  const menuItem = (t) => p.locator('[role="menuitem"]', { hasText: t });
  await fbtn.click(); await p.waitForTimeout(300);
  out.clearDisabledEmpty = await menuItem("Clear filters").getAttribute("data-disabled");
  await shot("0-menu-no-filters", await railClip(380)).catch(() => {});
  await p.screenshot({ path: `${OUT}/0-menu-no-filters.png`, clip: { x: 700, y: 50, width: 400, height: 320 } });
  await menuItem("Last 30 days").click(); await p.waitForTimeout(300);
  await fbtn.click(); await p.waitForTimeout(300);
  await menuItem("By client").hover(); await p.waitForTimeout(400);
  await p.locator('[role="menu"]').last().locator('[role="menuitem"]').first().click(); await p.waitForTimeout(400);
  out.active = { chips: await L(".la-rail-top .la-chipf").count(), dot: await L(".la-rail-top .la-filter-dot").count(), clearAll: await L(".la-rail-top .la-chips-clear").count(), clearAllCss: await css(".la-rail-top .la-chips-clear", ["fontSize", "color", "height"]) };
  await shot("1-filters-active", await railClip(260));
  await fbtn.click(); await p.waitForTimeout(300);
  out.clearEnabledActive = await menuItem("Clear filters").getAttribute("data-disabled");
  await p.screenshot({ path: `${OUT}/2-menu-with-filters.png`, clip: { x: 700, y: 50, width: 400, height: 320 } });
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  // Single chip ×
  await L(".la-rail-top .la-chipf button").first().click(); await p.waitForTimeout(300);
  out.afterOneX = { chips: await L(".la-rail-top .la-chipf").count(), clearAll: await L(".la-rail-top .la-chips-clear").count() };
  await L(".la-rail-top .la-chips-clear").click(); await p.waitForTimeout(500);
  out.cleared = { chips: await L(".la-rail-top .la-chipf").count(), row: await L(".la-rail-top .la-chips").count(), dot: await L(".la-rail-top .la-filter-dot").count(), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
  await away(); await p.waitForTimeout(200);
  await shot("3-cleared", await railClip(260));
  // Clear filters from the menu
  await fbtn.click(); await p.waitForTimeout(300); await menuItem("Last 7 days").click(); await p.waitForTimeout(300);
  await fbtn.click(); await p.waitForTimeout(300); await menuItem("Clear filters").click(); await p.waitForTimeout(400);
  out.menuClear = { chips: await L(".la-rail-top .la-chipf").count(), dot: await L(".la-rail-top .la-filter-dot").count() };
}
if (SEC === "5") {
  await open("/dashboard");
  const pick = async (m) => { await p.locator(".luka-dev [role=radiogroup][aria-label='Mode switch'] button", { hasText: m }).click(); await p.waitForTimeout(300); };
  // Collapsed rail: the current mode's icon only; click opens the rail
  if (!(await L(".la-rail.is-collapsed").count())) { await L(".la-panel-btn.is-on").click(); await p.waitForTimeout(500); }
  await away(); await p.waitForTimeout(400);
  out.collapsed = { modeIcons: await L(".la-fly .la-mode-one button").count(), label: await L(".la-fly .la-mode-one button").getAttribute("aria-label") };
  const strip = await L(".la-rail").boundingBox();
  await shot("5-collapsed", { x: strip.x, y: strip.y, width: 120, height: 300 });
  await L(".la-fly .la-mode-one button").click({ force: true }); await p.waitForTimeout(600); await away(); await p.waitForTimeout(300);
  out.collapsedClickOpens = !(await L(".la-rail.is-collapsed").count());
  for (const m of ["A", "B"]) {
    await pick(m);
    const row = await box(".la-rail-top .la-ptop-row"); const ctl = await box(m === "A" ? ".la-rail-top .la-seg2" : ".la-rail-top .la-mode-pick"); const nt = await box(".la-rail-top .la-new-c");
    const icons = await L(".la-rail-top .la-tools.is-icons button").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().right)));
    out[m] = { row, ctl, newThread: nt, gapCtlToNew: nt.x - (ctl.x + ctl.w), sameLine: Math.abs(ctl.cy - nt.cy) < 1, iconsRight: icons, railRight: Math.round((await L(".la-ptop.la-rail-top").boundingBox()).x + 291) };
    await shot(`${m === "A" ? 1 : 3}-${m}`, await railClip(240));
    if (m === "A") {
      for (const [i, n] of [[0, "threads"], [1, "workspace"]]) {
        await away(); await p.waitForTimeout(600); const bb = await L(".la-rail-top .la-seg2-btn").nth(i).boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 4 }); await p.waitForTimeout(900);
        out.A[`tip_${n}`] = await p.locator("[role=tooltip]").first().textContent({ timeout: 3000 }).catch(async () => ({ none: true, btns: await L(".la-rail-top .la-seg2-btn").count(), coll: await L(".la-rail.is-collapsed").count() }));
        await shot(`2-A-tooltip-${n}`, await railClip(240)); await away(); await p.waitForTimeout(300);
      }
    } else {
      out.B.label = await L(".la-rail-top .la-mode-pick").innerText();
      await L(".la-rail-top .la-mode-pick").click(); await p.waitForTimeout(400);
      out.B.items = await p.locator(".la-mode-menu [role=menuitem]").evaluateAll((els) => els.map((e) => ({ title: e.querySelector(".la-mode-item-title").textContent, def: e.querySelector(".la-mode-item-def").textContent, titleColor: getComputedStyle(e.querySelector(".la-mode-item-title")).color, defColor: getComputedStyle(e.querySelector(".la-mode-item-def")).color, check: !!e.querySelector("svg") })));
      await p.screenshot({ path: `${OUT}/4-B-menu-open.png`, clip: { x: (await L(".la-rail").boundingBox()).x, y: 50, width: 360, height: 300 } });
      await p.locator(".la-mode-menu [role=menuitem]").nth(1).hover(); await p.waitForTimeout(200);
      await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      out.B.focusBack = await p.evaluate(() => document.activeElement?.className);
    }
  }
  await pick("A");
}
console.log(JSON.stringify(out, null, 1));
await b.close();
