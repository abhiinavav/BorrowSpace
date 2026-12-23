import { chromium } from "playwright-core";
import sp from "@sparticuz/chromium";
import { execSync } from "child_process";
const base = "http://localhost:3000", rnd = Math.random().toString(36).slice(2, 7);
const browser = await chromium.launch({ executablePath: await sp.executablePath(), args: sp.args, headless: true });
const mk = async () => { const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(15000); return p; };
const [A, B, C] = [await mk(), await mk(), await mk()];
const U = (k) => ({ name: `${k} ${rnd}`, email: `${k.toLowerCase()}${rnd}@t.dev` }), ua = U("Alma"), ub = U("Bruno"), uc = U("Cleo"), uadmin = U("Root");
const title = `Tent ${rnd}`; let n = 0, cur = A;
const ok = (s) => console.log(`PASS ${++n}. ${s}`);
const eq = (a, b, s) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${s}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const api = async (path, method = "GET", body, token) => { const r = await fetch(base + "/api" + path, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json", "x-requested-with": "borrowspace", ...(token && { authorization: `Bearer ${token}` }) } }); return { status: r.status, json: await r.json().catch(() => null) }; };
const login = async (u) => (await api("/auth/login", "POST", { email: u.email, password: "password123" })).json.accessToken;
async function register(p, u) {
  cur = p; await p.goto(base + "/auth"); await p.getByRole("button", { name: "I'm new here" }).click();
  await p.getByLabel("Full name").fill(u.name); await p.getByLabel("Neighbourhood or college").fill("Kochi"); await p.getByLabel("Email").fill(u.email);
  await p.getByLabel("Password", { exact: true }).fill("password123"); await p.getByLabel("Confirm password").fill("password123");
  await p.getByLabel("I accept the terms of use").check(); await p.getByRole("button", { name: "Create account" }).click();
  await p.getByRole("heading", { name: `Hello, ${u.name}` }).waitFor();
}
try {
  await register(A, ua); await register(B, ub); await register(C, uc); await register(await mk(), uadmin); ok("registered four users in independent sessions");
  cur = A; await A.getByLabel("Item title").fill(title); await A.getByLabel("Approximate location").fill("Kochi"); await A.getByLabel("Maximum days").fill("5");
  await A.getByLabel("Description").fill("A four person tent in good shape"); await A.getByRole("button", { name: "Publish listing" }).click(); await A.getByText("Listing saved").waitFor();
  await A.goto(base + "/messages"); await A.getByText("No conversations yet").waitFor(); await A.getByText("Live", { exact: true }).waitFor(); ok("Alma's messages page shows the empty state and a live connection");
  cur = B; await B.goto(base + "/explore"); await B.getByLabel("Search").fill(title); await B.getByRole("link", { name: new RegExp(title) }).click();
  await B.getByRole("button", { name: "Save to wishlist" }).click(); await B.getByRole("button", { name: "Remove from wishlist" }).waitFor(); ok("Bruno saved the item to his wishlist");
  await B.getByRole("link", { name: "Message owner" }).click(); await B.waitForURL(/messages/); await B.getByText("Live", { exact: true }).waitFor();
  await B.getByLabel("Message", { exact: true }).fill("Hello from Bruno"); await B.getByRole("button", { name: "Send" }).click(); await B.locator("li[title]", { hasText: "Hello from Bruno" }).waitFor(); ok("Bruno sent a message");
  cur = A; const row = A.getByRole("button", { name: new RegExp(ub.name) }); await row.waitFor(); await row.getByLabel("unread messages").waitFor(); ok("Alma received it live, with no reload, as an unread conversation");
  await row.getByText("Online").waitFor(); ok("presence: Alma sees Bruno online");
  await row.click(); await A.locator("li[title]", { hasText: "Hello from Bruno" }).waitFor(); cur = B; await B.getByText("Read", { exact: true }).waitFor(); ok("opening the conversation sent a live read receipt to Bruno");
  cur = A; await A.getByLabel("Message", { exact: true }).pressSequentially("typing now", { delay: 40 }); cur = B; await B.getByText(`${ua.name} is typing…`).waitFor(); ok("Bruno saw Alma's typing indicator");
  cur = A; await A.getByLabel("Message", { exact: true }).fill("Hi Bruno, it is yours"); await A.getByRole("button", { name: "Send" }).click(); cur = B; await B.locator("li[title]", { hasText: "Hi Bruno, it is yours" }).waitFor(); ok("Alma's reply reached Bruno live");
  cur = A; await A.reload(); await A.getByRole("button", { name: new RegExp(ub.name) }).click(); await A.locator("li[title]", { hasText: "Hello from Bruno" }).waitFor(); await A.locator("li[title]", { hasText: "Hi Bruno, it is yours" }).waitFor(); ok("history persists after a refresh");
  const [ta, tc] = [await login(ua), await login(uc)], aId = (await api("/auth/me", "GET", null, ta)).json._id;
  eq((await api(`/messages/${aId}`, "GET", null, tc)).json, [], "outsider history"); cur = C; await C.goto(base + "/messages"); await C.getByText("No conversations yet").waitFor(); ok("an unrelated user sees none of the conversation");
  cur = A; await A.goto(base + "/notifications"); await A.getByText("You have a new message").first().waitFor(); await A.getByRole("button", { name: "Mark all as read" }).click(); await A.getByText("0 unread").waitFor(); ok("notifications page lists the message alert and marks all read");
  cur = B; await B.goto(base + "/wishlist"); await B.getByText(title).waitFor(); await B.getByRole("button", { name: "Remove from wishlist" }).click(); await B.getByText("Nothing saved yet").waitFor(); ok("wishlist lists the saved item and removing it shows the empty state");
  await B.goto(base + "/messages"); await B.getByText("Live", { exact: true }).waitFor(); await B.getByRole("button", { name: new RegExp(ua.name) }).click(); await B.locator("li[title]", { hasText: "Hi Bruno, it is yours" }).waitFor();
  execSync(`node scripts/makeAdmin.js ${uadmin.email}`, { cwd: "/home/claude/borrowspace/backend", stdio: "pipe" });
  const [tad, tb] = [await login(uadmin), await login(ub)], bId = (await api("/auth/me", "GET", null, tb)).json._id;
  eq((await api(`/admin/users/${bId}/status`, "PATCH", { status: "suspended" }, tad)).status, 200, "suspend");
  await B.getByText("Offline", { exact: true }).waitFor(); ok("suspending Bruno disconnected his already-open socket");
  await B.getByLabel("Message", { exact: true }).fill("still here?"); await B.getByRole("button", { name: "Send" }).click(); await B.getByRole("alert").getByText("This account is suspended").waitFor(); ok("Bruno's open page can no longer send messages");
  console.log(`\nALL ${n} CHECKS PASSED`);
} catch (e) { console.log(`FAIL after ${n} passed: ${e.message.split("\n")[0]}`); await cur.screenshot({ path: "/tmp/bt/fail.png" }); process.exitCode = 1; }
await browser.close();
