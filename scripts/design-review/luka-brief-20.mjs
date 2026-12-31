// Luka brief 20: Luka design system tab on /design-system. Screenshots the two top tabs and every Luka
// section (Colours in both themes) and checks the downloaded JSON's "luka" group.
// Usage: node scripts/design-review/luka-brief-20.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-20";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, acceptDownloads: true });
await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); sessionStorage.setItem("luka-dev-on", ""); });
const p = await ctx.newPage();
const out = { errors: [], fails: {}, broken: [] };
p.on("pageerror", (e) => out.errors.push(String(e)));
p.on("console", (m) => { if (m.type() === "error") out.errors.push(m.text()); });
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n")[0]; } };
await p.goto(`${BASE}/design-system`, { waitUntil: "load" });
await p.getByRole("tab", { name: "Countable platform" }).waitFor({ timeout: 60000 });
// Hide the dev toggles panel so it doesn't sit over the page
await p.addStyleTag({ content: ".luka-dev{display:none!important}" });
const main = p.locator("main");
// The page scrolls inside its layout: grow the window to the content height so each shot is the whole section
const full = async (file) => {
  await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(300);
  const h = await p.evaluate(() => { const m = document.querySelector("main"); let el = m; while (el && el.scrollHeight <= el.clientHeight + 2) el = el.parentElement; const sc = el || m; return Math.ceil(sc.scrollHeight + m.getBoundingClientRect().top + 40); });
  await p.setViewportSize({ width: 1440, height: Math.min(h, 16000) }); await p.waitForTimeout(500);
  await main.screenshot({ path: `${OUT}/${file}.png` });
};

await step("platform", async () => { await full("0-top-tabs-platform"); });
await p.getByRole("tab", { name: "Luka", exact: true }).click();
await step("luka", async () => { await full("0-top-tabs-luka"); });
const sections = [["overview", "Overview"], ["colors", "Colors"], ["typography", "Typography"], ["icons", "Icons"], ["layout", "Layout & Window States"], ["spacing", "Spacing & Surfaces"], ["motion", "Motion"], ["components", "Components"]];
for (const [i, [key, name]] of sections.entries()) {
  await step(key, async () => {
    await p.getByRole("tab", { name, exact: true }).click();
    if (key === "colors") {
      await full(`${i + 1}-colours-purple`);
      await p.getByRole("tab", { name: "Blue → magenta" }).click(); await full(`${i + 1}-colours-blue-magenta`);
      out.themeLabel = await p.getByText("Theme pending Atin's decision").count();
      await p.getByRole("tab", { name: "Purple" }).click();
    } else await full(`${i + 1}-${key}`);
    out.broken.push(...await p.evaluate(() => [...document.querySelectorAll("main img")].filter((im) => im.offsetParent && !im.naturalWidth).map((im) => im.getAttribute("src"))));
  });
}
out.notDefined = await p.evaluate(() => document.querySelector("main").innerText.match(/Not defined[^\n]*/g) || []);
await step("json", async () => {
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Download JSON" }).click()]);
  const j = JSON.parse(readFileSync(await dl.path(), "utf8"));
  const s = JSON.stringify(j.luka);
  out.json = {
    groups: Object.keys(j), lukaKeys: Object.keys(j.luka), colours: Object.keys(j.luka.colors).length, fills: Object.keys(j.luka.fills),
    accent: j.luka.colors["--la-accent"], focus: j.luka.colors["--la-focus"],
    hasThemeB: /1C63A6.*7A31D8.*linear-gradient\(135deg|--lt-|theme B|rgba\(28, 99, 166, 0\.14\)/i.test(s), mentionsShare: /share/i.test(JSON.stringify(j.luka.icons.filter((x) => /Share/.test(x.tooltip)))),
    platformUnchanged: ["meta", "semanticColors", "brandColors", "sidebar", "borderRadius", "elevation", "typography", "spacing", "motion"].every((k) => k in j),
  };
});
await b.close();
console.log(JSON.stringify(out, null, 1));
