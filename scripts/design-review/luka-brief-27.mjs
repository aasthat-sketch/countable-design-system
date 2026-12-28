// Luka brief 27: Read aloud, connectors and the needs-attention badge hidden behind flags; review panel can show each one.
// Usage: node scripts/design-review/luka-brief-27.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-27";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {} };
const step = async (n, fn) => { try { await fn(); } catch (e) { out.fails[n] = String(e).split("\n").slice(0, 3).join(" "); } };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => { localStorage.setItem("luka-intro-seen-v1", "1"); if (!localStorage.getItem("luka-dev-hidden-v1")) localStorage.setItem("luka-dev-hidden-v1", "0"); });
const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e).slice(0, 200)));
await p.goto(`${BASE}/dashboard`, { waitUntil: "load" });
const panel = p.locator(".luka-dev"); await panel.waitFor();
const clip = async (f, loc, pad = 12) => { const r = await loc.boundingBox(); await p.screenshot({ path: `${OUT}/${f}.png`, clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2 } }); };
const full = (f) => p.screenshot({ path: `${OUT}/${f}.png` });
const away = async () => { await p.mouse.move(620, 420); await p.waitForTimeout(400); };
// DOM click: the panel can sit over Luka's own rail
const flag = async (label, v) => { await panel.getByRole("radiogroup", { name: label, exact: true }).getByRole("radio", { name: v, exact: true }).click(); await away(); };
const button = async (v) => { await panel.getByRole("radiogroup", { name: "Ask Luka button" }).getByRole("radio", { name: v, exact: true }).click(); await away(); };
const buttonOpts = () => panel.getByRole("radiogroup", { name: "Ask Luka button" }).getByRole("radio").allTextContents();
const badge = () => p.evaluate(() => ({ badge: document.querySelectorAll(".luka-pill-badge").length, cls: document.querySelector(".luka-pill").className, aria: document.querySelector(".luka-pill").getAttribute("aria-label") }));
const pill = p.locator(".luka-pill");

await step("panel", async () => {
  out.panel = (await panel.innerText()).replace(/\n+/g, " | ");
  out.panelOn = await panel.locator("button.is-on").allTextContents();
  out.rows = await panel.evaluate((el) => { const g = [...el.querySelectorAll(".luka-dev-group")].pop(); const r = [...g.querySelectorAll(".luka-dev-row")].map((x) => x.getBoundingClientRect()); const l = [...g.querySelectorAll(".luka-dev-label")]; return { gaps: r.slice(1).map((x, i) => Math.round(x.top - r[i].bottom)), labelOverflow: l.map((x) => x.scrollWidth > x.clientWidth || x.getBoundingClientRect().height > 20), inView: el.getBoundingClientRect().top > 0 }; });
  await away(); await clip("5-panel-hidden-for-now", panel);
});
await step("badge", async () => {
  out.badgeOff = { opts: await buttonOpts(), ...(await badge()) }; await clip("4-ask-luka-no-dot", pill, 24);
  await flag("Needs-attention badge", "On"); await button("Needs attention");
  out.badgeOn = { opts: await buttonOpts(), ...(await badge()) }; await clip("on-3-ask-luka-dot", pill, 24); await clip("on-3-panel", panel);
  // Turning the flag off while previewing it falls back to Live
  await flag("Needs-attention badge", "Off");
  out.badgeOffAgain = { ...(await badge()), selected: await panel.getByRole("radiogroup", { name: "Ask Luka button" }).locator(".is-on").allTextContents() };
  for (const s of ["Working", "Open", "Closed"]) { await button(s); (out.states ??= {})[s] = (await badge()).cls; }
  await button("Live");
});
await step("reply", async () => {
  await pill.click(); const t = p.locator(".luka-alive textarea").last(); await t.waitFor(); await p.waitForTimeout(900);
  const row = p.locator(".luka-alive .la-msg-acts.is-luka").first();
  await t.click(); await t.fill("Reconcile the bank account for October"); await p.keyboard.press("Enter");
  await row.waitFor({ timeout: 30000 }); await p.waitForTimeout(1500);
  const acts = () => row.evaluate((el) => { const r = [...el.querySelectorAll(".la-msg-act")]; const q = r.map((x) => x.getBoundingClientRect()); return { labels: r.map((x) => x.getAttribute("aria-label")), gaps: q.slice(1).map((x, i) => Math.round((x.left - q[i].right) * 10) / 10) }; });
  await row.scrollIntoViewIfNeeded(); await away();
  out.replyOff = await acts(); await clip("1-reply-actions", row, 40);
  await flag("Read aloud", "On"); out.replyOn = await acts(); await clip("on-1-reply-actions", row, 40);
  await flag("Read aloud", "Off"); out.replyOffAgain = await acts();
});
await step("attach", async () => {
  const menu = p.locator(".la-attach-menu"), btn = p.locator('.luka-alive [aria-label="Attach files"]').last();
  const read = () => menu.evaluate((el) => ({ rows: [...el.querySelectorAll(".la-menu-row")].map((r) => r.innerText.replace(/\n+/g, " / ")), dividers: el.querySelectorAll(".la-menu-div").length, last: el.lastElementChild.className, bottomPad: Math.round(el.getBoundingClientRect().bottom - el.lastElementChild.getBoundingClientRect().bottom) }));
  await btn.click(); await p.waitForTimeout(500); out.attachOff = await read(); await away(); await clip("3-attach-menu", menu, 24);
  await btn.click(); await p.waitForTimeout(400); await flag("Connectors", "On");
  await btn.click(); await p.waitForTimeout(1500); out.attachOn = await read(); await away(); await clip("on-2-attach-menu", menu, 24);
  await btn.click(); await p.waitForTimeout(400); await flag("Connectors", "Off");
});
await step("settings", async () => {
  const dlg = p.getByRole("dialog").last();
  const has = () => p.getByText("Show Read aloud").count();
  const open = async () => { await p.locator('.luka-alive button[aria-label="Settings"]:visible').first().dispatchEvent("click"); await p.getByText("Show suggestions").waitFor({ timeout: 8000 }); await p.waitForTimeout(600); };
  await open(); await away(); out.settingsOff = await has();
  const end = p.getByText("Show suggestions"); await end.scrollIntoViewIfNeeded(); await full("2-settings-general");
  await p.evaluate(() => [...document.querySelectorAll('.luka-dev [aria-label="Read aloud"] button')].pop().click()); await p.waitForTimeout(500);
  out.settingsOn = await has(); await p.getByText("Show Read aloud").evaluate((e) => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(300); await full("on-1-settings-general");
});
await b.close();
console.log(JSON.stringify(out, null, 1));
