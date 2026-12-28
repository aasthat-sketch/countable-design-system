// The engagement picker and the data-source icon in Luka's top bar (Threads): clients first, engagements in place, search, keyboard, every source.
// Usage: node scripts/design-review/luka-engagement-picker.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5175", OUT = "design-review/luka-client-picker";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" }); const errors = [];
const open = async (path = "clients", width = 1440) => {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.setItem("luka-dev-hidden-v1", "1"); });
  const p = await ctx.newPage(); p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  await p.goto(`${BASE}/${path}`, { waitUntil: "load" }); await p.locator(".luka-pill").click(); await p.locator(".la-hdr").waitFor(); await p.waitForTimeout(700);
  return p;
};
const shot = async (p, name, clip) => { await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/${name}.png`, clip }); };
const choose = (p) => p.getByRole("button", { name: "Choose engagement" }).click();
const field = (p) => p.locator(".la-engp input");
const rows = (p) => p.locator(".la-engp [role=treeitem]").evaluateAll((r) => r.map((x) => (x.ariaLevel === "2" ? "   " : "") + x.innerText + (x.ariaExpanded ? ` [${x.ariaExpanded === "true" ? "v" : ">"}]` : "") + (x.dataset.highlighted === "" ? " *" : "") + (x.classList.contains("is-current") ? " (current)" : "")));
const header = (p) => p.evaluate(() => { const h = document.querySelector(".la-hdr"), s = h.querySelector(".la-hdr-source"), i = s?.querySelector("img, svg"); return { text: h.innerText.replace(/\n+/g, " "), source: s && { tag: s.tagName, label: s.ariaLabel, icon: `${i.tagName} ${i.clientWidth || i.getBoundingClientRect().width}px`, dot: getComputedStyle(s, "::after").content === "none" ? null : `${getComputedStyle(s, "::after").width} ${getComputedStyle(s, "::after").backgroundColor}` }, overflow: h.scrollWidth - h.clientWidth }; });
const log = (k, v) => console.log(k, JSON.stringify(v, null, Array.isArray(v) ? 1 : 0));
const pick = async (p, q) => { const again = await p.locator('.la-hdr button[aria-label^="Client"]').count(); await (again ? p.locator('.la-hdr button[aria-label^="Client"]') : p.getByRole("button", { name: "Choose engagement" })).click(); await field(p).fill(q); await p.keyboard.press("Enter"); await p.waitForTimeout(400); };

const list = async () => {
  const p = await open(); await choose(p); await shot(p, "picker"); log("no query", await rows(p));
  log("box", await p.evaluate(() => { const m = document.querySelector(".la-engp").getBoundingClientRect(); return { w: m.width, h: m.height }; }));
  await p.locator(".la-engp [role=treeitem]", { hasText: "Moncayo" }).first().click(); log("Moncayo open", (await rows(p)).slice(0, 8)); await shot(p, "client-expanded");
  const line = p.locator('.la-engp [aria-level="2"]').first(); log("indent", await line.evaluate((e) => getComputedStyle(e).paddingLeft)); await line.hover(); await p.waitForTimeout(700); log("tooltip", (await p.locator(".la-tooltip").first().innerText()).split("\n")[0]); await shot(p, "engagement-tooltip");
  await p.locator(".la-engp [role=treeitem]", { hasText: "Pinnacle" }).first().click(); log("open at once", (await rows(p)).filter((r) => r.includes("[v]")));
  await p.locator(".la-engp [role=treeitem]", { hasText: "Pinnacle" }).first().click(); log("closed again", (await rows(p)).filter((r) => r.includes("[v]")));
  await p.locator(".la-engp [role=treeitem]", { hasText: "Shipping Line" }).last().click(); await p.waitForTimeout(100); log("low client in view", await p.locator('.la-engp [aria-level="2"]').evaluateAll((ls) => { const s = document.querySelector(".la-engp-scroll").getBoundingClientRect(); return ls.every((l) => l.getBoundingClientRect().bottom <= s.bottom + 1); }));
  await p.getByRole("button", { name: "Show completed" }).click(); log("with completed", (await rows(p)).length); await p.locator(".la-engp-scroll").evaluate((e) => (e.scrollTop = e.scrollHeight)); await shot(p, "show-completed");
};
const search = async () => {
  const p = await open(); await choose(p);
  for (const q of ["moncayo", "moncayo 2024", "audit 2025", "lakeshore", "zzz"]) { await field(p).fill(q); await p.waitForTimeout(80); log(`"${q}"`, await rows(p)); if (q === "audit 2025") await shot(p, "search"); }
};
const keys = async () => {
  const p = await open("dashboard"); await choose(p); const at = async () => (await rows(p)).find((r) => r.endsWith("*") || r.includes("* (")); const k = async (...ks) => { for (const x of ks) await p.keyboard.press(x); return at(); };
  log("keys", [await k("ArrowDown", "ArrowDown", "ArrowDown"), await k("ArrowRight"), await k("ArrowRight"), await k("ArrowDown"), await k("ArrowLeft"), await k("Enter"), await k("ArrowDown", "ArrowDown")]);
  await p.keyboard.press("Enter"); await p.waitForTimeout(400); log("selected by keyboard", await header(p));
  await p.locator('.la-hdr button[aria-label^="Engagement"]').click(); log("reopened", (await rows(p)).slice(0, 4)); await shot(p, "reopened");
  await p.keyboard.press("Escape"); await p.waitForTimeout(300); log("esc", { picker: await p.locator(".la-engp").count(), luka: await p.locator(".la-hdr").count(), focus: await p.evaluate(() => document.activeElement.ariaLabel) });
  await p.locator('.la-hdr button[aria-label^="Client"]').click(); await p.getByRole("button", { name: "Clear engagement" }).click(); await p.waitForTimeout(300); log("cleared", await header(p));
};
const sources = async () => {
  const p = await open("dashboard"); const bar = async (n) => { const r = await p.locator(".la-hdr").boundingBox(); await p.locator(".la-hdr-source").hover().catch(() => {}); await p.waitForTimeout(700); await shot(p, `source-${n}`, { x: r.x, y: r.y, width: r.width, height: 104 }); };
  await choose(p); await p.locator(".la-engp [role=treeitem]", { hasText: "Lakeshore" }).first().click(); await p.waitForTimeout(400); log("one click", await p.locator(".la-engp").count()); log("xero", await header(p)); await bar("xero-connected");
  await pick(p, "northline"); log("quickbooks", await header(p)); await bar("quickbooks-connected");
  await pick(p, "tofino"); log("csv", await header(p)); await bar("csv");
  await pick(p, "northview"); log("none", await header(p)); const r = await p.locator(".la-hdr").boundingBox(); await p.mouse.move(400, 870); await p.waitForTimeout(300); await shot(p, "source-none", { x: r.x, y: r.y, width: r.width, height: 104 });
  await pick(p, "harbor"); log("reauth", await header(p)); await bar("xero-reauthorize"); await shot(p, "reauthorize-full");
};
const reauth = async () => {
  const p = await open("dashboard"); await pick(p, "vizhen 2025"); const card = p.getByText("Reauthorize your Xero connection"); log("broken", { ...(await header(p)), card: await card.count() });
  await p.locator(".la-hdr-source").click(); await p.waitForTimeout(300); log("card after click", await card.count());
  const [pop] = await Promise.all([p.waitForEvent("popup"), p.getByRole("button", { name: "Reauthorize", exact: true }).click()]); await pop.waitForLoadState(); await pop.waitForTimeout(800); log("popup", await pop.getByRole("button").allInnerTexts());
  const ok = pop.getByRole("button", { name: /allow|continue|authorize|connect/i }).first(); for (let i = 0; i < 4 && !pop.isClosed(); i++) { await ok.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(900); }
  await p.waitForTimeout(1200); log("after approving", { ...(await header(p)), card: await card.count() });
};
const widths = async () => {
  const p = await open("engagements/AUD-NPM-Dec312025/checklist/aud-form-410"); log("checklist", await header(p)); await p.locator('[aria-label="Keep sidebar open"]').click(); await p.waitForTimeout(500); log("panel open", await header(p)); await p.locator('.la-hdr button[aria-label^="Client"]').click(); await shot(p, "panel-open");
  await p.keyboard.press("Escape"); await p.locator('.la-seg2 [role=tab][aria-label="Workspaces"]').first().dispatchEvent("click"); await p.waitForTimeout(400); await p.locator(".la-ws-open").first().click(); await p.getByRole("button", { name: "Expand Luka" }).click(); await p.waitForTimeout(700); await shot(p, "workspaces"); log("workspaces badge", await p.locator(".la-hdr-src").getAttribute("aria-label"));
};
const r = await Promise.allSettled([list(), search(), keys()]); r.push(...await Promise.allSettled([sources(), reauth(), widths()]));
r.forEach((x) => x.reason && console.log("FAIL", String(x.reason).split("\n").slice(0, 4).join(" ")));
console.log("console errors:", [...new Set(errors)]); process.exit(0);
