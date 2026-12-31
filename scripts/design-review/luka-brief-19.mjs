// Luka brief 19: usage in thread credits (rail dial, popover), Settings › Usage by role, Manage billing.
// Usage: node scripts/design-review/luka-brief-19.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const BASE = process.argv[2] || "http://localhost:5174";
const OUT = "design-review/luka-brief-19";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const out = { errors: [], fails: {}, foot: {}, roles: {} };
const step = async (name, fn) => { try { await fn(); } catch (e) { out.fails[name] = String(e).split("\n")[0]; } };
const open = async ({ q = "", role = "super-admin" } = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((r) => { localStorage.setItem("luka-intro-seen-v1", "1"); sessionStorage.setItem("luka-dev-v1", JSON.stringify({ role: r })); }, role);
  const p = await ctx.newPage(); p.on("pageerror", (e) => out.errors.push(String(e)));
  await p.goto(`${BASE}/dashboard${q}`, { waitUntil: "load" });
  await p.locator(".luka-pill").click({ timeout: 60000 });
  await p.locator(".luka-alive textarea").last().waitFor({ timeout: 60000 }); await p.waitForTimeout(700);
  await p.locator('.luka-alive [aria-label="Keep sidebar open"]').first().click(); await p.waitForTimeout(500);
  return { ctx, p };
};
const btnSel = '.luka-alive .la-rail-foot button.la-usage-b';

// 1. Rail footer: low, approaching, near the limit
for (const [lvl, pct] of [["low", 25], ["approaching", 70], ["near", 92]]) {
  await step(`foot-${lvl}`, async () => {
    const { ctx, p } = await open({ q: `?usagePct=${pct}` });
    const btn = p.locator(btnSel);
    out.foot[lvl] = await btn.evaluate((el) => ({ label: el.querySelector(".la-foot-txt")?.textContent, aria: el.getAttribute("aria-label"), dial: el.querySelector(".la-usage-dial").getAttribute("class"), arc: getComputedStyle(el.querySelector(".la-usage-dial-arc")).stroke }));
    await btn.hover(); await p.waitForTimeout(700);
    out.foot[lvl].tip = await p.locator("[role=tooltip]").last().textContent().catch(() => null);
    const f = await p.locator(".luka-alive .la-rail-foot").boundingBox();
    await p.screenshot({ path: `${OUT}/1-foot-${lvl}.png`, clip: { x: f.x, y: f.y - 44, width: f.width, height: f.height + 44 } });
    await ctx.close();
  });
}

// 2. Usage popover, See all → Settings › Usage
await step("popover", async () => {
  const { ctx, p } = await open();
  await p.locator(btnSel).click(); await p.waitForTimeout(400);
  const pop = p.locator(".la-usage-mini");
  out.popover = (await pop.innerText()).replace(/\n+/g, " | ");
  const r = await pop.boundingBox(), f = await p.locator(".luka-alive .la-rail-foot").boundingBox();
  await p.screenshot({ path: `${OUT}/2-usage-popover.png`, clip: { x: f.x, y: r.y - 12, width: r.x + r.width - f.x + 12, height: Math.max(r.y + r.height, f.y + f.height) - r.y + 24 } });
  await pop.getByRole("button", { name: /See all/ }).click(); await p.waitForTimeout(700);
  out.seeAll = { url: p.url(), settingsTab: await p.locator('[role=tab][data-state=active]').first().textContent().catch(() => null) };
  await ctx.close();
});

// 3. Settings › Usage by role
for (const role of ["super-admin", "admin", "general", "basic", "cms"]) {
  await step(`role-${role}`, async () => {
    const { ctx, p } = await open({ role });
    await p.locator(".luka-alive .la-foot-txt", { hasText: "Settings" }).first().click(); await p.waitForTimeout(600);
    await p.getByRole("tab", { name: "Usage" }).click(); await p.waitForTimeout(500);
    const panel = p.locator('[role=tabpanel][data-state=active]');
    out.roles[role] = { text: (await panel.innerText()).replace(/\n+/g, " | "), team: await panel.getByText("Usage by team member").count(), billing: await panel.getByText("Manage billing").count() };
    if (["super-admin", "admin", "basic"].includes(role)) await p.locator("[role=dialog]").last().screenshot({ path: `${OUT}/3-settings-usage-${role}.png` });
    if (role === "super-admin") {
      // 4. Manage billing leaves Luka for the billing page
      await panel.getByText("Manage billing").click(); await p.waitForTimeout(1200);
      out.billing = { url: p.url().replace(BASE, ""), lukaOpen: await p.locator(".luka-alive").count(), heading: await p.locator("main h1, main h2").first().textContent().catch(() => null) };
      await p.screenshot({ path: `${OUT}/4-manage-billing-page.png` });
    }
    await ctx.close();
  });
}

const fig = (f, cap, z = 0.5) => `<figure style="margin:0"><figcaption style="margin:0 0 8px">${cap}</figcaption><img src="file://${resolve(`${OUT}/${f}`)}" style="zoom:${z};border:1px solid #eee;border-radius:6px"></figure>`;
writeFileSync("/tmp/luka-b19-sheet.html", `<html><body style="margin:0;padding:24px;background:#fff;font:600 14px system-ui;color:#181b1f;display:grid;gap:28px">
<div style="display:flex;gap:24px;align-items:flex-end">${fig("1-foot-low.png", "Rail footer: low")}${fig("1-foot-approaching.png", "Approaching")}${fig("1-foot-near.png", "Near the limit")}${fig("2-usage-popover.png", "Usage popover")}</div>
<div style="display:flex;gap:24px;align-items:flex-start">${fig("3-settings-usage-super-admin.png", "Settings › Usage: Super admin", 0.4)}${fig("3-settings-usage-admin.png", "Admin", 0.4)}${fig("3-settings-usage-basic.png", "Basic", 0.4)}</div>
<div>${fig("4-manage-billing-page.png", "Manage billing → /settings/billing/ai (Luka closed)", 0.3)}</div></body></html>`);
const sp = await (await b.newContext({ viewport: { width: 1300, height: 800 }, deviceScaleFactor: 2 })).newPage();
await sp.goto("file:///tmp/luka-b19-sheet.html"); await sp.waitForTimeout(500);
await sp.screenshot({ path: `${OUT}/brief-19-sheet.png`, fullPage: true });
await b.close();
console.log(JSON.stringify(out, null, 1));
