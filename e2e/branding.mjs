import { chromium } from "playwright-core";
import sp from "@sparticuz/chromium";
const base = "http://localhost:3000", rnd = Math.random().toString(36).slice(2, 7);
const browser = await chromium.launch({ executablePath: await sp.executablePath(), args: sp.args, headless: true });
const ctx = await browser.newContext(), P = await ctx.newPage(); P.setDefaultTimeout(15000);
let n = 0; const ok = (s) => console.log(`PASS ${++n}. ${s}`);
async function register(p, u) {
  await p.goto(base + "/auth"); await p.getByRole("button", { name: "I'm new here" }).click();
  await p.getByLabel("Full name").fill(u.name); await p.getByLabel("Neighbourhood or college").fill("Kochi"); await p.getByLabel("Email").fill(u.email);
  await p.getByLabel("Password", { exact: true }).fill("password123"); await p.getByLabel("Confirm password").fill("password123");
  await p.getByLabel("I accept the terms of use").check(); await p.getByRole("button", { name: "Create account" }).click(); await p.getByRole("heading", { name: `Hello, ${u.name}` }).waitFor();
}
try {
  for (const path of ["/", "/explore", "/auth"]) { await P.goto(base + path); const t = await P.locator("body").innerText(); if (/BorrowBuddy/i.test(t) || !/BorrowSpace/.test(t)) throw new Error(`branding wrong on ${path}`); }
  if (!/BorrowSpace/.test(await P.title())) throw new Error("title"); await P.getByRole("link", { name: "BorrowSpace home" }).waitFor(); ok("BorrowSpace name and logo appear on home, explore and sign-in; no BorrowBuddy text remains");
  const icon = await fetch(base + "/icon.svg"); if (icon.status !== 200 || !/svg/.test(icon.headers.get("content-type"))) throw new Error("favicon"); if (!(await P.locator('link[rel="icon"]').count())) throw new Error("no icon link"); ok("favicon is served and linked");
  const bg = () => P.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (await bg() !== "rgb(8, 11, 20)") throw new Error("dark default expected, got " + await bg());
  await P.getByRole("button", { name: "Switch to light theme" }).click(); if (await bg() !== "rgb(244, 246, 251)") throw new Error("light background not applied");
  await P.reload(); if (await bg() !== "rgb(244, 246, 251)") throw new Error("theme lost on reload"); await P.goto(base + "/explore"); if (await bg() !== "rgb(244, 246, 251)") throw new Error("theme lost on navigation"); ok("light theme applies, and persists across reload and pages");
  const ink = await P.evaluate(() => getComputedStyle(document.querySelector("h1")).color); if (ink === "rgb(248, 250, 252)") throw new Error("headline would be white on white");
  await P.getByRole("button", { name: "Switch to dark theme" }).click(); await P.reload(); if (await bg() !== "rgb(8, 11, 20)") throw new Error("dark not restored"); ok("switching back to dark persists");
  const reduced = await browser.newContext({ reducedMotion: "reduce" }), R = await reduced.newPage(); await R.goto(base + "/explore"); await R.getByRole("heading", { name: "Explore items" }).waitFor(); ok("pages render with reduced motion on");
  const mk = async (u) => { const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(15000); await register(p, u); return p; };
  const X = await mk({ name: `Xan ${rnd}`, email: `xan${rnd}@t.dev` }); await mk({ name: `Aaa ${rnd}`, email: `aaa${rnd}@t.dev` }); await mk({ name: `Bbb ${rnd}`, email: `bbb${rnd}@t.dev` });
  const box = X.getByLabel("Find people"); await box.fill(rnd); await X.getByTestId("search-results").locator("li").nth(1).waitFor();
  await box.press("ArrowDown"); await box.press("ArrowDown"); await X.locator('[data-active="true"]').getByText(`Bbb ${rnd}`).waitFor(); await box.press("ArrowUp"); await X.locator('[data-active="true"]').getByText(`Aaa ${rnd}`).waitFor(); ok("arrow keys move the highlighted result");
  await box.press("ArrowDown"); await box.press("Enter"); await X.waitForURL(/\/profile\//); await X.getByRole("heading", { name: `Bbb ${rnd}` }).waitFor(); ok("Enter opens the highlighted person's profile");
  await box.fill(rnd); await X.getByTestId("search-results").waitFor(); await box.press("Escape"); await X.getByTestId("search-results").waitFor({ state: "detached" }); ok("Escape closes the results");
  console.log(`\nALL ${n} CHECKS PASSED`);
} catch (e) { console.log(`FAIL after ${n} passed: ${e.message.split("\n")[0]}`); await P.screenshot({ path: "/tmp/bt/fail.png" }); process.exitCode = 1; }
await browser.close();
