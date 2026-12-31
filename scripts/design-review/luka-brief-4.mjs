// Luka brief 4 (New thread icon, rail resize, right panel header, Details + Share, prompt row, save icon).
// Usage: node scripts/design-review/luka-brief-4.mjs <section> [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = `design-review/luka-brief-4/${SEC}`;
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

const pickMode = async (m) => { await p.locator(".luka-dev [role=radiogroup][aria-label='Mode switch'] button", { hasText: m }).click(); await p.waitForTimeout(300); };

if (SEC === "1") {
  await open("/dashboard"); await pinRail();
  for (const m of ["A", "B"]) {
    await pickMode(m);
    const nt = await box(".la-ptop.la-rail-top .la-new-c"); const ctl = await box(m === "A" ? ".la-ptop.la-rail-top .la-seg2" : ".la-ptop.la-rail-top .la-mode-pick"); const filt = await box(".la-ptop.la-rail-top .la-filter-btn");
    out[m] = { newThread: nt, toggle: ctl, filter: filt, rightEdgeDiff: (nt.x + nt.w) - (filt.x + filt.w), sameRow: Math.abs(nt.cy - ctl.cy) < 1, css: await css(".la-ptop.la-rail-top .la-new-c", ["backgroundColor", "color", "borderRadius", "width", "height"]), label: await L(".la-ptop.la-rail-top .la-new-c").getAttribute("aria-label"), text: await L(".la-ptop.la-rail-top .la-new-c").innerText() };
    await L(".la-ptop.la-rail-top .la-new-c").hover(); await p.waitForTimeout(800);
    out[m].tip = await p.locator("[role=tooltip]").first().textContent().catch(() => null);
    await shot(`${m}-hover`, await railClip(200)); await away(); await p.waitForTimeout(400);
  }
  await pickMode("A");
}
if (SEC === "2") {
  await open("/dashboard"); await pinRail(); await away();
  const div = ".la-rail-div";
  out.rest = { w: (await box(".la-rail")).w, handle: await css(div, ["cursor", "backgroundColor"]), top: (await box(".la-ptop.la-rail-top")).w };
  const h = await box(div);
  await p.mouse.move(h.x - 2, 400); await p.waitForTimeout(250);
  out.hover = await css(div, ["backgroundColor", "boxShadow"]);
  await shot("1-hover", await railClip(500));
  // Drag wider: 380
  await p.mouse.down(); await p.mouse.move(h.x + 100, 400, { steps: 6 }); await p.waitForTimeout(150);
  out.drag380 = (await box(".la-rail")).w; await p.mouse.move(h.x + 200, 400, { steps: 6 }); await p.waitForTimeout(150);
  out.dragMax = (await box(".la-rail")).w;
  await shot("2-dragging-max", { x: 700, y: 50, width: 600, height: 500 });
  await p.mouse.up(); await p.waitForTimeout(300); await away();
  out.afterMax = { w: (await box(".la-rail")).w, top: (await box(".la-ptop.la-rail-top")).w, newRight: (await box(".la-rail-top .la-new-c")).x + 32, filterRight: (await box(".la-rail-top .la-filter-btn")).x + 32 };
  await shot("3-wide", await railClip(500));
  // Double-click resets
  const h2 = await box(div); await p.mouse.dblclick(h2.x - 2, 400); await p.waitForTimeout(400); await away();
  out.afterDblClick = (await box(".la-rail")).w;
  // Drag under 200: red, release collapses
  const h3 = await box(div);
  await p.mouse.move(h3.x - 2, 400); await p.mouse.down(); await p.mouse.move(h3.x - 120, 400, { steps: 8 }); await p.waitForTimeout(200);
  out.atLimit = { w: (await box(".la-rail")).w, handle: await css(div, ["backgroundColor"]), cls: await L(".la-rail").getAttribute("class"), label: await L(div).getAttribute("aria-label") };
  await shot("4-dragging-red-limit", { x: 700, y: 50, width: 600, height: 500 });
  await p.mouse.up(); await p.waitForTimeout(600); await away(); await p.waitForTimeout(300);
  out.released = { collapsed: !!(await L(".la-rail.is-collapsed").count()), pinned: await p.evaluate(() => sessionStorage.getItem("luka-rail-pin") ?? Object.entries(sessionStorage).filter(([k]) => k.includes("pin"))) };
  await shot("5-collapsed", { x: 700, y: 50, width: 600, height: 500 });
  await pinRail(); out.reopenW = (await box(".la-rail")).w;
}
const openBankThread = async () => {
  await open("/dashboard"); await pinRail();
  await L(".la-rail").getByText("Bank Reconciliation: October 2026").first().click(); await p.waitForTimeout(1500); await away();
};
const openCard = async (name = "Bank statement") => { const c = L(".la-file-card").filter({ hasText: name }).first(); await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(900); };
const pane = () => p.evaluate(() => { const el = document.querySelector(".luka-alive .la-file-pane"); return el && { cls: el.className.replace("la-file-pane ", ""), w: Math.round(el.getBoundingClientRect().width) }; });
if (SEC === "3") {
  await openBankThread(); await L('[aria-label="Expand Luka"]').click(); await p.waitForTimeout(600); await openCard();
  out.open = await pane();
  out.headerButtons = await L(".la-file-pane").first().locator("button[aria-label]").evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.getAttribute("aria-label")));
  const hdr = await L(".la-file-pane").first().boundingBox();
  await shot("1-header", { x: hdr.x, y: hdr.y, width: hdr.width, height: 80 });
  await L('.la-doc-btn[aria-label="Collapse panel"]').hover(); await p.waitForTimeout(700);
  out.tip = await p.locator("[role=tooltip]").first().textContent().catch(() => null);
  await shot("2-collapse-hover", { x: hdr.x, y: hdr.y, width: hdr.width, height: 110 });
  await L('.la-doc-btn[aria-label="Collapse panel"]').click(); await p.waitForTimeout(600); await away();
  out.collapsed = await pane();
  await shot("3-collapsed-tab");
  await openCard(); out.reopenedByCard = await pane();
  // Drag-to-minimum still collapses to the tab
  const d = await L(".la-split-div").first().boundingBox();
  await p.mouse.move(d.x, d.y + 300); await p.mouse.down(); await p.mouse.move(d.x + 600, d.y + 300, { steps: 8 }); await p.waitForTimeout(150);
  out.dragLimit = await L(".la-split-div").first().getAttribute("class");
  await p.mouse.up(); await p.waitForTimeout(600); out.afterDragRelease = await pane();
  await shot("4-after-drag-collapse");
}
if (SEC === "4") {
  await openBankThread();
  const btns = await L(".la-bar-r button").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e.querySelector("svg")); return { label: e.getAttribute("aria-label"), x: r.x, w: r.width, h: r.height, cy: r.y + r.height / 2, icon: s.width, color: getComputedStyle(e).color }; }));
  const win = await L(".la-winctl button").first().boundingBox();
  out.bar = { btns, winFirstX: win.x, winCy: win.y + win.height / 2, gapToWin: win.x - (btns.at(-1).x + btns.at(-1).w), gapBetween: btns[1] && btns[1].x - (btns[0].x + btns[0].w) };
  const bar = await L(".la-bar").boundingBox();
  await shot("1-header", { x: bar.x, y: bar.y, width: bar.width, height: bar.height });
  for (const [lab, tip] of [["Share thread", "Share thread"], ["Details", "Details"]]) {
    await away(); await p.waitForTimeout(400);
    { const bb = await L(`.la-bar-r [aria-label="${lab}"]`).boundingBox(); await p.mouse.move(900, 600); await p.waitForTimeout(500); await p.mouse.move(bb.x + 16, bb.y + 16, { steps: 5 }); await p.waitForTimeout(1200); }
    out[`tip_${lab}`] = await p.locator("[role=tooltip]", { hasText: tip }).count();
    await shot(`0-tip-${lab.split(" ")[0].toLowerCase()}`, { x: bar.x + bar.width - 320, y: bar.y, width: 320, height: bar.height + 40 });
  }
  await away();
  // Details
  await L('.la-bar-r [aria-label="Details"]').click(); await p.waitForTimeout(700);
  out.details = { railCollapsed: !!(await L(".la-rail.is-collapsed").count()), chatW: (await box(".la-body > div")).w, files: await L(".la-details-files .la-details-file-name").allInnerTexts(), meta: await L(".la-details-files .la-details-file-meta").allInnerTexts(), info: await L(".la-details-group .la-details-list").innerText(), w: (await box(".la-details")).w };
  await shot("2-details");
  await L(".la-details-file").first().click(); await p.waitForTimeout(900);
  out.detailsClickOpens = await pane();
  await L('.la-bar-r [aria-label="Details"]').click(); await p.waitForTimeout(500); await L('.la-details [aria-label="Close details"]').click(); await p.waitForTimeout(600);
  out.afterCloseDetails = { railCollapsed: !!(await L(".la-rail.is-collapsed").count()), detailsOpen: await L(".la-details.is-open").count() };
  await shot("3-details-file-opened");
  // Share
  await L('.la-bar-r [aria-label="Share thread"]').click(); await p.waitForTimeout(500);
  await p.keyboard.type("gr"); await p.waitForTimeout(300);
  out.shareResults = await p.locator(".la-share-list.is-results .la-share-name").allInnerTexts();
  await p.screenshot({ path: `${OUT}/4-share-search.png`, clip: { x: 880, y: 50, width: 560, height: 480 } });
  await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  out.shareAccess = await p.locator(".la-share-list:not(.is-results) .la-share-row").allInnerTexts();
  await p.screenshot({ path: `${OUT}/5-share-popover.png`, clip: { x: 880, y: 50, width: 560, height: 480 } });
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  // Dev switch off hides Share
  await p.locator(".luka-dev [role=radiogroup][aria-label='Share'] button", { hasText: "Off" }).click(); await p.waitForTimeout(300);
  out.shareOff = await L('.la-bar-r [aria-label="Share thread"]').count();
  await p.locator(".luka-dev [role=radiogroup][aria-label='Share'] button", { hasText: "On" }).click(); await p.waitForTimeout(300);
  out.shareOn = await L('.la-bar-r [aria-label="Share thread"]').count();
}
if (SEC === "5") {
  await openBankThread();
  const zone = L(".la-msg-zone").filter({ hasText: "Draft the reconciliation workpaper" }).first();
  await zone.scrollIntoViewIfNeeded(); await away(); await p.waitForTimeout(400);
  const row = zone.locator(".la-msg-acts.is-user");
  const op = () => row.evaluate((e) => getComputedStyle(e).opacity);
  out.rest = await op();
  const bub = await zone.locator(".la-msg-u").boundingBox(); const edit = await row.locator('[aria-label="Edit"]').boundingBox();
  // Bubble -> straight down through the gap -> left along the row to Edit
  await p.mouse.move(bub.x + bub.width / 2, bub.y + bub.height / 2, { steps: 4 }); await p.waitForTimeout(250);
  const samples = [];
  const path = [[edit.x + edit.width / 2, bub.y + bub.height + 4], [edit.x + edit.width / 2, edit.y - 2], [edit.x + edit.width / 2, edit.y + edit.height / 2]];
  for (const [x, y] of path) { await p.mouse.move(x, y, { steps: 6 }); await p.waitForTimeout(120); samples.push(await op()); }
  out.alongPath = samples;
  await p.waitForTimeout(400);
  out.onEdit = { opacity: await op(), hit: await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.getAttribute("aria-label"), [edit.x + edit.width / 2, edit.y + edit.height / 2]) };
  await shot("1-pointer-on-edit", { x: bub.x - 220, y: bub.y - 30, width: bub.width + 260, height: bub.height + 110 });
  // Leave the zone: still visible at 150ms, hidden after 300ms
  await p.mouse.move(bub.x - 200, edit.y + 60); await p.waitForTimeout(150); out.leave150 = await op();
  await p.waitForTimeout(500); out.leave650 = await op();
  // Come back within 300ms cancels the hide
  await p.mouse.move(edit.x + 4, edit.y + 4); await p.waitForTimeout(200);
  await p.mouse.move(bub.x - 200, edit.y + 60); await p.waitForTimeout(150);
  await p.mouse.move(bub.x + 10, bub.y + 10); await p.waitForTimeout(500); out.cameBack = await op();
  // Time stays reachable
  const t = await row.locator("time").boundingBox().catch(() => null);
  out.timeHit = t && await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [t.x + t.width / 2, t.y + t.height / 2]);
  // Keyboard focus shows the row
  await away(); await p.waitForTimeout(700); out.away = await op();
  await row.locator("button").first().focus(); await p.waitForTimeout(250); out.keyboardFocus = await op();
  await p.keyboard.press("Tab"); await p.waitForTimeout(200); out.tabToSave = { opacity: await op(), focused: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
  await shot("2-keyboard-focus", { x: bub.x - 220, y: bub.y - 30, width: bub.width + 260, height: bub.height + 110 });
  // The editor still opens at full width, and the row stays visible while editing
  await row.locator('[aria-label="Edit"]').click(); await p.waitForTimeout(400); await away(); await p.waitForTimeout(500);
  out.editing = { editorW: (await L(".la-msg-edit").first().boundingBox()).width, rowOpacity: await L(".la-msg-zone.is-editing .la-msg-acts.is-user").evaluate((e) => getComputedStyle(e).opacity) };
  await shot("3-editing");
  await p.keyboard.press("Escape");
}
if (SEC === "6") {
  await p.goto(`${BASE}/dashboard`); await p.evaluate(() => localStorage.removeItem("luka-saved-prompts"));
  await openBankThread();
  const zone = L(".la-msg-zone").filter({ hasText: "Draft the reconciliation workpaper" }).first();
  await zone.scrollIntoViewIfNeeded();
  const row = zone.locator(".la-msg-acts.is-user"); const btn = row.locator('[aria-label="Save prompt"]');
  const bub = await zone.locator(".la-msg-u").boundingBox();
  await p.mouse.move(bub.x + 20, bub.y + 10, { steps: 3 }); await p.waitForTimeout(300);
  const bb = await btn.boundingBox(); await p.mouse.move(bb.x + 14, bb.y + 14, { steps: 4 }); await p.waitForTimeout(1000);
  out.row = { cls: await btn.locator("svg").getAttribute("class"), size: await btn.locator("svg").evaluate((e) => [getComputedStyle(e).width, getComputedStyle(e).strokeWidth]), tip: await p.locator("[role=tooltip]", { hasText: "Save prompt" }).count() };
  const clip = { x: bub.x - 220, y: bub.y - 30, width: bub.width + 260, height: bub.height + 110 };
  await shot("1-save-hover", clip);
  await btn.click(); await p.waitForTimeout(400);
  const saved = row.locator('[aria-label="Saved"]');
  out.saved = { cls: await saved.locator("svg").getAttribute("class"), disabled: await saved.isDisabled(), opacity: await saved.evaluate((e) => getComputedStyle(e).opacity), stored: await p.evaluate(() => localStorage.getItem("luka-saved-prompts")) };
  await shot("2-saved", clip);
  // The composer's icon after Enhance, for comparison
  const t = L("textarea").last(); await t.click(); await t.fill("reconcile bank october and list the outstanding items for the auditor with amounts and dates please");
  await L('[aria-label="Enhance your prompt with Luka"], .lc [aria-label^="Enhance"]').first().click().catch(() => {}); await p.waitForTimeout(2500);
  const cs = L('.lc [aria-label="Save prompt"]').first();
  out.composer = (await cs.count()) ? { cls: await cs.locator("svg").getAttribute("class"), size: await cs.locator("svg").evaluate((e) => [getComputedStyle(e).width, getComputedStyle(e).strokeWidth]) } : "not shown";
  const comp = await L(".la-composer-wrap").first().boundingBox();
  await shot("3-composer-enhance", { x: comp.x - 10, y: comp.y - 200, width: comp.width + 20, height: comp.height + 220 });
}
console.log(JSON.stringify(out, null, 1));
await b.close();
