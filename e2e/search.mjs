import { chromium } from "playwright-core";
import sp from "@sparticuz/chromium";
const base = "http://localhost:3000", rnd = Math.random().toString(36).slice(2, 7);
const browser = await chromium.launch({ executablePath: await sp.executablePath(), args: sp.args, headless: true });
const mk = async (viewport) => { const p = await (await browser.newContext(viewport && { viewport })).newPage(); p.setDefaultTimeout(15000); return p; };
const [X, Y, anon] = [await mk(), await mk(), await mk()];
const ux = { name: `Xena ${rnd}`, email: `xena${rnd}@t.dev` }, uy = { name: `Yuri ${rnd}`, email: `yuri${rnd}@t.dev` }, uname = `yuri_${rnd}`;
let n = 0, cur = X;
const ok = (s) => console.log(`PASS ${++n}. ${s}`);
const api = async (path, method = "GET", body, token) => { const r = await fetch(base + "/api" + path, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json", "x-requested-with": "borrowspace", ...(token && { authorization: `Bearer ${token}` }) } }); return { status: r.status, json: await r.json().catch(() => null) }; };
const login = async (u) => (await api("/auth/login", "POST", { email: u.email, password: "password123" })).json.accessToken;
async function register(p, u) {
  cur = p; await p.goto(base + "/auth"); await p.getByRole("button", { name: "I'm new here" }).click();
  await p.getByLabel("Full name").fill(u.name); await p.getByLabel("Neighbourhood or college").fill("Thrissur"); await p.getByLabel("Email").fill(u.email);
  await p.getByLabel("Password", { exact: true }).fill("password123"); await p.getByLabel("Confirm password").fill("password123");
  await p.getByLabel("I accept the terms of use").check(); await p.getByRole("button", { name: "Create account" }).click();
  await p.getByRole("heading", { name: `Hello, ${u.name}` }).waitFor();
}
const msg = (p, t) => p.locator("li[title]", { hasText: t });
try {
  await register(X, ux); await register(Y, uy); ok("registered two users who have never interacted");
  cur = anon; await anon.goto(base + "/explore"); await anon.getByRole("link", { name: "Sign in" }).waitFor();
  if (await anon.getByLabel("Find people").count()) throw new Error("search shown to signed-out visitors"); ok("signed-out visitors do not get the people search");
  cur = Y; await Y.goto(base + "/profile"); await Y.getByLabel("Username").fill(uname); await Y.getByLabel("Bio").fill("I repair bikes");
  await Y.getByRole("button", { name: "Save profile" }).click(); await Y.getByText("Profile saved").waitFor(); await Y.goto(base + "/messages"); await Y.getByText("Live", { exact: true }).waitFor();
  cur = X; await X.goto(base + "/dashboard"); const box = X.getByLabel("Find people");
  await box.fill(`zzzqq${rnd}`); await X.getByText("No one found.").waitFor(); ok("global search shows an empty state");
  await box.fill(uname); const hit = X.getByTestId("search-results").getByRole("button", { name: new RegExp(uy.name) });
  for (const t of [uy.name, `@${uname}`, "Thrissur", "No reviews"]) await hit.getByText(t).first().waitFor();
  ok("typing a username shows name, username, general location and rating (debounced, live)");
  await hit.click(); await X.waitForURL(/\/profile\//);
  for (const t of ["I repair bikes", "No reviews yet", "Items lent", "Items borrowed", "Completed exchanges", "Member since", "Not friends yet"]) await X.getByText(t).first().waitFor();
  for (const b of ["Add friend", "Message", "Report user"]) await X.getByText(b, { exact: true }).first().waitFor(); ok("clicking opens the full public profile with Add friend, Message and Report user");
  await X.getByRole("button", { name: "Add friend" }).click(); await X.getByText("Friend request sent").waitFor(); ok("friend request sent from the profile");
  cur = Y; await Y.getByRole("tab", { name: /Requests \(1\)/ }).waitFor(); ok("Yuri saw the request live");
  cur = X; await X.getByRole("button", { name: "Message", exact: true }).click(); await X.waitForURL(/messages/); await X.getByLabel("Message", { exact: true }).fill("hi from Xena"); await X.getByRole("button", { name: "Send" }).click(); await msg(X, "hi from Xena").waitFor();
  cur = Y; await Y.getByRole("tab", { name: "Messages" }).click(); await Y.getByRole("button", { name: new RegExp(ux.name) }).click(); await msg(Y, "hi from Xena").waitFor(); ok("search, profile, friend request and messaging worked between strangers");
  const M = await mk({ width: 375, height: 700 }); cur = M; await M.goto(base + "/auth"); await M.getByLabel("Email").fill(ux.email); await M.getByLabel("Password", { exact: true }).fill("password123");
  await M.getByRole("button", { name: "Sign in" }).click(); await M.waitForURL(/dashboard/); await M.getByLabel("Find people").fill(uname);
  await M.getByTestId("search-results").getByRole("button", { name: new RegExp(uy.name) }).click(); await M.waitForURL(/\/profile\//); await M.getByText("Friend request sent").waitFor(); ok("works on a 375px mobile screen, with the relationship status shown");
  // pagination: 21 people become Yuri's friends
  const pals = []; for (let i = 1; i <= 21; i++) { const p = { name: `Pal ${String(i).padStart(2, "0")} ${rnd}`, email: `pal${i}${rnd}@t.dev` };
    const r = await api("/auth/register", "POST", { ...p, password: "password123", location: "Thrissur", acceptTerms: true }); pals.push(r.json.accessToken); }
  const ty = await login(uy), yId = (await api("/auth/me", "GET", null, ty)).json._id;
  for (const t of pals) await api(`/friends/${yId}`, "POST", undefined, t);
  const incoming = (await api("/friends/requests", "GET", null, ty)).json.incoming.filter((r) => r.user.name.startsWith("Pal ")).sort((a, b) => a.user.name.localeCompare(b.user.name));
  for (const r of incoming) await api(`/friends/${r._id}/accept`, "PATCH", undefined, ty);
  cur = Y; await Y.reload(); await Y.getByRole("tab", { name: "Friends" }).click(); await Y.getByText("Page 1").waitFor();
  await Y.getByRole("button", { name: new RegExp(`Pal 21 ${rnd}`) }).waitFor(); if (await Y.getByRole("button", { name: new RegExp(`Pal 01 ${rnd}`) }).count()) throw new Error("page 1 should not hold the oldest friend");
  await Y.getByRole("button", { name: "Next" }).click(); await Y.getByText("Page 2").waitFor(); await Y.getByRole("button", { name: new RegExp(`Pal 01 ${rnd}`) }).waitFor();
  await Y.getByRole("button", { name: "Previous" }).click(); await Y.getByText("Page 1").waitFor(); ok("friend list paginates in the browser (20 per page, Next and Previous)");
  cur = X; await X.goto(base + "/dashboard"); await X.getByLabel("Find people").fill(rnd); const rows = X.getByTestId("search-results").locator("li");
  await rows.first().waitFor(); const first = await rows.count(); await X.getByRole("button", { name: "Load more" }).click(); await X.waitForFunction((c) => document.querySelectorAll('[data-testid="search-results"] li').length > c, first);
  if (first !== 8) throw new Error(`expected 8 results on the first page, got ${first}`); ok("global search paginates with Load more (8 per page)");
  console.log(`\nALL ${n} CHECKS PASSED`);
} catch (e) { console.log(`FAIL after ${n} passed: ${e.message.split("\n")[0]}`); await cur.screenshot({ path: "/tmp/bt/fail.png" }); process.exitCode = 1; }
await browser.close();
