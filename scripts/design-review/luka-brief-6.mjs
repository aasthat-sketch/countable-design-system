// Luka brief 6: every dropdown, menu and popover on the one LukaMenu surface, next to "Choose client".
// Usage: node scripts/design-review/luka-brief-6.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-6";
mkdirSync(`${OUT}/raw`, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], menus: {} };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on("pageerror", (e) => out.errors.push(String(e)));
const L = (s) => p.locator(`.luka-alive ${s}`);
const away = () => p.mouse.move(1300, 120);
const pinRail = async () => {
  if (!(await L(".la-rail.is-collapsed").count())) return;
  await L(".la-fly-mid").hover(); await p.waitForTimeout(500);
  await L(".la-fly-menu").click(); await p.waitForTimeout(500); await away(); await p.waitForTimeout(300);
};
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
await p.locator(".luka-hdr-btn").click({ timeout: 60000 });
await p.locator(".luka-alive").waitFor({ timeout: 60000 }); await p.waitForTimeout(1000);
await pinRail();

// Measure the open menu surfaces (all visible .la-menu / .la-eng-menu) and screenshot their union
const grab = async (name, sel = ".la-menu, .luka-alive .la-eng-menu") => {
  await p.waitForTimeout(350);
  const info = await p.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent || getComputedStyle(e).position === "fixed" || e.getBoundingClientRect().width);
    return els.map((m) => {
      const cs = getComputedStyle(m); const r = m.getBoundingClientRect();
      const rows = [...m.querySelectorAll(".la-menu-row, .la-eng-opt")].map((row) => {
        const t = row.querySelector(".la-menu-title, .la-eng-name"); const sub = row.querySelector(".la-menu-sub, .la-eng-id"); const ic = row.querySelector(".la-menu-ic, .la-eng-ic");
        return [Math.round(row.getBoundingClientRect().height), getComputedStyle(row).borderRadius, t && `${getComputedStyle(t).fontSize}/${getComputedStyle(t).fontWeight} ${getComputedStyle(t).color}`, sub && `${getComputedStyle(sub).fontSize} ${getComputedStyle(sub).color}`, ic && `${getComputedStyle(ic).width} ${getComputedStyle(ic).backgroundColor} ${getComputedStyle(ic).color}`].filter(Boolean).join(" | ");
      });
      const div = m.querySelector(".la-menu-div, .la-eng-div"); const lab = m.querySelector(".la-menu-label");
      return {
        rect: { x: r.x, y: r.y, w: r.width, h: r.height },
        box: `${cs.padding} r${cs.borderRadius} ${cs.borderTopWidth} ${cs.borderTopColor} bg ${cs.backgroundColor}`,
        shadow: cs.boxShadow,
        rows: [...new Set(rows)],
        div: div && `${getComputedStyle(div).height} ${getComputedStyle(div).backgroundColor} m${getComputedStyle(div).margin}`,
        label: lab && `${lab.textContent.trim()} ${getComputedStyle(lab).fontSize} ${getComputedStyle(lab).color} ${getComputedStyle(lab).textTransform}`,
      };
    });
  }, sel);
  out.menus[name] = info.map(({ rect, ...rest }) => rest);
  const x0 = Math.min(...info.map((i) => i.rect.x)) - 16, y0 = Math.min(...info.map((i) => i.rect.y)) - 16;
  const x1 = Math.max(...info.map((i) => i.rect.x + i.rect.w)) + 16, y1 = Math.max(...info.map((i) => i.rect.y + i.rect.h)) + 16;
  await p.screenshot({ path: `${OUT}/raw/${name}.png`, clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } });
  return info;
};
const close = async () => { await p.keyboard.press("Escape"); await p.waitForTimeout(350); await away(); };

// Reference: Choose client
await L(".la-crumb-seg.is-client").click(); await grab("0-choose-client"); await close();

