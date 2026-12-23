import { chromium } from "playwright-core";
import sp from "@sparticuz/chromium";
import { execSync } from "child_process";
const base = "http://localhost:3000", rnd = Math.random().toString(36).slice(2, 7);
const browser = await chromium.launch({ executablePath: await sp.executablePath(), args: sp.args, headless: true });
const mk = async () => { const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(15000); return p; };
const [owner, reporter, admin, again] = [await mk(), await mk(), await mk(), await mk()];
const U = (k) => ({ name: `${k} ${rnd}`, email: `${k.toLowerCase()}${rnd}@t.dev` }), uo = U("Owner"), ur = U("Reporter"), ua = U("Admin");
const title = `Camera bag ${rnd}`; let n = 0, cur = owner;
const ok = (s) => console.log(`PASS ${++n}. ${s}`);
const eq = (a, b, s) => { if (a !== b) throw new Error(`${s}: expected ${b}, got ${a}`); };
const api = async (path, method = "GET", body, token) => { const r = await fetch(base + "/api" + path, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json", "x-requested-with": "borrowspace", ...(token && { authorization: `Bearer ${token}` }) } }); return { status: r.status, json: await r.json().catch(() => null) }; };
async function register(p, u) {
  cur = p; await p.goto(base + "/auth"); await p.getByRole("button", { name: "I'm new here" }).click();
  await p.getByLabel("Full name").fill(u.name); await p.getByLabel("Neighbourhood or college").fill("Kochi"); await p.getByLabel("Email").fill(u.email);
  await p.getByLabel("Password", { exact: true }).fill("password123"); await p.getByLabel("Confirm password").fill("password123");
  await p.getByLabel("I accept the terms of use").check(); await p.getByRole("button", { name: "Create account" }).click();
  await p.getByRole("heading", { name: `Hello, ${u.name}` }).waitFor();
}
try {
  for (const [p, u] of [[owner, uo], [reporter, ur], [admin, ua]]) await register(p, u);
  cur = owner; await owner.getByLabel("Item title").fill(title); await owner.getByLabel("Approximate location").fill("Kochi");
  await owner.getByLabel("Maximum days").fill("5"); await owner.getByLabel("Description").fill("A padded bag for a camera and two lenses");
  await owner.getByRole("button", { name: "Publish listing" }).click(); await owner.getByText("Listing saved").waitFor(); ok("owner published a listing");
  cur = reporter; await reporter.goto(base + "/explore"); await reporter.getByLabel("Search").fill(title); await reporter.getByRole("link", { name: new RegExp(title) }).click();
  await reporter.getByText("Report this listing").click(); await reporter.getByLabel("Reason").fill(`The description does not match the photos ${rnd}`);
  await reporter.getByRole("button", { name: "Send report" }).click(); await reporter.getByText("Report sent").waitFor(); ok("reporter filed a report from the listing page");
  cur = reporter; await reporter.goto(base + "/admin"); await reporter.getByText("Admins only").waitFor(); ok("a normal user sees 'Admins only' on /admin");
  const rt = (await api("/auth/login", "POST", { email: ur.email, password: "password123" })).json.accessToken;
  eq((await api("/admin/dashboard", "GET", null, rt)).status, 403, "api"); ok("the admin API refuses a normal user (403)");
  execSync(`node scripts/makeAdmin.js ${ua.email}`, { cwd: "/home/claude/borrowspace/backend", stdio: "pipe" });
  cur = admin; await admin.goto(base + "/admin"); await admin.getByRole("heading", { name: "Reports and disputes" }).waitFor(); ok("promoted account sees the admin dashboard");
  await admin.getByText(`The description does not match the photos ${rnd}`).waitFor(); ok("admin sees the report");
  await admin.getByLabel("Resolution note").first().fill(`Owner will fix the photos ${rnd}`);
  await admin.getByRole("button", { name: "Resolve" }).first().click(); await admin.getByText(`Resolution: Owner will fix the photos ${rnd}`).waitFor(); ok("admin resolved the report");
  const nt = (await api("/notifications", "GET", null, rt)).json.items.map((i) => i.text).join(" | ");
  if (!/report is now resolved/.test(nt)) throw new Error("reporter was not notified"); ok("reporter received a notification");
  const card = admin.locator("li", { hasText: title }); await card.getByRole("button", { name: "Remove" }).click(); await card.getByText("Removed").waitFor(); ok("admin removed the listing");
  cur = reporter; await reporter.goto(base + "/explore"); await reporter.getByLabel("Search").fill(title); await reporter.getByText("No items match").waitFor(); ok("removed listing no longer appears in search");
  cur = admin; await admin.getByLabel("Search users").fill(uo.email);
  const row = admin.locator("li", { hasText: uo.email }); await row.getByRole("button", { name: "Suspend" }).click(); await row.getByText("suspended").waitFor(); ok("admin suspended the owner");
  cur = again; await again.goto(base + "/auth"); await again.getByLabel("Email").fill(uo.email); await again.getByLabel("Password", { exact: true }).fill("password123");
  await again.getByRole("button", { name: "Sign in" }).click(); await again.getByRole("alert").getByText("This account is suspended").waitFor(); ok("suspended user cannot sign in");
  await row.getByRole("button", { name: "Restore" }).click(); await row.getByText("active").waitFor();
  await again.getByRole("button", { name: "Sign in" }).click(); await again.getByRole("heading", { name: `Hello, ${uo.name}` }).waitFor(); ok("restored user can sign in again");
  console.log(`\nALL ${n} CHECKS PASSED`);
} catch (e) { console.log(`FAIL after ${n} passed: ${e.message.split("\n")[0]}`); await cur.screenshot({ path: "/tmp/bt/fail.png" }); process.exitCode = 1; }
await browser.close();
