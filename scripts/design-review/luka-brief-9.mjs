// Luka brief 9: rail sections (headings, collapse, filters) and the search dialog in Luka colours.
// Usage: node scripts/design-review/luka-brief-9.mjs <section 1-5> [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = "design-review/luka-brief-9";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [] };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const away = () => p.mouse.move(1300, 120);
const rect = async (loc) => { const r = await loc.boundingBox(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
if (await L(".la-rail.is-collapsed").count()) {
  await L(".la-fly-mid").hover(); await p.waitForTimeout(500);
  await L(".la-fly-menu").click(); await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
}
const rail = await rect(L(".la-rail"));
const railShot = (name, h = 640) => p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: rail.x, y: rail.y, width: rail.w, height: h } });
const head = (sec) => L(`.la-rail [data-sec="${sec}"]`);
// Heading metrics: font, colour, space above (from the previous row) and to the first row
const metrics = () => p.evaluate(() => {
  const r = {};
  for (const sec of ["pinned", "recents"]) {
    const h = document.querySelector(`.luka-alive .la-rail [data-sec="${sec}"]`);
    if (!h) continue;
    const label = h.querySelector(".la-sec-btn") || h;
    const cs = getComputedStyle(label);
    const hb = h.getBoundingClientRect();
    // The heading text's own box (not the padded row)
    const tn = [...label.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || label.querySelector(".la-sec-txt")?.firstChild;
    const rg = document.createRange(); rg.selectNodeContents(tn); const tb = rg.getBoundingClientRect();
    let prev = h.previousElementSibling; while (prev && !prev.getBoundingClientRect().height) prev = prev.previousElementSibling;
    let next = h.nextElementSibling; while (next && !next.classList.contains("luka-thread-item") && !next.querySelector?.(".luka-thread-item")) next = next.nextElementSibling;
    const nb = next?.querySelector?.(".luka-thread-item")?.getBoundingClientRect() || next?.getBoundingClientRect();
    r[sec] = {
      font: `${cs.fontSize}/${cs.fontWeight} ${cs.color}`,
      icon: h.querySelectorAll(":scope > svg").length,
      above: prev ? Math.round(tb.top - prev.getBoundingClientRect().bottom) : null,
      toRow: nb ? Math.round(nb.top - tb.bottom) : null,
      rowH: nb ? Math.round(nb.height) : null,
      rowFont: next ? getComputedStyle(next.querySelector?.(".truncate") || next).fontSize : null,
      hb: Math.round(hb.height),
    };
  }
  return r;
});

if (SEC === "1") {
  out.metrics = await metrics();
  await railShot("1-sections-open");
}
const rowsAfter = (sec) => p.evaluate((sec) => { const h = document.querySelector(`.luka-alive .la-rail [data-sec="${sec}"]`); let n = h?.nextElementSibling, c = 0; while (n && !n.classList.contains("la-sec")) { if (n.classList.contains("luka-thread-item")) c++; n = n.nextElementSibling; } return c; }, sec);
const chev = (sec) => head(sec).locator(".la-sec-chev").evaluate((e) => getComputedStyle(e).transform);
if (SEC === "2") {
  const btn = head("pinned").locator(".la-sec-btn");
  out.open = { expanded: await btn.getAttribute("aria-expanded"), rows: await rowsAfter("pinned"), chev: await chev("pinned"), color: await btn.evaluate((e) => getComputedStyle(e).color) };
  await btn.hover(); await p.waitForTimeout(200);
  out.hoverColor = await btn.evaluate((e) => getComputedStyle(e).color);
  await btn.click(); await p.waitForTimeout(400); await away(); await p.waitForTimeout(200);
  out.closed = { expanded: await btn.getAttribute("aria-expanded"), rows: await rowsAfter("pinned"), chev: await chev("pinned"), recentsRows: await rowsAfter("recents") };
  out.metrics = await metrics();
  await railShot("2-pinned-collapsed");
  // Remembered for the session
  await p.reload({ waitUntil: "load" }); await p.locator(".luka-hdr-btn").click({ timeout: 60000 }); await p.waitForTimeout(1500);
  if (await L(".la-rail.is-collapsed").count()) { await L(".la-fly-mid").hover(); await p.waitForTimeout(500); await L(".la-fly-menu").click(); await p.waitForTimeout(500); }
  out.afterReload = await head("pinned").locator(".la-sec-btn").getAttribute("aria-expanded");
  // Keyboard: Enter and Space toggle
  const b2 = head("pinned").locator(".la-sec-btn");
  await b2.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  out.enter = await b2.getAttribute("aria-expanded");
  await p.keyboard.press("Space"); await p.waitForTimeout(300);
  out.space = await b2.getAttribute("aria-expanded");
  // Recents collapsed: Show more goes too
  const r = head("recents").locator(".la-sec-btn");
  await r.click(); await p.waitForTimeout(300);
  out.recentsClosed = { rows: await rowsAfter("recents"), showMore: await L(".la-rail .la-show-more").count() };
  await r.click(); await p.waitForTimeout(300);
  out.recentsReopen = { rows: await rowsAfter("recents"), showMore: await L(".la-rail .la-show-more").count() };
}
const opacity = (sec) => head(sec).locator(".la-filter-btn").evaluate((e) => getComputedStyle(e).opacity);
const names = (sec) => p.evaluate((sec) => { const h = document.querySelector(`.luka-alive .la-rail [data-sec="${sec}"]`); const o = []; let n = h?.nextElementSibling; while (n && !n.classList.contains("la-sec")) { if (n.classList.contains("luka-thread-item")) o.push(n.textContent.trim().slice(0, 28)); n = n.nextElementSibling; } return o; }, sec);
if (SEC === "3") {
  await away(); await p.waitForTimeout(300);
  out.rest = { pinned: await opacity("pinned"), recents: await opacity("recents") };
  await railShot("1-sections-open");
  await head("pinned").hover(); await p.waitForTimeout(300);
  out.hoverPinned = { pinned: await opacity("pinned"), recents: await opacity("recents") };
  // Composite: both heading rows hovered isn't possible, so shoot each
  const pr = await rect(head("pinned")); const rr = await rect(head("recents"));
  await p.screenshot({ path: `${OUT}/3a-filter-icon-pinned-hover.png`, clip: { x: rail.x, y: pr.y - 8, width: rail.w, height: pr.h + 16 } });
  await head("recents").hover(); await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/3b-filter-icon-recents-hover.png`, clip: { x: rail.x, y: rr.y - 8, width: rail.w, height: rr.h + 16 } });
  // Pinned: sort by Name ascending → only Pinned reorders; dot keeps its icon visible
  out.pinnedBefore = await names("pinned"); out.recentsBefore = await names("recents");
  const pbtn = head("pinned").locator(".la-filter-btn");
  await head("pinned").hover(); await pbtn.click(); await p.waitForTimeout(400);
  const menu = p.locator(".la-menu").first();
  const m = await rect(menu); const pb = await rect(pbtn);
  out.pinnedMenu = { items: await menu.locator("[role=menuitem]").allInnerTexts(), gapFromRail: m.x - (rail.x + rail.w), topVsBtn: m.y - pb.y + 9 };
  await menu.locator("[role=menuitem]", { hasText: "Sort by" }).hover(); await p.waitForTimeout(400);
  const sub = p.locator(".la-menu").nth(1);
  // Name, descending (the default direction): Pinned is alphabetical already, so this shows the reorder
  await sub.locator("[role=menuitem]", { hasText: "Name" }).click(); await p.waitForTimeout(150);
  await p.keyboard.press("Escape"); await p.keyboard.press("Escape"); await p.waitForTimeout(300); await away(); await p.waitForTimeout(300);
  out.pinnedSorted = await names("pinned"); out.recentsUnchanged = (await names("recents")).join() === out.recentsBefore.join();
  out.afterSort = { pinnedOpacity: await opacity("pinned"), dot: await pbtn.locator(".la-filter-dot").count(), recentsOpacity: await opacity("recents") };
  // Recents: Last 7 days + a client → chips under Recents only
  const rbtn = head("recents").locator(".la-filter-btn");
  await head("recents").hover(); await rbtn.click(); await p.waitForTimeout(300);
  await p.locator(".la-menu [role=menuitem]", { hasText: "Last 30 days" }).click(); await p.waitForTimeout(300);
  await head("recents").hover(); await rbtn.click(); await p.waitForTimeout(300);
  await p.locator(".la-menu [role=menuitem]", { hasText: "By client" }).hover(); await p.waitForTimeout(400);
  out.recentsClients = await p.locator(".la-menu").nth(1).locator("[role=menuitem]").allInnerTexts();
  await p.locator(".la-menu").nth(1).locator("[role=menuitem]").first().click(); await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
  out.chips = { recents: await L('.la-rail [data-sec="recents"] + .la-sec-find').innerText().catch(() => ""), pinned: await L('.la-rail [data-sec="pinned"] + .la-sec-find').count() };
  out.recentsFiltered = await names("recents");
  out.pinnedStill = await names("pinned");
  out.metrics = await metrics();
  await railShot("4-recents-filtered");
  // Remove one chip, then Clear all
  await L(".la-rail .la-sec-find .la-chipf button").first().click(); await p.waitForTimeout(400);
  out.afterRemove = await L(".la-rail .la-sec-find").innerText().catch(() => "");
  await L(".la-rail .la-sec-find .la-chips-clear").click(); await p.waitForTimeout(500);
  out.afterClearAll = { chips: await L(".la-rail .la-sec-find").count(), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
}
const dlg = p.locator(".la-srch");
const openSearch = async () => { await p.keyboard.press("Meta+k"); await dlg.waitFor(); await p.waitForTimeout(400); };
const dShot = async (name) => { const r = await rect(dlg); await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: r.x - 12, y: r.y - 12, width: r.w + 24, height: r.h + 24 } }); };
const css = (loc, props) => loc.evaluate((e, props) => Object.fromEntries(props.map((k) => [k, getComputedStyle(e)[k]])), props);
if (SEC === "4") {
  await openSearch();
  out.field = { rest: await css(dlg.locator(".la-srch-field"), ["borderColor", "borderRadius", "height"]) };
  await p.keyboard.type("bank"); await p.waitForTimeout(300);
  out.field.focus = await css(dlg.locator(".la-srch-field"), ["borderColor"]);
  out.tabs = { track: await css(dlg.locator("[role=tablist]"), ["backgroundColor"]), active: await css(dlg.locator("[role=tab][data-state=active]"), ["backgroundColor", "color"]) };
  out.hit = await css(dlg.locator(".la-srch-hit").first(), ["fontWeight", "color", "backgroundColor"]);
  out.ctx = await css(dlg.locator(".la-srch-ctx").first(), ["color"]);
  out.groups = await dlg.locator(".la-menu-label").allInnerTexts();
  await p.mouse.move(10, 10);
  await dShot("5-search-all-groups");
  const rows = dlg.locator(".la-srch-row");
  await rows.nth(2).hover(); await p.waitForTimeout(250);
  out.hovered = { idx: await rows.nth(2).getAttribute("data-highlighted"), bg: await css(rows.nth(2), ["backgroundColor"]), others: await dlg.locator(".la-srch-row[data-highlighted]").count() };
  await dShot("7-search-hovered-row");
  await p.keyboard.press("ArrowRight"); await p.waitForTimeout(300);
  out.threadsTab = { active: await dlg.locator("[role=tab][data-state=active]").innerText(), types: await rows.count() };
  await p.mouse.move(10, 10);
  await dShot("6-search-threads-tab");
}
const types = () => dlg.locator(".la-srch-row").evaluateAll((els) => [...new Set(els.map((e) => e.dataset.type))]);
const clickRow = async (q, tabName, type) => {
  await openSearch(); await p.keyboard.type(q); await p.waitForTimeout(200);
  if (tabName) { await dlg.locator("[role=tab]", { hasText: tabName }).click(); await p.waitForTimeout(250); }
  const row = dlg.locator(`.la-srch-row[data-type="${type}"]`).first();
  const title = (await row.locator(".la-menu-title").innerText()).split(" · ")[0];
  await row.click(); await p.waitForTimeout(900);
  return { title, closed: (await dlg.count()) === 0 };
};
if (SEC === "5") {
  await openSearch();
  // Every tab, by click
  out.tabs = {};
  for (const t of ["Threads", "Workspaces", "Artifacts", "Engagements", "Clients", "All"]) {
    await dlg.locator("[role=tab]", { hasText: t }).click(); await p.waitForTimeout(250);
    out.tabs[t] = { active: await dlg.locator("[role=tab][data-state=active]").innerText(), types: await types(), focus: await p.evaluate(() => document.activeElement?.className) };
  }
  // ← → still switch
  await p.keyboard.press("ArrowRight"); await p.waitForTimeout(200); out.arrow = await dlg.locator("[role=tab][data-state=active]").innerText();
  await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(200);
  // All with a query: type groups; See all on hover; click switches
  await p.keyboard.type("northline"); await p.waitForTimeout(300);
  out.groups = await dlg.locator(".la-srch-grp").evaluateAll((els) => els.map((e) => e.firstChild.textContent));
  const g = dlg.locator(".la-srch-grp", { hasText: "Artifacts" });
  out.seeAllRest = await g.locator(".la-srch-all").evaluate((e) => getComputedStyle(e).opacity);
  await g.hover(); await p.waitForTimeout(250);
  out.seeAllHover = { opacity: await g.locator(".la-srch-all").evaluate((e) => getComputedStyle(e).opacity), text: await g.innerText() };
  await dShot("5-search-all-groups");
  await g.click(); await p.waitForTimeout(300);
  out.afterGroupClick = { active: await dlg.locator("[role=tab][data-state=active]").innerText(), types: await types(), rows: await dlg.locator(".la-srch-row").count() };
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  // Every row type opens on click; actions run on click
  out.thread = await clickRow("aged", null, "thread"); out.thread.activeRow = await L(".luka-thread-item.is-active").first().innerText().catch(() => "");
  out.artifact = await clickRow("variance", null, "artifact"); out.artifact.preview = await L(".la-file-head").innerText().catch(() => "");
  out.engagement = await clickRow("shipping", "Engagements", "engagement"); out.engagement.crumb = await L(".la-crumb").innerText().catch(() => "");
  out.client = await clickRow("harbor", "Clients", "client"); out.client.crumb = await L(".la-crumb").innerText().catch(() => "");
  out.workspace = await clickRow("year-end", null, "workspace"); out.workspace.mode = await p.evaluate(() => ({ switchToThreads: !!document.querySelector('.luka-alive [aria-label$="Switch to Threads"]'), eng: /AUD-NPM-Dec312025/.test(document.querySelector(".luka-alive")?.innerText || "") }));
  await openSearch(); await dlg.locator(".la-srch-row[data-type=action]", { hasText: "New thread" }).click(); await p.waitForTimeout(800);
  out.newThread = { closed: (await dlg.count()) === 0, mode: await p.evaluate(() => [...document.querySelectorAll(".luka-alive [role=tab][aria-selected=true]")].map((e) => e.getAttribute("aria-label")).join()), welcome: await L(".la-welcome, .la-home").count() };
  await openSearch(); await dlg.locator(".la-srch-row[data-type=action]", { hasText: "New workspace" }).click(); await p.waitForTimeout(800);
  out.newWorkspace = { closed: (await dlg.count()) === 0, modal: await p.getByText("Add Engagement to Workspace").count() };
}
console.log(JSON.stringify(out, null, 1));
await b.close();