// Filter + By client submenu (parent row stays highlighted)
await L(".la-filter-btn").click(); await p.waitForTimeout(300);
const sub = p.locator(".la-menu [role=menuitem]", { hasText: "By client" });
await sub.hover(); await p.waitForTimeout(500);
const [pm, sm] = await grab("1-filter-by-client");
out.submenu = { parentRowState: await sub.getAttribute("data-state"), parentBg: await sub.evaluate((e) => getComputedStyle(e).backgroundColor), gap: sm && Math.round(sm.rect.x - (pm.rect.x + pm.rect.w)), topDelta: sm && Math.round((await sub.boundingBox()).y - (sm.rect.y + 9)) };
out.clearFilters = await p.locator(".la-menu [role=menuitem]", { hasText: "Clear filters" }).evaluate((e) => `${e.hasAttribute("data-disabled") ? "disabled" : "enabled"} ${getComputedStyle(e).color}`);
await close(); await close();

// Open the bank thread for the thread menus
await L(".la-rail").getByText("Bank Reconciliation: October 2026").first().click(); await p.waitForTimeout(1500); await away();

// Attach menu
await L('[aria-label="Attach files"]').click(); await grab("2-attach-menu"); await L('[aria-label="Attach files"]').click(); await p.waitForTimeout(300);

// ⋯ menu
await L('.la-bar-acts [aria-label="More"]').click(); await grab("3-more-menu"); await close();

// Feedback menu and report popover on the last Luka reply
const fbBtn = L('[aria-label="Feedback"]').last(); await fbBtn.scrollIntoViewIfNeeded(); await fbBtn.hover(); await fbBtn.click(); await grab("4-feedback-menu"); await close();
const rep = L('[aria-label="Report a problem"]').last(); await rep.hover(); await rep.click(); await grab("9-report-popover"); await close();

// Share popover
await L('.la-bar-acts [aria-label="Share thread"]').click(); await grab("8-share-popover"); await close();

// Usage popover (rail foot)
const usage = L('[aria-label^="Usage"]').first(); await usage.click(); await grab("7-usage-popover"); await close();


// File switcher: open a file, then the version menu
await L('[aria-label="Expand Luka"]').click(); await p.waitForTimeout(600);
const card = L(".la-file-card").filter({ hasText: "Bank statement" }).first(); await card.scrollIntoViewIfNeeded(); await card.click(); await p.waitForTimeout(900); await away();
await L(".la-file-ver").click(); await grab("6-file-switcher"); await close();
await L(".la-file-head [aria-label='Close preview'], .la-file-head [aria-label='Collapse panel']").first().click().catch(() => {}); await p.waitForTimeout(600);
// Engagement dropdown: pick a client with several engagements, then open the engagement segment
await L(".la-crumb-initials").click().catch(() => {}); await p.waitForTimeout(300); await L(".la-crumb-seg.is-client").click(); await p.waitForTimeout(300);
await L(".la-crumb-menu .la-eng-opt", { hasText: "Shipping Line Inc." }).first().click(); await p.waitForTimeout(500);
if (await L(".la-crumb-menu").count()) await close();
await L(".la-crumb-seg.is-eng").click(); await grab("5-engagement-dropdown"); await close();

// Side-by-side sheets: Choose client next to each menu
const img = (n) => `data:image/png;base64,${readFileSync(`${OUT}/raw/${n}.png`).toString("base64")}`;
const names = ["1-filter-by-client", "2-attach-menu", "3-more-menu", "4-feedback-menu", "5-engagement-dropdown", "6-file-switcher", "7-usage-popover", "8-share-popover", "9-report-popover"];
const sheet = await ctx.newPage();
for (const n of names) {
  await sheet.setViewportSize({ width: 1400, height: 900 });
  await sheet.setContent(`<body style="margin:0"><div id="sheet" style="padding:24px;background:#f6f6f8;font:13px Inter,system-ui;color:#4f545a;display:flex;gap:32px;align-items:flex-start;width:max-content">
    <figure style="margin:0"><figcaption style="margin-bottom:8px">Choose client (reference)</figcaption><img src="${img("0-choose-client")}" style="width:auto;zoom:.5"></figure>
    <figure style="margin:0"><figcaption style="margin-bottom:8px">${n.replace(/^\d-/, "").replace(/-/g, " ")}</figcaption><img src="${img(n)}" style="zoom:.5"></figure></div></body>`);
  await sheet.waitForTimeout(200);
  await sheet.locator("#sheet").screenshot({ path: `${OUT}/${n}.png` });
}
console.log(JSON.stringify(out, null, 1));
await b.close();
