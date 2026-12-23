// Luka rail polish brief, sections 1–7. Usage: node scripts/design-review/rail-polish.mjs <section> [baseUrl] [outDir]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const SEC = process.argv[2] || "1";
const BASE = process.argv[3] || "http://localhost:5174";
const OUT = (process.argv[4] || "design-review/luka-rail-polish") + `/${SEC}`;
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
const box = async (s) => { const r = await L(s).first().boundingBox(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
const css = (s, props) => L(s).first().evaluate((el, props) => Object.fromEntries(props.map((k) => [k, getComputedStyle(el)[k]])), props);
const away = () => p.mouse.move(900, 450);

if (SEC === "1") {
  for (const path of ["/dashboard", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"]) {
    await open(path);
    const k = path === "/dashboard" ? "dash" : "eng";
    const chat = await box(".la-main"); const comp = await box(".luka-input-wrapper"); const orb = await box(".la-hero");
    out[k] = { main: chat, composer: comp, orb, welcome: await L(".la-welcome h2").innerText() };
    await shot(`${k}-1-empty`);
    const t = L("textarea").last(); await t.click(); await t.fill("Reconcile the bank account for October");
    const before = await box(".luka-input-wrapper");
    await p.keyboard.press("Enter");
    const samples = [];
    for (let i = 0; i < 8; i++) { await p.waitForTimeout(60); samples.push((await box(".luka-input-wrapper")).y); }
    out[k].composerYDuringSend = [before.y, ...samples];
    await p.waitForTimeout(3500);
    out[k].composerAfterReply = (await box(".luka-input-wrapper")).y;
    await shot(`${k}-2-after-send`);
    // New thread: back to empty, composer still docked
    await p.locator(".luka-alive [aria-label='New thread'], .luka-alive .la-new-c").first().click({ force: true }).catch(() => {});
    await p.waitForTimeout(700); out[k].afterNewThread = (await box(".luka-input-wrapper")).y;
  }
}
const pinRail = async () => {
  // Pin the rail open (works before and after section 5)
  if (!(await L(".la-rail.is-collapsed").count())) return; // already pinned (kept for the session)
  const pin = L(".la-fly-pin");
  await L(".la-fly-mid").hover(); await p.waitForTimeout(500);
  if (await pin.count()) await pin.click(); else await L(".la-fly-menu").click();
  await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
};
const railClip = async () => { const r = await L(".la-rail").boundingBox(); return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, 420) }; };
if (SEC === "2") {
  for (const path of ["/dashboard", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"]) {
    await open(path); await pinRail();
    const k = path === "/dashboard" ? "dash" : "eng";
    const sel = ".la-new-c";
    out[k] = { rest: await css(sel, ["backgroundColor", "color", "height", "borderRadius", "fontSize", "fontWeight", "borderTopColor"]), box: await box(sel), iconColor: await L(`${sel} svg`).first().evaluate((e) => getComputedStyle(e).color) };
    await shot(`${k}-1-rest`, await railClip());
    await L(sel).hover(); await p.waitForTimeout(300);
    out[k].hover = await css(sel, ["backgroundColor"]);
    await shot(`${k}-2-hover`, await railClip());
    await away(); await L(sel).focus(); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab"); await p.waitForTimeout(200);
    out[k].focus = await css(sel, ["boxShadow"]);
    await shot(`${k}-3-focus`, await railClip());
  }
}
if (SEC === "3") {
  const P = ["borderTopColor", "borderTopWidth", "borderRadius", "boxShadow", "outlineStyle"];
  for (const path of ["/dashboard", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"]) {
    await open(path); await pinRail();
    const k = path === "/dashboard" ? "dash" : "eng";
    await L("textarea").last().click(); await p.waitForTimeout(250);
    out[k] = { composer: await css(".luka-input-wrapper", P) };
    await shot(`${k}-1-composer-focused`, { ...(await L(".luka-input-wrapper").boundingBox()), y: (await L(".luka-input-wrapper").boundingBox()).y - 8, height: 112 });
    await L('[aria-label="Search chats"]').click(); await p.waitForTimeout(400);
    out[k].searchFocused = await css(".la-find-field", P);
    out[k].searchInput = await css(".la-find-field input", ["outlineStyle", "boxShadow", "borderTopWidth"]);
    await shot(`${k}-2-search-focused`, await railClip());
    await L("textarea").last().click(); await p.waitForTimeout(250);
    out[k].searchRest = await css(".la-find-field", P);
    out[k].same = ["borderTopColor", "borderTopWidth", "borderRadius", "boxShadow"].every((x) => out[k].composer[x] === out[k].searchFocused[x]);
  }
}
if (SEC === "4") {
  await open("/dashboard");
  // The Warning toast's icon colour, rendered by the platform's own toaster
  out.toastIcon = await p.evaluate(async () => {
    const el = document.createElement("div"); el.className = "text-amber-500"; document.body.appendChild(el);
    const c = getComputedStyle(el).color; el.remove(); return c;
  });
  out.laWarning = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--la-warning").trim());
  out.dial = await L(".la-usage-dial-arc").first().evaluate((e) => getComputedStyle(e).stroke);
  const dialBtn = L(".la-usage-dial").first().locator("xpath=ancestor::button[1]");
  await shot("1-dial", { ...(await dialBtn.boundingBox()), x: (await dialBtn.boundingBox()).x - 12, y: (await dialBtn.boundingBox()).y - 12, width: 56, height: 56 });
  await dialBtn.click(); await p.waitForTimeout(500);
  out.miniBars = await p.locator(".la-usage-mini-row").evaluateAll((rows) => rows.map((r) => [r.className, getComputedStyle(r.querySelector(".la-usage-mini-bar > span")).backgroundColor]));
  const pop = await p.locator(".la-usage-mini").boundingBox();
  await p.screenshot({ path: `${OUT}/2-usage-popover.png`, clip: { x: pop.x - 70, y: pop.y - 10, width: pop.width + 80, height: pop.height + 80 } });
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  // Settings › Usage bars
  await L('[aria-label="Settings"]').first().click(); await p.waitForTimeout(700);
  await p.locator('[role="tab"]', { hasText: "Usage" }).click(); await p.waitForTimeout(500);
  out.settingsBars = await p.locator('[role="meter"]').evaluateAll((ms) => ms.map((m) => [m.getAttribute("aria-valuenow"), getComputedStyle(m.querySelector("div")).backgroundColor]));
  const dlg = await p.locator('[role="dialog"]').last().boundingBox();
  await p.screenshot({ path: `${OUT}/3-settings-usage.png`, clip: dlg });
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  // Needs-attention dot on the platform Luka button (dev preview)
  await p.locator('.luka-dev [role="radio"]', { hasText: "Attention" }).evaluate((e) => e.click()); await p.waitForTimeout(400);
  out.badge = await p.locator(".luka-hdr-badge.is-attention").evaluate((e) => getComputedStyle(e).backgroundColor);
  const hb = await p.locator(".luka-hdr-btn").boundingBox();
  await p.screenshot({ path: `${OUT}/4-needs-attention.png`, clip: { x: hb.x - 16, y: hb.y - 12, width: hb.width + 32, height: hb.height + 24 } });
  await p.locator('.luka-dev [role="radio"]', { hasText: "Live" }).evaluate((e) => e.click());
  out.allMatch = [out.dial, out.badge, ...out.miniBars.filter((r) => r[0].includes("is-mid")).map((r) => r[1]), ...out.settingsBars.filter((r) => +r[0] >= 60 && +r[0] < 85).map((r) => r[1])].every((c) => c === out.toastIcon);
}
if (SEC === "5") {
  const P = ["width", "height", "borderRadius", "backgroundColor", "color", "boxShadow"];
  const ic = (sel) => L(`${sel} svg`).first().evaluate((e) => getComputedStyle(e).color);
  for (const path of ["/dashboard", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"]) {
    await open(path);
    const k = path === "/dashboard" ? "dash" : "eng";
    if (!(await L(".la-rail.is-collapsed").count())) { await L('[aria-label="Close sidebar"]').click(); await away(); await p.waitForTimeout(600); }
    const sel = ".la-fly-menu";
    const clipAt = async (s) => { const r = await L(s).boundingBox(); return { x: r.x - 16, y: r.y - 16, width: 200, height: 96 }; };
    out[k] = { pinButtons: await L(".la-fly-pin").count(), inactive: { ...(await css(sel, P)), icon: await ic(sel) } };
    await shot(`${k}-1-inactive`, await clipAt(sel));
    await L(sel).hover(); await p.waitForTimeout(700);
    out[k].hover = { ...(await css(sel, P)), icon: await ic(sel), tip: await p.locator(".la-tooltip").last().innerText().catch(() => null), peekOpen: await L(".la-fly.is-open").count() };
    await shot(`${k}-2-hover`, { ...(await clipAt(sel)), width: 330 });
    await L(sel).click(); await p.waitForTimeout(600); await away(); await p.waitForTimeout(400);
    const on = '[aria-label="Close sidebar"]';
    out[k].pinned = { collapsed: await L(".la-rail.is-collapsed").count(), ...(await css(on, P)), icon: await ic(on), pressed: await L(on).getAttribute("aria-pressed") };
    await shot(`${k}-3-pinned`, await clipAt(on));
    await L(on).hover(); await p.waitForTimeout(700);
    out[k].pinnedTip = await p.locator(".la-tooltip").last().innerText().catch(() => null);
    await shot(`${k}-3b-pinned-hover`, { ...(await clipAt(on)), width: 260, height: 110 });
    await L(on).focus(); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab"); await p.waitForTimeout(200);
    out[k].focus = (await css(on, ["boxShadow"])).boxShadow;
    await shot(`${k}-4-focus`, await clipAt(on));
    await L(on).click(); await p.waitForTimeout(600); await away(); await p.waitForTimeout(500);
    out[k].afterUnpin = { collapsed: await L(".la-rail.is-collapsed").count(), peek: await L(".la-fly.is-open").count() };
    await L(".la-fly-mid").hover(); await p.waitForTimeout(400); out[k].hoverPeekAgain = await L(".la-fly.is-open").count();
    await away(); await p.waitForTimeout(600);
  }
}
if (SEC === "6") {
  for (const [k, vp] of [["dash", 900], ["dash-short", 700], ["eng", 900]]) {
    await p.setViewportSize({ width: 1440, height: vp });
    await open(k === "eng" ? "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410" : "/dashboard");
    await pinRail();
    if (!(await L(".la-more-bar").count())) {
      // Engagement page: the list is filtered to this engagement; when every row fits there is no Show more
      out[k] = { noShowMore: true, recentRows: await L('.la-reel [data-sec="recents"] ~ .luka-thread-item').count(), scrollable: await L(".la-reel").evaluate((e) => e.scrollHeight > e.clientHeight) };
      await shot(`${k}-1-all-fit`, await L(".la-rail").boundingBox());
      continue;
    }
    // Dashboard shows every engagement's threads
    const reel = ".la-reel";
    const geo = async () => {
      const more = await L(".la-more-bar").boundingBox(), foot = await L(".la-rail-foot").boundingBox(), rl = await L(reel).boundingBox();
      const rows = await L(`${reel} .luka-thread-item`).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().bottom));
      return { recentRows: await L(`${reel} [data-sec="recents"] ~ .luka-thread-item`).count(), moreText: (await L(".la-show-more").innerText()).trim(),
        moreY: Math.round(more.y), moreBottomToFoot: Math.round(foot.y - (more.y + more.height)), lastRowBottom: Math.round(Math.max(...rows)), reelBottom: Math.round(rl.y + rl.height),
        overflowY: await L(reel).evaluate((e) => getComputedStyle(e).overflowY), scrollable: await L(reel).evaluate((e) => e.scrollHeight > e.clientHeight) };
    };
    out[k] = { total: await p.evaluate(() => document.querySelectorAll(".luka-alive .la-reel .luka-thread-item").length), collapsed: await geo() };
    const rc = await L(".la-rail").boundingBox();
    await shot(`${k}-1-collapsed`, rc);
    await L(".la-show-more").click(); await p.waitForTimeout(400);
    out[k].expanded = await geo();
    await L(reel).evaluate((e) => e.scrollTo(0, e.scrollHeight)); await p.waitForTimeout(400);
    out[k].expandedScrolled = { moreY: Math.round((await L(".la-more-bar").boundingBox()).y), last: await L(`${reel} .luka-thread-item`).last().innerText() };
    await shot(`${k}-2-expanded-scrolled`, rc);
    await L(".la-show-more").click(); await p.waitForTimeout(300);
    out[k].backToCollapsed = (await geo()).recentRows;
  }
  // Collapsed strip, hover-open overlay: Show more sits above the footer there too
  await p.setViewportSize({ width: 1440, height: 900 });
  await open("/dashboard");
  if (!(await L(".la-rail.is-collapsed").count())) { await L('[aria-label="Close sidebar"]').click(); await away(); await p.waitForTimeout(600); }
  await L(".la-fly-mid").hover(); await p.waitForTimeout(600);
  const fm = await L(".la-fly-more").boundingBox(), ff = await L(".la-fly-foot").boundingBox();
  out.peek = { more: (await L(".la-fly-more .la-show-more").innerText()).trim(), gapToFoot: Math.round(ff.y - (fm.y + fm.height)), rows: await L('.la-fly-list [data-sec="recents"] ~ .luka-thread-item').count() };
  await shot("peek-1-collapsed", await L(".la-fly").boundingBox());
}
if (SEC === "7") {
  const { readFileSync } = await import("node:fs");
  const setLayout = async (v) => { await p.locator('.luka-dev [role="radiogroup"][aria-label="Rail layout"] [role="radio"]', { hasText: v }).evaluate((e) => e.click()); await p.waitForTimeout(400); };
  for (const path of ["/dashboard", "/engagements/AUD-NPM-Dec312025/checklist/aud-form-410"]) {
    await open(path); await pinRail();
    const k = path === "/dashboard" ? "dash" : "eng";
    out[k] = {};
    for (const v of ["A", "B"]) {
      await setLayout(v); await away(); await p.waitForTimeout(300);
      const top = await L(".la-ptop.la-rail-top").boundingBox();
      const items = async (s) => L(s).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute("aria-label") || e.textContent.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width)]; }));
      out[k][v] = { seg: await items(".la-rail-top .la-seg2-btn"), newThread: await items(".la-rail-top .la-new-c"), icons: await items(".la-rail-top .la-tools .la-icon-btn"), pinnedHeaderY: Math.round((await L('.la-reel [data-sec="pinned"]').boundingBox()).y), listRows: await L(".la-reel .luka-thread-item").count() };
      await shot(`${k}-${v}`, { x: top.x, y: top.y, width: top.width, height: 300 });
      if (v === "B") {
        await L('.la-rail-top .la-seg2-btn[aria-label="Workspaces"]').hover(); await p.waitForTimeout(800);
        out[k].tipB = await p.locator(".la-tooltip").last().innerText().catch(() => null);
        await shot(`${k}-B-tooltip`, { x: top.x, y: top.y, width: top.width, height: 160 });
        // Hover-open overlay uses the same top
        await L('[aria-label="Close sidebar"]').click(); await away(); await p.waitForTimeout(600);
        await L(".la-fly-mid").hover(); await p.waitForTimeout(700);
        out[k].peekB = { seg: await L(".la-fly .la-seg2.is-icons").count(), newThread: await L(".la-fly .la-ptop.is-b .la-new-c").count() };
        await shot(`${k}-B-peek`, await L(".la-fly").boundingBox());
        await L(".la-fly-menu").click(); await away(); await p.waitForTimeout(500);
      }
    }
    await setLayout("A");
    // A and B side by side
    const img = (f) => "data:image/png;base64," + readFileSync(`${OUT}/${k}-${f}.png`).toString("base64");
    const pg = await ctx.newPage(); await pg.setViewportSize({ width: 680, height: 380 });
    await pg.setContent(`<body style="margin:0;font:600 14px Inter,system-ui;background:#fff;display:flex;gap:24px;padding:16px">${["A", "B"].map((v) => `<figure style="margin:0"><figcaption style="margin-bottom:8px">Rail layout ${v}</figcaption><img src="${img(v)}" style="width:300px;border:1px solid #e6e7e9;border-radius:8px"></figure>`).join("")}</body>`);
    await pg.screenshot({ path: `${OUT}/${k}-A-vs-B.png`, fullPage: true }); await pg.close();
  }
}
console.log(JSON.stringify(out, null, 1));
await b.close();
