// Workspaces right panel, document preview, hover rail and thread rename.
// Usage: node scripts/design-review/luka-documents.mjs [baseUrl]   (four pages in parallel, about a minute)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5175", OUT = "design-review/luka-documents";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" }); const errors = []; let bad = 0;
const ok = (name, pass, info = "") => { if (!pass) bad++; console.log(pass ? "ok  " : "FAIL", name, info === "" ? "" : JSON.stringify(info)); };
const open = async () => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.setItem("luka-dev-hidden-v1", "1"); });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" }); await p.locator(".luka-pill").click(); await p.locator(".la-hdr").waitFor(); await p.waitForTimeout(500);
  return p;
};
const automate = async (p) => {
  await p.locator('.la-seg2 [aria-label="Workspaces"]').click(); await p.locator(".la-peek .la-ws-open").first().click(); await p.mouse.move(1000, 600);
  await p.getByRole("button", { name: "Initialize Luka" }).click({ timeout: 30000 });
  await p.getByText("I've completed the engagement automation").waitFor({ timeout: 30000 }); await p.waitForTimeout(1200);
};
const aside = (p) => p.locator(".la-ws aside").last();
const width = async (l) => Math.round((await l.boundingBox()).width);
const button = (p, name) => p.getByRole("button", { name, exact: true });
const pane = (p) => p.locator(".la-doc-pane");
const settle = (p) => p.waitForTimeout(650);
const toDocuments = (p) => p.getByRole("button", { name: /^Documents,/ }).click();
const lukaOpen = (p) => p.locator(".la-hdr").isVisible();
const row = (p, i) => p.locator(".la-docrow").nth(i);

