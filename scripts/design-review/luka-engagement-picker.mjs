// The one-step engagement picker in Luka's top bar (Threads): list, search, keyboard, closed ones, selecting, reauthorizing, clearing, widths.
// Usage: node scripts/design-review/luka-engagement-picker.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5175", OUT = "design-review/luka-engagement-picker";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" }); const errors = [];
const open = async (path = "dashboard", width = 1440) => {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.setItem("luka-dev-hidden-v1", "1"); });
  const p = await ctx.newPage(); p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  await p.goto(`${BASE}/${path}`, { waitUntil: "load" }); await p.locator(".luka-pill").click(); await p.locator(".la-hdr").waitFor(); await p.waitForTimeout(700);
  return p;
};
const shot = async (p, name) => { await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/${name}.png` }); };
const choose = (p) => p.getByRole("button", { name: "Choose engagement" }).click();
const rows = (p) => p.locator(".la-engp [role=option]").evaluateAll((r) => r.map((x) => x.innerText.replace(/\n+/g, " | ") + (x.querySelector("img") ? ` | [${x.querySelector("img").alt}]` : "")));
const header = (p) => p.evaluate(() => { const h = document.querySelector(".la-hdr"); const r = h.getBoundingClientRect(); return { text: [...h.querySelectorAll(".la-hdr-chip, .la-hdr-src")].map((e) => e.innerText.trim() || `[icon: ${e.ariaLabel}]`), fit: h.dataset.fit, height: r.height, overflow: h.scrollWidth - h.clientWidth }; });
const box = (p) => p.evaluate(() => { const m = document.querySelector(".la-engp").getBoundingClientRect(), l = document.querySelector(".la-engp").closest(".luka-alive").getBoundingClientRect(), s = document.querySelector(".la-engp-scroll"); return { w: m.width, h: m.height, luka: l.width, gapL: m.left - l.left, gapR: l.right - m.right, rowH: document.querySelector(".la-engp [role=option]").getBoundingClientRect().height, scrolls: s.scrollHeight > s.clientHeight, onTop: !!document.elementFromPoint(m.left + 12, m.bottom - 12)?.closest(".la-engp"), left: m.left - document.querySelector(".la-hdr button[aria-expanded=true]").getBoundingClientRect().left }; });
const log = (k, v) => console.log(k, JSON.stringify(v, null, Array.isArray(v) ? 1 : 0));

const list = async () => {
  const p = await open(); await choose(p); await shot(p, "picker-open-50"); log("50%", await box(p)); log("rows", await rows(p));
  log("focus", await p.evaluate(() => document.activeElement.placeholder));
  await p.locator(".la-engp [role=option]").nth(1).hover(); await p.waitForTimeout(700); log("tooltip", await p.locator(".la-tooltip").first().innerText()); await shot(p, "row-tooltip");
  await p.getByRole("button", { name: "Show completed" }).click(); log("with completed", (await rows(p)).filter((r) => /Completed|Archived/.test(r)));
  await p.locator(".la-engp-scroll").evaluate((e) => (e.scrollTop = e.scrollHeight)); await shot(p, "show-completed");
};
const search = async () => {
  const p = await open(); await choose(p); const f = p.locator(".la-engp input");
  for (const q of ["northline", "review", "2026", "aud-us", "audit 2025", "zzz"]) { await f.fill(q); await p.waitForTimeout(80); log(`"${q}"`, await rows(p)); if (q === "zzz") await shot(p, "search-none"); if (q === "review") await shot(p, "search"); }
};
const keys = async () => {
  const p = await open(); await choose(p);
  await p.keyboard.press("ArrowDown"); const cur = () => p.evaluate(() => document.getElementById(document.activeElement.getAttribute("aria-activedescendant"))?.innerText.split("\n")[0]); log("down 1", await cur());
  for (let i = 0; i < 9; i++) await p.keyboard.press("ArrowDown"); log("visible after 10", await p.locator(".la-engp [data-highlighted]").evaluate((e) => { const r = e.getBoundingClientRect(), s = e.closest(".la-engp-scroll").getBoundingClientRect(); return r.top >= s.top - 1 && r.bottom <= s.bottom + 1; }));
  await p.keyboard.press("Escape"); await p.waitForTimeout(300); log("esc", { picker: await p.locator(".la-engp").count(), luka: await p.locator(".la-hdr").count(), focus: await p.evaluate(() => document.activeElement.innerText) });
  await choose(p); await p.keyboard.type("lakeshore"); await p.keyboard.press("Enter"); await p.waitForTimeout(400); log("selected", await header(p)); log("focus", await p.evaluate(() => document.activeElement.innerText)); await shot(p, "selected-connected");
  for (const part of ["Client: ", "Engagement: "]) { await p.locator(`.la-hdr button[aria-label^="${part}"]`).click(); await p.waitForTimeout(250); log(`reopened from ${part}`, await box(p)); if (part[0] === "C") { log("recent first", (await rows(p))[0]); await shot(p, "reopened"); } }
  await p.getByRole("button", { name: "Clear engagement" }).click(); await p.waitForTimeout(400); log("cleared", { ...(await header(p)), focus: await p.evaluate(() => document.activeElement.innerText) });
  await p.locator(".luka-alive textarea").last().fill("What is ASPE?"); await p.keyboard.press("Enter"); await p.locator(".la-status").first().waitFor(); log("prompts with none", true);
};
const reauth = async () => {
  const p = await open(); await choose(p); await p.locator(".la-engp input").fill("harbor"); await shot(p, "row-reauthorize"); await p.keyboard.press("Enter"); await p.waitForTimeout(500);
  log("reauth", { ...(await header(p)), card: await p.getByText("Reauthorize your Xero connection").count() }); await shot(p, "selected-reauthorize");
  await p.locator('.la-hdr button[aria-label^="Client"]').click(); await p.locator(".la-engp input").fill("check add"); await p.keyboard.press("Enter"); await p.waitForTimeout(400); log("csv", await header(p));
};
const widths = async () => {
  const p = await open(); await choose(p); await p.locator(".la-engp input").fill("NPM"); await p.keyboard.press("Enter"); await p.waitForTimeout(400); log("NPM 50%", await header(p));
  await p.locator('[aria-label="Keep sidebar open"]').click(); await p.waitForTimeout(500); log("NPM 50% panel", await header(p)); await p.locator('.la-hdr button[aria-label^="Client"]').click(); await shot(p, "picker-50-panel-open"); log("panel box", await box(p)); await p.keyboard.press("Escape");
  await p.locator('.la-seg2 [role=tab][aria-label="Workspaces"]').first().dispatchEvent("click"); await p.waitForTimeout(400); await p.locator(".la-ws-open").first().click(); await p.waitForTimeout(500); log("workspaces unchanged", await header(p)); await shot(p, "workspaces");
  await p.locator('.la-seg2 [role=tab][aria-label="Threads"]').first().dispatchEvent("click"); await p.getByRole("button", { name: "Expand Luka" }).click(); await p.waitForTimeout(600); log("NPM full", await header(p)); await p.locator('.la-hdr button[aria-label^="Client"]').click(); await shot(p, "picker-expanded"); log("full box", await box(p));
};
const small = async () => { const p = await open("dashboard", 900); await choose(p); log("900px box", await box(p)); await p.locator(".la-engp input").fill("NPM"); await p.keyboard.press("Enter"); await p.waitForTimeout(400); log("900px", await header(p)); await shot(p, "narrow-900"); };
const checklist = async () => { const p = await open("engagements/AUD-NPM-Dec312025/checklist/aud-form-410"); log("checklist preselected", await header(p)); await p.locator('.la-hdr button[aria-label^="Engagement"]').click(); await shot(p, "checklist"); await p.getByRole("button", { name: "Clear engagement" }).click(); await p.waitForTimeout(500); log("checklist cleared", await header(p)); };
const r = await Promise.allSettled([list(), search(), keys()]); r.push(...await Promise.allSettled([reauth(), widths(), small(), checklist()]));
r.forEach((x) => x.reason && console.log("FAIL", String(x.reason).split("\n").slice(0, 4).join(" ")));
console.log("console errors:", [...new Set(errors)]); process.exit(0);
