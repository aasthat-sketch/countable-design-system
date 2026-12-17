// Luka brief 23: Luka icons in the platform card grid, hover download, details popover on both tabs.
// Usage: node scripts/design-review/luka-brief-23.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-23";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
await ctx.addInitScript(() => localStorage.setItem("luka-intro-seen-v1", "1"));
const p = await ctx.newPage();
const out = { errors: [], fails: {} };
p.on("pageerror", (e) => out.errors.push(String(e)));
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n")[0]; } };
const pop = () => p.locator(".la-menu.la-pop[data-state=open]:not(.la-coach)");
const popText = async () => (await pop().innerText()).replace(/\n+/g, " | ");

await p.goto(`${BASE}/design-system`, { waitUntil: "load" });
await p.addStyleTag({ content: ".luka-dev,.luka-dev-pos{display:none!important}" });
await p.getByRole("tab", { name: "Luka", exact: true }).click();
await p.getByRole("tab", { name: "Icons", exact: true }).click();
await p.waitForTimeout(500);

await step("grid", async () => {
  out.groups = await p.evaluate(() => [...document.querySelectorAll("[role=tabpanel][data-state=active] [role=tabpanel][data-state=active] h3, [role=tabpanel][data-state=active] [role=tabpanel][data-state=active] h2")].map((h) => h.textContent));
  const card = p.getByRole("button", { name: "Flag: details" });
  out.card = await card.evaluate((btn) => {
    const c = btn.parentElement, cs = getComputedStyle(c), svg = btn.querySelector("svg"), grid = c.parentElement;
    return { w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height), border: cs.borderColor, radius: cs.borderRadius, gap: getComputedStyle(grid).gap,
      icon: `${svg.getAttribute("width")}px stroke ${svg.getAttribute("stroke-width")} ${getComputedStyle(svg).color}` };
  });
  out.footer = await p.locator("p", { hasText: "Luka icons:" }).innerText();
  // Same measurements on a platform card, for comparison
  await p.getByRole("tab", { name: "Countable platform", exact: true }).click(); await p.getByRole("tab", { name: "Icons", exact: true }).click(); await p.waitForTimeout(300);
  out.platformCard = await p.getByRole("button", { name: "Home: details" }).evaluate((btn) => {
    const c = btn.parentElement, cs = getComputedStyle(c);
    return { w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height), border: cs.borderColor, radius: cs.borderRadius, gap: getComputedStyle(c.parentElement).gap };
  });
  await p.getByRole("tab", { name: "Luka", exact: true }).click(); await p.getByRole("tab", { name: "Icons", exact: true }).click(); await p.waitForTimeout(300);
  const panel = p.locator("[role=tabpanel][data-state=active] [role=tabpanel][data-state=active]").last();
  const h = await panel.evaluate((e) => e.scrollHeight);
  await p.setViewportSize({ width: 1440, height: Math.min(4000, h + 400) }); await p.waitForTimeout(300);
  const r = await panel.boundingBox();
  await p.screenshot({ path: `${OUT}/1-luka-icons-grid.png`, clip: { x: r.x - 8, y: r.y - 8, width: r.width + 16, height: r.height + 16 } });
  await p.setViewportSize({ width: 1440, height: 1000 });
});

await step("hover", async () => {
  const card = p.getByRole("button", { name: "Flag: details" });
  await card.scrollIntoViewIfNeeded(); await card.hover(); await p.waitForTimeout(250);
  const wrap = card.locator("..");
  out.hover = await wrap.evaluate((c) => ({ border: getComputedStyle(c).borderColor, dlOpacity: getComputedStyle(c.querySelector("button[aria-label$='.svg']")).opacity, svgColor: getComputedStyle(c.querySelector("svg")).color }));
  const dl = wrap.getByRole("button", { name: "Download Flag.svg" });
  await dl.hover(); await p.waitForTimeout(650);
  out.hover.tip = await p.evaluate(() => [...document.querySelectorAll(".la-tooltip")].map((t) => t.textContent));
  const r = await wrap.boundingBox();
  await p.screenshot({ path: `${OUT}/2-card-hover-download.png`, clip: { x: r.x - 40, y: r.y - 16, width: r.width + 80, height: r.height + 60 } });
  const [file] = await Promise.all([p.waitForEvent("download"), dl.click()]);
  out.download = { name: file.suggestedFilename(), svg: readFileSync(await file.path(), "utf8").slice(0, 200) };
});

