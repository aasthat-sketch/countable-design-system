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
console.log(JSON.stringify(out, null, 1));
await b.close();
