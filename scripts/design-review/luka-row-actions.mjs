// Pin and Delete on left-panel rows: the same in Threads and Workspaces, pinned open and hover-open.
// Usage: node scripts/design-review/luka-row-actions.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5175", OUT = "design-review/luka-row-actions";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" }); const errors = [];
const open = async (mode, keep = true) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); localStorage.setItem("luka-dev-hidden-v1", "1"); });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  await p.goto(`${BASE}/dashboard`, { waitUntil: "load" }); await p.locator(".luka-pill").click(); await p.locator(".la-hdr").waitFor(); await p.waitForTimeout(600);
  await p.locator(`.la-seg2 [role=tab][aria-label="${mode}"]`).first().dispatchEvent("click"); await p.waitForTimeout(300);
  if (keep && (await p.locator('[aria-label="Keep sidebar open"]').count())) await p.locator('[aria-label="Keep sidebar open"]').click();
  await p.waitForTimeout(500); return p;
};
const log = (k, v) => console.log(k, JSON.stringify(v));
const acts = (row) => row.evaluate((e) => { const R = e.getBoundingClientRect(); return { h: R.height, btns: [...e.querySelectorAll(".la-act")].map((x) => { const q = x.getBoundingClientRect(), c = getComputedStyle(x); return [x.ariaLabel, R.right - q.right, +(q.top + q.height / 2 - R.top - R.height / 2).toFixed(1), q.width, q.height, c.color, c.backgroundColor, c.borderRadius].join(" "); }) }; });
const fits = (row) => row.evaluate((e) => Object.fromEntries([["name", ".la-ws-name"], ["id", ".la-ws-code"]].map(([k, s]) => { const x = e.querySelector(s); return [k, x.scrollWidth > x.clientWidth ? "cut" : "full"]; })));
const lists = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".la-rail section")].map((s) => [s.ariaLabel, [...s.querySelectorAll(".la-ws-code")].map((c) => c.textContent)])));
const clip = async (p, name) => { const r = await p.locator(".la-rail").first().boundingBox(); await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: r.x, y: r.y, width: r.width + 60, height: 420 } }); };
const same = async () => {
  const out = {};
  for (const mode of ["Threads", "Workspaces"]) {
    const p = await open(mode); const row = mode === "Threads" ? p.locator(".la-rail .la-sec[data-sec=recents] ~ .luka-thread-item").first() : p.locator('.la-rail section[aria-label="Recents"] .la-ws-row').first(); log(`${mode} rest`, { shown: await row.locator(".la-act").first().isVisible(), h: (await row.boundingBox()).height });
    await row.hover(); await p.waitForTimeout(250); const base = await acts(row); const pin = row.locator(".la-act").first(), del = row.locator(".la-act").last();
    await pin.hover(); await p.waitForTimeout(700); const tip1 = (await p.locator(".la-tooltip").first().innerText()).split("\n")[0], pinHover = (await acts(row)).btns[0]; await clip(p, `${mode.toLowerCase()}-hover-pin`);
    await del.hover(); await p.waitForTimeout(700); const tip2 = (await p.locator(".la-tooltip").first().innerText()).split("\n")[0], delHover = (await acts(row)).btns[1]; await clip(p, `${mode.toLowerCase()}-hover-delete`);
    out[mode] = JSON.stringify([base.btns, pinHover, delHover, tip1, tip2]); if (mode === "Workspaces") log("text", await fits(row));
    await p.mouse.move(400, 870); await (mode === "Threads" ? row : row.locator(".la-ws-open")).focus(); await p.waitForTimeout(150); log(`${mode} focus shows`, await row.locator(".la-act").first().isVisible());
  }
  log("identical in both", out.Threads === out.Workspaces); console.log(out.Workspaces); if (out.Threads !== out.Workspaces) console.log(out.Threads);
};
const work = async () => {
  const p = await open("Workspaces"); const act = async (sec, code, name) => { const row = p.locator(`.la-rail section[aria-label="${sec}"] .la-ws-row`, { hasText: code }); await row.hover(); await row.getByRole("button", { name, exact: true }).click(); await p.waitForTimeout(250); };
  const code = "COM-QB-Dec312025", opened = () => p.locator('.la-ws-open[aria-current="true"]').count();
  await act("Recents", code, "Pin"); const a = await lists(p); log("pinned", { pinned: a.Pinned, inRecents: a.Recents.includes(code), opened: await opened() });
  await p.reload(); await p.locator(".la-hdr").waitFor().catch(() => p.locator(".luka-pill").click()); await p.waitForTimeout(800); log("mode after reload", await p.locator(".la-rail section").count());
  if (!(await p.locator(".la-rail section").count())) { await p.locator('.la-seg2 [role=tab][aria-label="Workspaces"]').first().dispatchEvent("click"); await p.waitForTimeout(400); }
  await act("Pinned", code, "Unpin"); const c = await lists(p); log("unpinned", { pinned: c.Pinned, first: c.Recents[0], copies: [...c.Pinned, ...c.Recents].filter((x) => x === code).length, opened: await opened() });
  await act("Recents", code, "Delete"); await p.waitForTimeout(300); log("dialog", { text: await p.locator(".la-del-dlg").innerText(), focus: await p.evaluate(() => document.activeElement.textContent) }); await p.screenshot({ path: `${OUT}/workspaces-delete.png` });
  await p.keyboard.press("Escape"); await p.waitForTimeout(400); log("cancelled", { kept: (await lists(p)).Recents.includes(code), focus: await p.evaluate(() => document.activeElement.innerText) });
  await p.locator(".la-ws-open", { hasText: code }).click(); await p.waitForTimeout(500); log("open now", await opened());
  await act("Recents", code, "Delete"); await p.locator(".la-del-btn").click(); await p.waitForTimeout(500); const d = await lists(p);
  log("deleted while open", { gone: ![...d.Pinned, ...d.Recents].includes(code), opened: await opened(), header: (await p.locator(".la-hdr-eng").innerText()).trim(), toast: await p.getByText("Workspace deleted").count(), modal: await p.locator(".la-ws-modal").count(), focus: await p.evaluate(() => document.activeElement.ariaLabel || document.activeElement.tagName) }); await p.screenshot({ path: `${OUT}/workspaces-deleted-open.png` });
  log("engagement kept", await p.evaluate(async (id) => (await import("/src/store/engagementsStore.ts")).loadEngagements().some((e) => e.id === id), code));
  const k = p.locator(".la-ws-open").nth(1); await k.focus(); await p.keyboard.press("Tab"); const f1 = await p.evaluate(() => document.activeElement.ariaLabel); await p.keyboard.press("Tab"); const f2 = await p.evaluate(() => document.activeElement.ariaLabel); await p.keyboard.press("Enter"); await p.waitForTimeout(300); log("keyboard", [f1, f2, await p.locator(".la-del-dlg").count()]);
};
const threads = async () => {
  const p = await open("Threads"); const row = p.locator(".la-rail .luka-thread-item").nth(2), name = await row.innerText(); await row.hover(); await row.getByRole("button", { name: "Delete" }).click(); await p.waitForTimeout(300); log("thread dialog", await p.locator(".la-del-dlg").innerText()); await p.locator(".la-del-btn").click(); await p.waitForTimeout(300); log("thread deleted", { gone: !(await p.locator(".la-rail").innerText()).includes(name.trim()), toast: await p.getByText("Thread deleted").count() });
};
const peek = async () => {
  const p = await open("Workspaces", false); const rail = await p.locator(".la-rail").first().boundingBox();
  await p.mouse.move(rail.x + 20, rail.y + 330, { steps: 4 }); await p.waitForTimeout(900); log("hover-open rows", await p.locator(".la-ws-row:visible").count());
  const row = p.locator(".la-ws-row:visible").nth(1); await row.hover(); await p.waitForTimeout(250); log("hover-open", { ...(await acts(row)), ...(await fits(row)) }); await p.screenshot({ path: `${OUT}/workspaces-hover-open.png` });
  const code = await row.locator(".la-ws-code").innerText(); await row.getByRole("button", { name: "Pin", exact: true }).click(); await p.waitForTimeout(300); log("hover-open pin", { stillOpen: await p.locator(".la-ws-row:visible").count() > 0, pinned: await p.locator('section[aria-label="Pinned"] .la-ws-code').allInnerTexts(), code });
};
const r = await Promise.allSettled([same(), work(), threads(), peek()]);
r.forEach((x) => x.reason && console.log("FAIL", String(x.reason).split("\n").slice(0, 4).join(" ")));
console.log("console errors:", [...new Set(errors)]); process.exit(0);