await step("popover", async () => {
  await p.mouse.move(10, 10);
  const card = p.getByRole("button", { name: "Flag: details" });
  await card.click(); await pop().waitFor(); await p.waitForTimeout(250);
  out.popover = { text: await popText(), w: Math.round((await pop().boundingBox()).width), side: await pop().getAttribute("data-side") };
  out.popover.styles = await pop().evaluate((el) => {
    const row = [...el.querySelectorAll("div")].find((d) => d.textContent.startsWith("Library"));
    const [l, v] = row.children; return { rowH: Math.round(row.getBoundingClientRect().height), label: `${getComputedStyle(l).fontSize} ${getComputedStyle(l).color}`, value: `${getComputedStyle(v).fontSize} ${getComputedStyle(v).color}` };
  });
  const cr = await card.locator("..").boundingBox(), pr = await pop().boundingBox();
  const x = Math.min(cr.x, pr.x) - 16, y = Math.min(cr.y, pr.y) - 16;
  await p.screenshot({ path: `${OUT}/3-luka-icon-details.png`, clip: { x, y, width: Math.max(cr.x + cr.width, pr.x + pr.width) - x + 16, height: Math.max(cr.y + cr.height, pr.y + pr.height) - y + 16 } });
  // Copy → "Copied" inline, gone after 1.5s
  await pop().getByRole("button", { name: "Copy import" }).click(); await p.waitForTimeout(100);
  out.copy = { now: await pop().getByText("Copied").count(), clipboard: await p.evaluate(() => navigator.clipboard.readText()) };
  await p.waitForTimeout(1600); out.copy.after1600 = await pop().getByText("Copied").count();
  // Popover download
  const [file] = await Promise.all([p.waitForEvent("download"), pop().getByRole("button", { name: "Download SVG" }).click()]);
  out.popDownload = file.suggestedFilename();
  // Esc closes and focus returns to the card
  await p.keyboard.press("Escape"); await p.waitForTimeout(250);
  out.esc = { open: await pop().count(), focus: await p.evaluate(() => document.activeElement?.getAttribute("aria-label")) };
  // Enter on the focused card opens it
  await p.keyboard.press("Enter"); await p.waitForTimeout(250); out.enterOpens = await pop().count();
  // Only one open: click another card
  await p.getByRole("button", { name: "Copy: details" }).click(); await p.waitForTimeout(300);
  out.oneOpen = { count: await pop().count(), title: await pop().locator(".la-pop-title").innerText() };
  // Click outside closes
  await p.mouse.click(1400, 60); await p.waitForTimeout(250); out.outsideCloses = (await pop().count()) === 0;
  // × closes
  await p.getByRole("button", { name: "Minus: details" }).click(); await p.waitForTimeout(250);
  out.minus = await popText();
  await pop().getByRole("button", { name: "Close" }).click(); await p.waitForTimeout(250); out.xCloses = (await pop().count()) === 0;
  // A custom icon and a multi-use one
  await p.getByRole("button", { name: "ThumbsBoth: details" }).click(); await p.waitForTimeout(250); out.custom = await popText(); await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Pin: details" }).first().click(); await p.waitForTimeout(250); out.pin = await popText(); await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "ArrowUp: details" }).click(); await p.waitForTimeout(250); out.send = await popText(); await p.keyboard.press("Escape");
});

await step("platform", async () => {
  await p.getByRole("tab", { name: "Countable platform", exact: true }).click(); await p.getByRole("tab", { name: "Icons", exact: true }).click(); await p.waitForTimeout(300);
  const card = p.getByRole("button", { name: "Bell: details" });
  await card.scrollIntoViewIfNeeded(); await card.click(); await pop().waitFor(); await p.waitForTimeout(250);
  out.platform = { text: await popText(), toasts: await p.locator("[data-sonner-toast]").count() };
  const cr = await card.locator("..").boundingBox(), pr = await pop().boundingBox();
  const x = Math.min(cr.x, pr.x) - 16, y = Math.min(cr.y, pr.y) - 16;
  await p.screenshot({ path: `${OUT}/4-platform-icon-details.png`, clip: { x, y, width: Math.max(cr.x + cr.width, pr.x + pr.width) - x + 16, height: Math.max(cr.y + cr.height, pr.y + pr.height) - y + 16 } });
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "BookIcon: details" }).click(); await p.waitForTimeout(250); out.platformCustom = await popText(); await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "AddItemAboveIcon: details" }).click(); await p.waitForTimeout(250); out.platformCustom2 = await popText(); await p.keyboard.press("Escape");
  // Rightmost card: the popover flips to stay on screen
  const last = p.getByRole("button", { name: "CheckCircle2: details" });
  await last.click(); await p.waitForTimeout(250);
  const pr2 = await pop().boundingBox();
  out.flip = { side: await pop().getAttribute("data-side"), inside: pr2.x >= 0 && pr2.x + pr2.width <= 1440 };
  await p.keyboard.press("Escape");
});
await b.close();
console.log(JSON.stringify(out, null, 1));
