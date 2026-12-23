import { chromium } from "playwright-core";
import sp from "@sparticuz/chromium";
import { execSync } from "child_process";
const base = "http://localhost:3000", rnd = Math.random().toString(36).slice(2, 7);
const browser = await chromium.launch({ executablePath: await sp.executablePath(), args: sp.args, headless: true });
const mk = async () => { const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(15000); return p; };
const [A, B1, B2, ADM] = [await mk(), await mk(), await mk(), await mk()];
const U = (k) => ({ name: `${k} ${rnd}`, email: `${k.toLowerCase()}${rnd}@t.dev` }), ua = U("Amy"), ub = U("Bo"), uadm = U("Root");
let n = 0, cur = A; const ok = (s) => console.log(`PASS ${++n}. ${s}`);
const api = async (path, method = "GET", body, token) => { const r = await fetch(base + "/api" + path, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json", "x-requested-with": "borrowspace", ...(token && { authorization: `Bearer ${token}` }) } }); return { status: r.status, json: await r.json().catch(() => null) }; };
const login = async (u) => (await api("/auth/login", "POST", { email: u.email, password: "password123" })).json.accessToken;
async function register(p, u) {
  cur = p; await p.goto(base + "/auth"); await p.getByRole("button", { name: "I'm new here" }).click();
  await p.getByLabel("Full name").fill(u.name); await p.getByLabel("Neighbourhood or college").fill("Kochi"); await p.getByLabel("Email").fill(u.email);
  await p.getByLabel("Password", { exact: true }).fill("password123"); await p.getByLabel("Confirm password").fill("password123");
  await p.getByLabel("I accept the terms of use").check(); await p.getByRole("button", { name: "Create account" }).click(); await p.getByRole("heading", { name: `Hello, ${u.name}` }).waitFor();
}
async function signIn(p, u) { cur = p; await p.goto(base + "/auth"); await p.getByLabel("Email").fill(u.email); await p.getByLabel("Password", { exact: true }).fill("password123"); await p.getByRole("button", { name: "Sign in" }).click(); }
try {
  await register(A, ua); await register(B1, ub); await register(ADM, uadm); execSync(`node scripts/makeAdmin.js ${uadm.email}`, { cwd: "/home/claude/borrowspace/backend", stdio: "pipe" });
  await signIn(B2, ub); await B2.getByRole("heading", { name: `Hello, ${ub.name}` }).waitFor(); ok("Bo is signed in on two independent browser sessions; Amy and an admin are signed in too");
  const bId = (await api("/auth/me", "GET", null, await login(ub))).json._id, oldToken = await login(ub); await api(`/messages/${bId}`, "POST", { text: "hello Bo" }, await login(ua));
  for (const p of [B1, B2]) { cur = p; await p.goto(base + "/messages"); await p.getByText("Live", { exact: true }).waitFor(); await p.getByRole("button", { name: new RegExp(ua.name) }).waitFor(); }
  cur = B1; await B1.getByRole("button", { name: new RegExp(ua.name) }).click(); await B1.locator("li[title]", { hasText: "hello Bo" }).waitFor(); ok("both of Bo's sessions hold a live connection and received Amy's message");
  cur = ADM; await ADM.goto(base + "/admin"); await ADM.getByLabel("Search users").fill(ub.email); const row = ADM.locator("li", { hasText: ub.email });
  await row.getByRole("button", { name: "Suspend" }).click(); await row.getByText("suspended").waitFor(); ok("admin suspended Bo");
  for (const [p, s] of [[B1, "session 1"], [B2, "session 2"]]) { cur = p; await p.getByText("Offline", { exact: true }).waitFor(); } ok("both of Bo's open sockets were disconnected immediately");
  cur = B1; await B1.getByLabel("Message", { exact: true }).fill("can I still talk?"); await B1.getByRole("button", { name: "Send" }).click(); await B1.getByRole("alert").getByText("This account is suspended").waitFor(); ok("sending from the already-open page is refused");
  if ((await api("/auth/me", "GET", null, oldToken)).status !== 403) throw new Error("old access token still works"); ok("Bo's access token issued before the suspension is rejected at once (403)");
  cur = B2; await B2.reload(); await B2.waitForURL(/\/auth/); ok("reloading the second session ends it: its refresh token was invalidated");
  const B3 = await mk(); await signIn(B3, ub); cur = B3; await B3.getByRole("alert").getByText("This account is suspended").waitFor(); ok("signing in again is refused");
  await new Promise((r) => setTimeout(r, 4000)); await B1.getByText("Offline", { exact: true }).waitFor(); ok("the old connection does not silently reconnect");
  cur = ADM; await row.getByRole("button", { name: "Restore" }).click(); await row.getByText("active").waitFor();
  const B4 = await mk(); await signIn(B4, ub); cur = B4; await B4.getByRole("heading", { name: `Hello, ${ub.name}` }).waitFor(); await B4.goto(base + "/messages"); await B4.getByText("Live", { exact: true }).waitFor(); ok("after restoring, Bo can sign in and connect again");
  console.log(`\nALL ${n} CHECKS PASSED`);
} catch (e) { console.log(`FAIL after ${n} passed: ${e.message.split("\n")[0]}`); await cur.screenshot({ path: "/tmp/bt/fail.png" }); process.exitCode = 1; }
await browser.close();
