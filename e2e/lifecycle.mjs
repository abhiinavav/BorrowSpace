import { chromium } from "playwright-core";
import sp from "@sparticuz/chromium";
const base = "http://localhost:3000", rnd = Math.random().toString(36).slice(2, 7);
const today = new Date().toISOString().slice(0, 10), plus = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const browser = await chromium.launch({ executablePath: await sp.executablePath(), args: sp.args, headless: true });
const mk = async () => { const p = await (await browser.newContext({ timezoneId: "UTC" })).newPage(); p.setDefaultTimeout(15000); return p; };
const [owner, borrower, outsider, anon] = [await mk(), await mk(), await mk(), await mk()];
const U = (k) => ({ name: `${k} ${rnd}`, email: `${k}${rnd}@t.dev` }), uo = U("Owner"), ub = U("Borrower"), ux = U("Outsider");
const title = `Lens kit ${rnd}`; let n = 0, cur = owner;
const ok = (s) => console.log(`PASS ${++n}. ${s}`);
const eq = (a, b, s) => { if (a !== b) throw new Error(`${s}: expected ${b}, got ${a}`); };
async function register(p, u) {
  cur = p; await p.goto(base + "/auth"); await p.getByRole("button", { name: "I'm new here" }).click();
  await p.getByLabel("Full name").fill(u.name); await p.getByLabel("Neighbourhood or college").fill("Kochi"); await p.getByLabel("Email").fill(u.email);
  await p.getByLabel("Password", { exact: true }).fill("password123"); await p.getByLabel("Confirm password").fill("password123");
  await p.getByLabel("I accept the terms of use").check(); await p.getByRole("button", { name: "Create account" }).click();
  await p.getByRole("heading", { name: `Hello, ${u.name}` }).waitFor();
}
const api = async (path, method = "GET", body, token) => {
  const r = await fetch(base + "/api" + path, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json", "x-requested-with": "borrowspace", ...(token && { authorization: `Bearer ${token}` }) } });
  return { status: r.status, json: await r.json().catch(() => null) };
};
const login = async (u) => (await api("/auth/login", "POST", { email: u.email, password: "password123" })).json.accessToken;
try {
  await register(owner, uo); await register(borrower, ub); await register(outsider, ux); ok("registered three users in three separate browser sessions");
  cur = owner;
  await owner.getByLabel("Item title").fill(title); await owner.getByLabel("Approximate location").fill("Kochi");
  await owner.getByLabel("Maximum days").fill("5"); await owner.getByLabel("Description").fill("A sturdy kit with three lenses");
  await owner.getByRole("button", { name: "Publish listing" }).click(); await owner.getByText("Listing saved").waitFor(); ok("owner published a listing");
  cur = borrower; await borrower.goto(base + "/explore"); await borrower.getByLabel("Search").fill(title);
  await borrower.getByRole("link", { name: new RegExp(title) }).click(); ok("borrower found the listing through search");
  await borrower.getByLabel("Start date").fill(today); await borrower.getByLabel("Return date").fill(plus(2));
  await borrower.getByRole("button", { name: "Send request" }).click(); await borrower.getByText("Request sent").waitFor(); ok("borrower sent a request");
  cur = owner; await owner.goto(base + "/dashboard"); await owner.getByRole("button", { name: "Approve" }).click(); await owner.getByText("Updated").waitFor(); ok("owner approved (session restored after reload)");
  await owner.getByText("No meetup proposed yet").waitFor(); ok("dashboard shows meetup status");
  await owner.getByRole("link", { name: "Open exchange" }).click(); await owner.waitForURL(/transactions/); const url = owner.url();
  await owner.getByRole("heading", { name: title }).waitFor();
  eq(await owner.getByRole("button", { name: "Confirm handover" }).isDisabled(), true, "handover disabled before meetup"); ok("Confirm handover is disabled before a meetup is agreed");
  cur = borrower; await borrower.goto(url); await borrower.getByLabel("Place name").fill("Library gate");
  await borrower.getByLabel("Date and time").fill(new Date(Date.now() + 72e5).toISOString().slice(0, 16));
  await borrower.getByRole("button", { name: "Send proposal" }).click(); await borrower.getByText("Confirmed by 0 of 2").waitFor(); ok("borrower proposed a meetup");
  cur = owner; await owner.goto(url); await owner.getByRole("button", { name: "Confirm this meetup" }).click(); await owner.getByText("Confirmed by 1 of 2").waitFor();
  eq(await owner.getByRole("button", { name: "Confirm handover" }).isDisabled(), true, "still disabled at 1 of 2"); ok("owner confirmed; handover still disabled at 1 of 2");
  cur = borrower; await borrower.goto(url); await borrower.getByRole("button", { name: "Confirm this meetup" }).click(); await borrower.getByText("Both of you have agreed").waitFor(); ok("borrower confirmed; both agreed");
  cur = owner; await owner.goto(url); eq(await owner.getByRole("button", { name: "Confirm handover" }).isDisabled(), false, "handover enabled");
  await owner.getByRole("button", { name: "Confirm handover" }).click(); await owner.getByText("Handover confirmed").waitFor(); ok("owner confirmed handover once enabled");
  await owner.getByLabel("Condition", { exact: true }).fill("Scratch on the lens cap"); await owner.getByRole("button", { name: "Save record" }).click(); await owner.getByText("Condition recorded").waitFor(); ok("owner recorded handover condition");
  cur = borrower; await borrower.goto(url); await borrower.getByRole("button", { name: "Start return" }).click(); await borrower.getByText("Updated").waitFor();
  await borrower.getByLabel("Record type").selectOption("return"); await borrower.getByLabel("Condition", { exact: true }).fill("Returned as received");
  await borrower.getByRole("button", { name: "Save record" }).click(); await borrower.getByText("Condition recorded").waitFor();
  await borrower.getByText("Scratch on the lens cap").waitFor(); ok("borrower started the return and recorded return condition; both records visible");
  cur = owner; await owner.goto(url); await owner.getByRole("button", { name: "Confirm return" }).click(); await owner.getByText("Updated").waitFor();
  await owner.getByText("Returned", { exact: true }).waitFor(); ok("owner confirmed return; final status Returned");
  for (const p of [owner, borrower]) { cur = p; await p.goto(base + "/dashboard"); await p.getByLabel("Review", { exact: true }).fill("Smooth and friendly exchange"); await p.getByRole("button", { name: "Post review" }).click(); await p.getByText("Review posted").waitFor(); }
  ok("both people posted reviews");
  const [to, tb] = [await login(uo), await login(ub)];
  const text = async (t) => (await api("/notifications", "GET", null, t)).json.items.map((i) => i.text).join(" | ");
  const [no, nb] = [await text(to), await text(tb)];
  for (const s of ["New borrowing request", "ready to be returned"]) if (!no.includes(s)) throw new Error(`owner missing notification: ${s}`);
  for (const s of ["was approved", "was handed over", "was returned"]) if (!nb.includes(s)) throw new Error(`borrower missing notification: ${s}`);
  ok("notifications persisted for both people");
  cur = outsider; await outsider.goto(url); await outsider.getByText("Exchange not found").waitFor(); ok("unrelated user cannot open the exchange page");
  cur = anon; await anon.goto(base + "/dashboard"); await anon.waitForURL(/\/auth/); ok("signed-out visitor is redirected to sign in");
  const id = (await api(`/listings?search=${rnd}`)).json.items[0]._id, tx = await login(ux);
  eq((await api("/requests", "POST", { listing: id, start: today, end: plus(1) }, tx)).status, 409, "overlap"); ok("overlapping booking is refused (via API)");
  console.log(`\nALL ${n} CHECKS PASSED`);
} catch (e) { console.log(`FAIL after ${n} passed: ${e.message.split("\n")[0]}`); await cur.screenshot({ path: "/tmp/bt/fail.png" }); process.exitCode = 1; }
await browser.close();