const panel = async () => {
  const p = await open(); await automate(p);
  ok("no New Thread", (await p.locator(".la-ws").getByText("New Thread").count()) === 0);
  const style = (sel) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent); const t = e.querySelector("span span"), c = getComputedStyle(t), h = getComputedStyle(e), v = e.querySelector(".lucide-chevron-down"); return [c.fontSize, c.fontWeight, c.textTransform, c.color, h.padding, h.borderTop, e.offsetHeight, v.getAttribute("width"), getComputedStyle(v).color].join("|"); }, sel);
  const rowStyle = (sel, txt) => p.evaluate(([s, t]) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent), c = getComputedStyle(e.querySelector(t)); return [e.offsetHeight, c.fontSize, c.color, c.lineHeight, c.fontWeight].join("|"); }, [sel, txt]);
  const head = 'aside section > button[aria-expanded]';
  const fileHead = await style(head), fileRow = await rowStyle("aside section .group", ".truncate");
  const sec = p.locator(`${head} >> visible=true`).first(); const items = p.getByText("Populate Checklists", { exact: true });
  await sec.click(); ok("File section closes", !(await items.isVisible())); await sec.click(); ok("File section opens", await items.isVisible());
  await toDocuments(p);
  ok("same heading style", fileHead === (await style(head)), fileHead); ok("same row style", fileRow === (await rowStyle(".la-docrow", ".truncate")), [fileRow, await rowStyle(".la-docrow", ".truncate")]);
  const tab = p.getByRole("button", { name: /^Documents,/ }); await p.mouse.move(700, 600); await p.waitForTimeout(200); await tab.hover(); await p.waitForTimeout(900);
  ok("count and tooltip", (await tab.innerText()).replace(/\s+/g, " ") === "Documents 4" && (await p.locator(".la-tooltip").innerText()).includes("4 documents prepared by Luka"));
  const acts = async (i) => { await row(p, i).hover(); return row(p, i).locator(".la-act").evaluateAll((e) => e.map((x) => x.ariaLabel).join()); };
  ok("upload actions", (await acts(0)) === "View,Download"); ok("Luka actions", (await acts(9)) === "View,Save to engagement,Download");
  await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/documents-tab.png` });
  await row(p, 9).getByLabel("Download").click(); await row(p, 9).getByLabel("Save to engagement").click(); await p.waitForTimeout(300);
  ok("Save and Download don't open", (await pane(p).count()) === 0); ok("toasts", (await p.locator("[data-sonner-toast]").allInnerTexts()).join().includes("Saved to engagement"));
  ok("row shows saved", (await row(p, 9).locator(".la-act.is-saved").count()) === 1);
  // Keyboard focus shows the buttons
  await p.mouse.move(700, 600); await row(p, 2).locator(".la-docrow-open").focus(); ok("focus shows actions", await row(p, 2).locator(".la-acts").isVisible());
  const w0 = await width(aside(p)); const luka = await width(p.locator(".luka-alive").first());
  for (let i = 0; i < 12; i++) {
    const name = await row(p, i).locator(".la-docrow-open").innerText();
    await row(p, i).click({ position: { x: 14, y: 14 } }); await settle(p);
    const w = await width(aside(p));
    const kind = await pane(p).evaluate((e) => (e.querySelector(".la-xl") ? "sheet" : e.querySelector(".la-doc-image") ? "image" : e.querySelector(".la-doc-page.is-pdf") ? "pdf" : e.querySelector(".la-doc-page.is-word") ? "word" : "none"));
    const want = { pdf: "pdf", xlsx: "sheet", docx: "word", jpeg: "image" }[name.split(".").pop()];
    const save = await pane(p).getByLabel(/engagement$/).count();
    ok(`opens ${name}`, kind === want && Math.abs(w / luka - 0.55) < 0.02 && save === (i > 7 ? 1 : 0), { kind, share: +(w / luka).toFixed(3) });
    if (i === 0) {
      await button(p, "Next page").click(); await p.waitForTimeout(200); ok("PDF page nav", (await pane(p).getByText("Page 2 of 3").count()) === 1);
      const z = () => p.locator(".la-doc-page").first().evaluate((e) => e.getBoundingClientRect().width); const z0 = await z(); await button(p, "Zoom in").click(); ok("PDF zoom", (await z()) > z0 * 1.2);
      await p.screenshot({ path: `${OUT}/pdf.png` });
    }
    if (i === 4) await p.screenshot({ path: `${OUT}/image.png` });
    if (i === 9) {
      ok("saved state in header", (await pane(p).getByLabel("Saved to engagement").count()) === 1);
      const sum = await p.evaluate(() => [...document.querySelectorAll(".la-xl tr.is-bold")].at(-1).innerText.split("\t").filter(Boolean)); ok("trial balance balances", sum.at(-1) === sum.at(-2), sum);
      await p.screenshot({ path: `${OUT}/excel.png` });
      await p.getByRole("tab", { name: "Adjusting entries" }).click(); ok("sheet tabs", (await p.locator(".la-xl").innerText()).includes("AJE-1"));
    }
    if (i % 2) await button(p, "Close document").click(); else await button(p, "Back to Documents").click();
    await settle(p); if ((await width(aside(p))) !== w0) ok(`width back after ${name}`, false, await width(aside(p)));
  }
  // Scroll, tab and collapsed sections come back; Escape closes the document, never Luka
  await p.setViewportSize({ width: 1440, height: 560 }); await settle(p);
  await aside(p).evaluate((e) => e.scrollTo(0, 200)); const s0 = await aside(p).evaluate((e) => e.scrollTop);
  await row(p, 9).locator(".la-docrow-open").click(); await settle(p); await p.keyboard.press("Escape"); await settle(p);
  ok("scroll restored", s0 > 50 && (await aside(p).evaluate((e) => e.scrollTop)) === s0, s0); ok("Escape keeps Luka", (await lukaOpen(p)) && (await pane(p).count()) === 0);
  await p.setViewportSize({ width: 1440, height: 900 }); await settle(p);
  // From the closed panel, a card goes straight to the preview and closing returns to the closed panel
  await button(p, "File").click(); await p.getByText("Generate Letters", { exact: true }).click(); await p.waitForTimeout(700);
  await p.getByLabel("Close Engagement File Progress").click(); await settle(p);
  await p.locator(".la-doc-card").first().click({ position: { x: 300, y: 60 } }); await settle(p);
  ok("card opens preview from closed panel", (await pane(p).getByRole("heading", { name: "Engagement Letter.docx" }).count()) === 1); await p.mouse.move(700, 700);
  ok("card highlighted", (await p.locator('.la-doc-card-open[aria-current="true"]').innerText()) === "Engagement Letter"); await p.screenshot({ path: `${OUT}/letter.png` });
  await p.locator(".la-doc-card").nth(1).getByLabel(/^Preview/).click(); await settle(p); ok("View replaces it", (await pane(p).getByRole("heading", { name: "Management Responsibility Letter.docx" }).count()) === 1);
  await button(p, "Close document").click(); await settle(p); ok("closed panel restored", (await width(aside(p))) === 44, await width(aside(p)));
  await p.locator(".la-doc-card").first().getByLabel("Select Engagement Letter").click(); ok("card selection kept", (await pane(p).count()) === 0 && (await p.getByText("1 selected").count()) === 1);
};

const views = async () => {
  const p = await open(); await automate(p);
  for (const [view, n] of [["Populate Checklists", 4], ["Generate Letters", 4], ["Financial Statements Generation", 7], ["Notes Generator", 16], ["Dispatching FS Package Delivery", 14]]) {
    await p.getByText(view, { exact: true }).first().click(); await p.locator(".la-doc-card").nth(n - 1).waitFor(); await p.waitForTimeout(900);
    let good = 0; const heads = []; const count = await p.locator(".la-doc-card").count();
    for (let i = 0; i < count; i++) {
      const card = p.locator(".la-doc-card").nth(i), title = await card.locator(".la-doc-card-open").innerText();
      await card.locator(".la-doc-card-open").click(); await p.waitForTimeout(i ? 60 : 650);
      const head = await pane(p).locator(".la-file-title").innerText(); const body = (await pane(p).locator(".la-doc-view").innerText()).length;
      const lit = (await p.locator('.la-doc-card-open[aria-current="true"]').allInnerTexts()).join();
      if (head.startsWith(title) && body > 120 && lit === title) good++; else heads.push([title, head, body, lit]);
    }
    ok(`${view}: every card opens`, count === n && good === n, heads.length ? heads : count);
    await p.screenshot({ path: `${OUT}/view-${view.split(" ")[0].toLowerCase()}.png` });
    if (view.startsWith("Disp")) { await button(p, "Close document").click(); await settle(p); await p.locator(".la-doc-card").nth(2).getByLabel("Download").click(); ok("Dispatch download doesn't open", (await pane(p).count()) === 0); }
    else { await button(p, "Close document").click(); await settle(p); }
  }
};

const side = async () => {
  const p = await open(); await automate(p);
  await p.locator(".la-hdr-win button").nth(1).click(); await settle(p); await toDocuments(p); await p.waitForTimeout(200);
  const luka = await width(p.locator(".luka-alive").first()); await row(p, 9).hover(); await p.screenshot({ path: `${OUT}/side-documents.png` });
  await row(p, 9).locator(".la-docrow-open").click(); await settle(p); await p.mouse.move(400, 500); await p.waitForTimeout(300);
  const box = await pane(p).boundingBox(), hdr = await p.locator(".la-hdr").boundingBox(), centre = await width(p.locator(".la-ws-center"));
  ok("side window preview", box.y >= hdr.y + hdr.height - 1 && box.width >= 299 && centre >= 250, { luka, preview: box.width, centre }); await p.screenshot({ path: `${OUT}/side-excel.png` });
  await p.locator(".la-ws").evaluate((e) => (window.__o = e.scrollWidth - e.clientWidth)); ok("no sideways overflow", (await p.evaluate(() => window.__o)) <= 0);
  await button(p, "Back to Documents").click(); await settle(p); ok("back to list", await row(p, 9).isVisible());
  // The app's dark mode
  await p.evaluate(() => document.documentElement.classList.add("dark")); await row(p, 10).locator(".la-docrow-open").click(); await settle(p); await p.screenshot({ path: `${OUT}/dark.png` });
};

const rail = async () => {
  const p = await open(); const tabs = (n) => p.locator(`.la-fly [role=tab][aria-label="${n}"]`); const peek = p.locator(".la-peek");
  const strip = () => p.evaluate(() => JSON.stringify([...document.querySelectorAll(".la-fly button")].map((e) => { const r = e.getBoundingClientRect(); return [e.ariaLabel, r.x, r.y, r.width, r.height]; })));
  const mid = () => p.locator(".la-main").boundingBox().then((r) => r.x);
  for (const [mode, other] of [["Threads", "Workspaces"], ["Workspaces", "Threads"]]) {
    await p.mouse.move(300, 500); await p.waitForTimeout(500); const s0 = await strip(), m0 = await mid();
    const spot = await tabs(other).boundingBox(); await p.mouse.move(spot.x + 15, spot.y + 15);
    await p.waitForTimeout(60); const early = await peek.isVisible(); await p.waitForTimeout(500);
    ok(`${mode}: opens after a pause, rail and middle still`, !early && (await peek.isVisible()) && (await strip()) === s0 && (await mid()) === m0);
    const a = await p.locator(".la-fly").boundingBox(), c = await peek.boundingBox(); ok(`${mode}: no gap`, Math.abs(a.x + a.width - c.x) < 1, [a.x + a.width, c.x]);
    await p.screenshot({ path: `${OUT}/rail-${mode.toLowerCase()}.png` });
    await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(200);
    ok(`click without moving opens ${other}`, (await tabs(other).getAttribute("aria-selected")) === "true" && (await peek.isVisible()) && (await peek.locator(".la-ws-row").count() > 0) === (other === "Workspaces"));
  }
  const none = await p.evaluate(() => document.querySelectorAll('.la-peek [role=tab], .la-peek [aria-label="Settings"], .la-peek [aria-label^="New"]').length); ok("nothing twice", none === 0);
  await p.mouse.move(300, 500); await p.waitForTimeout(150); const still = await peek.isVisible(); await p.waitForTimeout(400); ok("closes after 250ms", still && !(await peek.isVisible()));
  for (const m of ["Threads", "Workspaces"]) {
    await tabs(m).click(); await p.locator('.la-fly [aria-label="Search"]').click(); await p.waitForTimeout(250);
    const f = await p.evaluate(() => document.activeElement.ariaLabel); const n0 = await peek.locator(".luka-thread-item").count(); await p.keyboard.type(m === "Threads" ? "variance" : "shipping"); await p.waitForTimeout(150); const n1 = await peek.locator(".luka-thread-item").count();
    ok(`${m}: rail Search focuses and filters`, f === `Search ${m.toLowerCase()}` && n1 > 0 && n1 < n0, [f, n0, n1]); await p.keyboard.press("ControlOrMeta+a"); await p.keyboard.press("Delete"); await p.keyboard.press("Escape"); await p.mouse.move(300, 500); await p.waitForTimeout(500);
  }
  await tabs("Threads").click(); await p.locator('[aria-label="Keep sidebar open"]').click(); await p.mouse.move(300, 500); await settle(p); await p.screenshot({ path: `${OUT}/pinned.png` });
  ok("pinned layout", (await p.locator(".la-ptop.la-rail-top").isVisible()) && (await p.locator(".la-search-row").isVisible()) && (await peek.count()) === 0);
  const names = () => p.locator(".la-reel .luka-thread-item").first().innerText(); const n = await names(); const input = p.locator(".la-reel .luka-thread-item input, .la-reel input");
  const edit = async (text, key) => { await p.locator(".la-reel .luka-thread-item").first().dblclick(); await input.first().waitFor(); await input.first().fill(text); if (key) await p.keyboard.press(key); else await p.mouse.click(1100, 300); await p.waitForTimeout(250); return names(); };
  ok("rename: Enter", (await edit("Renamed A", "Enter")).includes("Renamed A")); ok("rename: Escape", (await edit("Nope", "Escape")).includes("Renamed A")); ok("rename: empty", (await edit("", "Enter")).includes("Renamed A")); ok("rename: click away", (await edit(n.trim())).includes(n.trim()));
  await p.locator('.la-seg2 [aria-label="Workspaces"]').click(); await p.locator(".la-reel .la-ws-row").first().dblclick(); ok("workspaces can't be renamed", (await p.locator(".la-reel input").count()) === 0);
};
const runs = { panel, views, side, rail }; const only = process.argv[3]?.split(",") ?? Object.keys(runs);
await Promise.all(only.map((k) => runs[k]().catch((e) => ok(`${k} finished`, false, String(e).slice(0, 500)))));
ok("no console errors", errors.length === 0, errors); console.log(bad ? `${bad} failed` : "all passed"); await b.close();
