import { test, before, after } from "node:test";
import assert from "node:assert";
import mongoose from "mongoose";
import http from "node:http";
import { io } from "socket.io-client";
process.env.MONGO_URI ??=
  "mongodb://127.0.0.1:27017/borrowspace_test?replicaSet=rs0";
process.env.JWT_SECRET ??= "test-secret-test-secret-test-secret";
process.env.CLIENT_URL ??= "http://localhost:3000/";
process.env.NODE_ENV = "test";
process.env.FRIEND_REQUEST_LIMIT ??= "8";
process.env.USER_SEARCH_LIMIT ??= "30";
let base = "",
  server;
const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
async function api(method, path, body, token, cookie) {
  const r = await fetch(base + path, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      "content-type": "application/json",
      "x-requested-with": "borrowspace",
      ...(token && { authorization: `Bearer ${token}` }),
      ...(cookie && { cookie }),
    },
  });
  const text = await r.text();
  let json = text;
  try {
    json = JSON.parse(text);
  } catch {}
  return {
    status: r.status,
    json,
    cookie: r.headers.get("set-cookie") ?? "",
    headers: r.headers,
  };
}
const signup = async (n, remember = false) => {
  const r = await api("POST", "/api/auth/register", {
    name: n,
    email: `${n}@t.dev`,
    password: "password123",
    location: "Kochi",
    acceptTerms: true,
    remember,
  });
  return { token: r.json.accessToken, cookie: r.cookie.split(";")[0] };
};
let owner, a, b, item;
const newItem = async () =>
  (
    await api(
      "POST",
      "/api/listings",
      {
        title: "Camera",
        description: "A good camera to share",
        category: "Cameras",
        condition: "Good",
        location: "Kochi",
        maxDays: 7,
      },
      owner.token,
    )
  ).json._id;
const ask = (who, listing, s, e) =>
  api("POST", "/api/requests", { listing, start: d(s), end: d(e) }, who.token);
const act = (who, id, action) =>
  api("PATCH", `/api/requests/${id}/${action}`, undefined, who.token);
before(async () => {
  const { default: app } = await import("../app.js");
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  for (const m of Object.values(mongoose.models)) await m.init();
  const { initSocket } = await import("../sockets/socketHandler.js");
  server = http.createServer(app);
  initSocket(server);
  server.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await signup("owner");
  a = await signup("alice");
  b = await signup("bobby");
  item = await newItem();
});
after(async () => {
  server.close();
  await mongoose.disconnect();
});
test("CORS allows the configured origin only, ignoring a trailing slash", async () => {
  const ask = async (origin) =>
    (await fetch(base + "/health", { headers: { origin } })).headers.get(
      "access-control-allow-origin",
    );
  assert.equal(await ask("http://localhost:3000"), "http://localhost:3000");
  assert.equal(await ask("http://evil.example"), null);
});
test("overlapping approvals: one wins and the response is the request", async () => {
  const x = (await ask(a, item, 1, 3)).json,
    y = (await ask(b, item, 2, 4)).json;
  const res = await Promise.all([
    act(owner, x._id, "approve"),
    act(owner, y._id, "approve"),
  ]);
  assert.deepEqual(res.map((r) => r.status).sort(), [200, 409]);
  assert.equal(res.find((r) => r.status === 200).json.status, "Approved");
});
test("approved booking can be cancelled and frees its dates", async () => {
  const id = await newItem();
  const r = (await ask(a, id, 1, 2)).json;
  await act(owner, r._id, "approve");
  assert.equal((await act(a, r._id, "cancel")).status, 200);
  assert.deepEqual(
    (await api("GET", `/api/listings/${id}/availability`)).json.bookedDays,
    [],
  );
});
test("no duplicate pending request", async () => {
  const id = await newItem();
  await ask(a, id, 1, 2);
  assert.equal((await ask(a, id, 1, 2)).status, 409);
});
test("no handover before the start date", async () => {
  const id = await newItem();
  const r = (await ask(a, id, 5, 6)).json;
  await act(owner, r._id, "approve");
  assert.equal((await act(owner, r._id, "handover")).status, 409);
});
test("full lifecycle, and archive blocked while active", async () => {
  const id = await newItem();
  const r = (await ask(a, id, 0, 2)).json;
  assert.equal((await act(b, r._id, "approve")).status, 409);
  await act(owner, r._id, "approve");
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/listings/${id}`,
        { status: "Archived" },
        owner.token,
      )
    ).status,
    409,
  );
  assert.equal((await act(owner, r._id, "handover")).status, 409); // no agreed meetup yet
  await agree(r._id);
  for (const [who, action] of [
    [owner, "handover"],
    [a, "return-request"],
    [owner, "confirm-return"],
  ])
    assert.equal((await act(who, r._id, action)).status, 200, action);
});
test("owner can see own paused listings", async () => {
  const id = await newItem();
  await api("PATCH", `/api/listings/${id}`, { status: "Paused" }, owner.token);
  const r = await api("GET", "/api/listings/mine", undefined, owner.token);
  assert.ok(r.status === 200 && r.json.some((i) => i._id === id));
});
test("refresh keeps a session-only cookie and detects reuse", async () => {
  const u = await signup("carol");
  const r = await api("POST", "/api/auth/refresh", {}, undefined, u.cookie);
  assert.equal(r.status, 200);
  assert.doesNotMatch(r.cookie, /Max-Age|Expires/i);
  assert.equal(
    (await api("POST", "/api/auth/refresh", {}, undefined, u.cookie)).status,
    401,
  );
  assert.equal(
    (
      await api(
        "POST",
        "/api/auth/refresh",
        {},
        undefined,
        r.cookie.split(";")[0],
      )
    ).status,
    401,
  );
});
test("unknown route returns JSON 404", async () => {
  assert.ok((await api("GET", "/api/nope")).json.error);
});
test("login, me, logout", async () => {
  await signup("dave");
  assert.equal(
    (
      await api("POST", "/api/auth/login", {
        email: "dave@t.dev",
        password: "wrongpass1",
      })
    ).status,
    401,
  );
  const r = await api("POST", "/api/auth/login", {
    email: " Dave@t.dev ",
    password: "password123",
    remember: true,
  });
  assert.equal(r.status, 200);
  const me = await api("GET", "/api/auth/me", undefined, r.json.accessToken);
  assert.ok(me.json.email === "dave@t.dev" && !("passwordHash" in me.json));
  const c = r.cookie.split(";")[0];
  assert.equal(
    (await api("POST", "/api/auth/logout", {}, undefined, c)).status,
    204,
  );
  assert.equal(
    (await api("POST", "/api/auth/refresh", {}, undefined, c)).status,
    401,
  );
});
test("search, pagination, owner-only edit, reject", async () => {
  const id = await newItem();
  const found = await api(
    "GET",
    "/api/listings?search=camera&category=Cameras&page=1",
  );
  assert.ok(found.json.total > 0 && found.json.items.length <= 12);
  assert.equal((await api("GET", "/api/listings?search=(.*")).json.total, 0);
  assert.equal((await api("GET", `/api/listings/${id}`)).status, 200);
  assert.equal(
    (await api("PATCH", `/api/listings/${id}`, { title: "Hijack" }, a.token))
      .status,
    404,
  );
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/listings/${id}`,
        { title: "New title" },
        owner.token,
      )
    ).json.title,
    "New title",
  );
  const r = (await ask(a, id, 1, 2)).json;
  assert.equal((await act(owner, r._id, "reject")).json.status, "Rejected");
  assert.equal(
    (await api("GET", "/api/requests/sent", undefined, a.token)).status,
    200,
  );
  assert.equal(
    (await api("GET", "/api/requests/received", undefined, owner.token)).status,
    200,
  );
});
const connect = (token) =>
  new Promise((resolve, reject) => {
    const s = io(base, { auth: { token }, reconnection: false });
    s.on("connect", () => resolve(s));
    s.on("connect_error", (e) => {
      s.close();
      reject(e);
    });
  });
const once = (s, ev) => new Promise((r) => s.once(ev, r));
test("sockets reject bad tokens", async () => {
  await assert.rejects(connect("nope"), /Unauthorized/);
});
test("a request notifies the owner live, and the notification persists", async () => {
  const id = await newItem(),
    s = await connect(owner.token),
    live = once(s, "notification");
  await ask(a, id, 10, 11);
  assert.match((await live).text, /New borrowing request/);
  s.close();
  const list = (await api("GET", "/api/notifications", undefined, owner.token))
    .json;
  assert.ok(list.unread >= 1);
  const n = list.items.find((x) => !x.read);
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/notifications/${n._id}/read`,
        undefined,
        bob_().token,
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/notifications/${n._id}/read`,
        undefined,
        owner.token,
      )
    ).json.read,
    true,
  );
  await api("PATCH", "/api/notifications/read-all", undefined, owner.token);
  assert.equal(
    (await api("GET", "/api/notifications", undefined, owner.token)).json
      .unread,
    0,
  );
});
const bob_ = () => b;
test("wishlist: duplicates collapse and lists are private", async () => {
  const id = await newItem();
  assert.equal(
    (await api("POST", `/api/wishlist/${id}`, undefined, a.token)).status,
    201,
  );
  assert.equal(
    (await api("POST", `/api/wishlist/${id}`, undefined, a.token)).status,
    201,
  );
  assert.equal(
    (await api("GET", "/api/wishlist", undefined, a.token)).json.filter(
      (i) => i._id === id,
    ).length,
    1,
  );
  assert.equal(
    (await api("GET", "/api/wishlist", undefined, b.token)).json.length,
    0,
  );
  assert.equal(
    (await api("DELETE", `/api/wishlist/${id}`, undefined, a.token)).status,
    204,
  );
  assert.equal(
    (await api("GET", "/api/wishlist", undefined, a.token)).json.length,
    0,
  );
  assert.equal(
    (
      await api(
        "POST",
        `/api/wishlist/${new mongoose.Types.ObjectId()}`,
        undefined,
        a.token,
      )
    ).status,
    404,
  );
});
test("messages: live delivery, unread counts, read on open, no self-messages", async () => {
  const me = (await api("GET", "/api/auth/me", undefined, owner.token)).json
    ._id;
  const alice = (await api("GET", "/api/auth/me", undefined, a.token)).json._id;
  const s = await connect(owner.token),
    live = once(s, "message");
  assert.equal(
    (await api("POST", `/api/messages/${me}`, { text: "hi" }, a.token)).status,
    201,
  );
  assert.equal((await live).text, "hi");
  s.close();
  assert.equal(
    (await api("POST", `/api/messages/${alice}`, { text: "x" }, a.token))
      .status,
    400,
  );
  assert.equal(
    (await api("POST", `/api/messages/${me}`, { text: " " }, a.token)).status,
    400,
  );
  assert.equal(
    (await api("GET", "/api/messages", undefined, owner.token)).json[0].unread,
    1,
  );
  assert.equal(
    (await api("GET", `/api/messages/${alice}`, undefined, owner.token)).json
      .length,
    1,
  );
  assert.equal(
    (await api("GET", "/api/messages", undefined, owner.token)).json[0].unread,
    0,
  );
  assert.equal(
    (await api("GET", `/api/messages/${alice}`, undefined, b.token)).json
      .length,
    0,
  ); // outsiders see nothing
});
const meetupBody = (over = {}) => ({
  place: "Library gate",
  address: "MG Road, Kochi",
  lat: 9.97,
  lng: 76.28,
  at: new Date(Date.now() + 36e5).toISOString(),
  ...over,
});
const put = (who, id, body) =>
  api("PUT", `/api/requests/${id}/meetup`, body, who.token);
const confirm = (who, id, version) =>
  api("POST", `/api/requests/${id}/meetup/confirm`, { version }, who.token);
async function agree(id) {
  const v = (await put(a, id, meetupBody())).json.meetup.version;
  assert.equal((await confirm(a, id, v)).status, 200);
  assert.equal((await confirm(owner, id, v)).status, 200);
}
test("meetup: rules, privacy, version checks and reset on change", async () => {
  const id = await newItem(),
    r = (await ask(a, id, 0, 2)).json;
  assert.equal((await put(a, r._id, meetupBody())).status, 409); // not approved yet
  await act(owner, r._id, "approve");
  assert.equal((await put(b, r._id, meetupBody())).status, 404); // outsiders
  assert.equal(
    (await api("GET", `/api/requests/${r._id}`, undefined, b.token)).status,
    404,
  );
  assert.equal(
    (
      await put(
        a,
        r._id,
        meetupBody({ at: new Date(Date.now() - 36e5).toISOString() }),
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await put(
        a,
        r._id,
        meetupBody({ at: new Date(Date.now() + 9 * 864e5).toISOString() }),
      )
    ).status,
    400,
  ); // outside booking
  assert.equal(
    (await put(a, r._id, meetupBody({ lng: undefined }))).status,
    400,
  );
  const v1 = (await put(a, r._id, meetupBody())).json.meetup.version;
  assert.equal((await confirm(owner, r._id, v1 + 1)).status, 409); // not the version they saw
  assert.equal((await confirm(b, r._id, v1)).status, 404);
  await confirm(owner, r._id, v1);
  assert.equal((await act(owner, r._id, "handover")).status, 409); // one confirmation is not enough
  const changed = (await put(owner, r._id, meetupBody({ place: "Bus stand" })))
    .json.meetup;
  assert.deepEqual(changed.confirmedBy, []); // change resets everyone
  assert.equal((await confirm(a, r._id, v1)).status, 409); // stale version
  const v2 = changed.version;
  await confirm(a, r._id, v2);
  await confirm(owner, r._id, v2);
  const view = (await api("GET", `/api/requests/${r._id}`, undefined, a.token))
    .json;
  assert.equal(view.meetup.confirmedBy.length, 2);
  assert.equal(view.status, "Approved"); // agreeing a meetup is not a handover
  assert.equal((await act(owner, r._id, "handover")).status, 200);
  assert.equal((await put(a, r._id, meetupBody())).status, 409); // locked after handover
});
test("read receipts and presence", async () => {
  const me = (await api("GET", "/api/auth/me", undefined, owner.token)).json
    ._id;
  const alice = (await api("GET", "/api/auth/me", undefined, a.token)).json._id;
  await api("POST", `/api/messages/${me}`, { text: "ping" }, a.token);
  const sOwner = await connect(owner.token),
    onlineEvent = once(sOwner, "presence");
  const sAlice = await connect(a.token),
    receipt = once(sAlice, "read");
  assert.deepEqual(await onlineEvent, { user: alice, online: true });
  assert.deepEqual(
    await new Promise((r) => sAlice.emit("presence:query", [me, alice], r)),
    [me],
  );
  const sBob = await connect(b.token);
  assert.deepEqual(
    await new Promise((r) => sBob.emit("presence:query", [me], r)),
    [],
  ); // no shared conversation
  await api("GET", `/api/messages/${alice}`, undefined, owner.token);
  assert.deepEqual(await receipt, { by: me });
  const offline = once(sOwner, "presence");
  sAlice.close();
  assert.deepEqual(await offline, { user: alice, online: false });
  sOwner.close();
  sBob.close();
});
const upload = async (token, bytes, type) => {
  const f = new FormData();
  f.append("image", new Blob([bytes], { type }), "x");
  const r = await fetch(base + "/api/uploads", {
    method: "POST",
    body: f,
    headers: {
      "x-requested-with": "borrowspace",
      ...(token && { authorization: `Bearer ${token}` }),
    },
  });
  return { status: r.status, json: await r.json().catch(() => null) };
};
test("uploads: validation runs first; live upload needs Cloudinary credentials", async () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d", "hex");
  assert.equal((await upload(null, png, "image/png")).status, 401);
  assert.equal(
    (await upload(a.token, Buffer.from("hello"), "text/plain")).status,
    400,
  );
  assert.equal(
    (await upload(a.token, Buffer.from("not really a png"), "image/png"))
      .status,
    400,
  );
  assert.equal(
    (await upload(a.token, Buffer.alloc(6 * 1024 * 1024, 1), "image/png"))
      .status,
    413,
  );
  assert.equal((await upload(a.token, png, "image/png")).status, 503);
});
test("listing images must be uploaded-image URLs", async () => {
  const base_ = {
    title: "Tripod",
    description: "A sturdy tripod to share",
    category: "Cameras",
    condition: "Good",
    location: "Kochi",
    maxDays: 3,
  };
  assert.equal(
    (
      await api(
        "POST",
        "/api/listings",
        { ...base_, images: ["https://evil.example/x.png"] },
        owner.token,
      )
    ).status,
    400,
  );
  const ok = await api(
    "POST",
    "/api/listings",
    {
      ...base_,
      images: ["https://res.cloudinary.com/demo/image/upload/a.jpg"],
    },
    owner.token,
  );
  assert.deepEqual([ok.status, ok.json.images.length], [201, 1]);
});
test("condition records: phases, participants only, one per person per phase", async () => {
  const id = await newItem(),
    r = (await ask(a, id, 0, 2)).json;
  const rec = (who, body) =>
    api("POST", `/api/requests/${r._id}/conditions`, body, who.token);
  const note = {
    phase: "handover",
    description: "Small scratch on the lens cap",
  };
  assert.equal((await rec(owner, note)).status, 409); // still pending
  await act(owner, r._id, "approve");
  assert.equal((await rec(b, note)).status, 404);
  assert.equal((await rec(owner, { ...note, phase: "return" })).status, 409); // too early for a return record
  assert.equal(
    (await rec(owner, { ...note, photos: ["https://evil.example/a.jpg"] }))
      .status,
    400,
  );
  assert.equal((await rec(owner, note)).status, 201);
  assert.equal((await rec(owner, note)).status, 409); // duplicate
  await agree(r._id);
  await act(owner, r._id, "handover");
  await act(a, r._id, "return-request");
  assert.equal(
    (
      await rec(a, {
        phase: "return",
        description: "Returned in the same condition",
        damage: "None",
      })
    ).status,
    201,
  );
  const list = await api(
    "GET",
    `/api/requests/${r._id}/conditions`,
    undefined,
    a.token,
  );
  assert.deepEqual(
    list.json.map((x) => x.phase),
    ["handover", "return"],
  );
  assert.equal(
    (await api("GET", `/api/requests/${r._id}/conditions`, undefined, b.token))
      .status,
    404,
  );
});
const promote = async (name) => {
  const u = await signup(name);
  const { default: User } = await import("../models/User.js");
  await User.updateOne({ email: `${name}@t.dev` }, { role: "admin" });
  return u;
};
const idOf = async (u) =>
  (await api("GET", "/api/auth/me", undefined, u.token)).json._id;
test("admin API: only admins get in", async () => {
  const admin = await promote("admin1");
  assert.equal((await api("GET", "/api/admin/dashboard")).status, 401);
  assert.equal(
    (await api("GET", "/api/admin/dashboard", undefined, a.token)).status,
    403,
  );
  const d = (await api("GET", "/api/admin/dashboard", undefined, admin.token))
    .json;
  assert.ok(
    typeof d.users === "number" && typeof d.pendingReports === "number",
  );
  assert.equal(
    (
      await api("POST", "/api/auth/register", {
        name: "Eve",
        email: "eve@t.dev",
        password: "password123",
        location: "Kochi",
        acceptTerms: true,
        role: "admin",
      })
    ).status,
    201,
  );
  const { default: User } = await import("../models/User.js");
  assert.equal((await User.findOne({ email: "eve@t.dev" })).role, "user"); // cannot self-assign admin
});
test("reports: rules, resolution workflow, notification and audit trail", async () => {
  const admin = await promote("admin2"),
    id = await newItem(),
    me = await idOf(b);
  const report = (who, o = {}) =>
    api(
      "POST",
      "/api/reports",
      {
        targetType: "listing",
        target: id,
        category: "Misleading description",
        description: "The photos do not match the item",
        ...o,
      },
      who.token,
    );
  const r = await report(b);
  assert.equal(r.status, 201);
  assert.equal((await report(b)).status, 409); // one open report per person per target
  assert.equal((await report(b, { category: "Nonsense" })).status, 400);
  assert.equal(
    (await report(b, { target: new mongoose.Types.ObjectId() })).status,
    404,
  );
  assert.equal(
    (await report(b, { targetType: "user", target: me })).status,
    400,
  );
  assert.equal(
    (
      await report(b, {
        targetType: "request",
        target: String(new mongoose.Types.ObjectId()),
      })
    ).status,
    404,
  );
  assert.equal(
    (await api("GET", "/api/reports/mine", undefined, a.token)).json.length >=
      0 &&
      (await api("GET", "/api/reports/mine", undefined, a.token)).json.some(
        (x) => x._id === r.json._id,
      ),
    false,
  );
  assert.ok(
    (await api("GET", "/api/reports/mine", undefined, b.token)).json.some(
      (x) => x._id === r.json._id,
    ),
  );
  const patch = (who, body) =>
    api("PATCH", `/api/admin/reports/${r.json._id}`, body, who.token);
  assert.equal(
    (await patch(b, { status: "Resolved", resolution: "done" })).status,
    403,
  );
  assert.equal((await patch(admin, { status: "Resolved" })).status, 400); // needs a note
  assert.equal(
    (await patch(admin, { status: "Under Review" })).json.status,
    "Under Review",
  );
  assert.equal(
    (
      await patch(admin, {
        status: "Resolved",
        resolution: "Owner updated the photos",
      })
    ).json.status,
    "Resolved",
  );
  assert.match(
    (await api("GET", "/api/notifications", undefined, b.token)).json.items[0]
      .text,
    /report is now resolved/,
  );
  const log = (await api("GET", "/api/admin/audit", undefined, admin.token))
    .json;
  assert.ok(log.some((l) => l.action === "report.Resolved"));
  assert.equal(
    (
      await api(
        "GET",
        "/api/admin/reports?status=Resolved",
        undefined,
        admin.token,
      )
    ).json.some((x) => x._id === r.json._id),
    true,
  );
});
test("moderation: removed listings disappear and stay removed; pending requests are cancelled", async () => {
  const admin = await promote("admin3"),
    id = await newItem(),
    pending = (await ask(a, id, 20, 21)).json;
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/admin/listings/${id}/moderate`,
        { action: "remove" },
        a.token,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/admin/listings/${id}/moderate`,
        { action: "erase" },
        admin.token,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/admin/listings/${id}/moderate`,
        { action: "remove", reason: "Spam" },
        admin.token,
      )
    ).json.status,
    "Removed",
  );
  assert.equal((await api("GET", `/api/listings/${id}`)).status, 404);
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/listings/${id}`,
        { status: "Active" },
        owner.token,
      )
    ).status,
    404,
  ); // owner cannot revive it
  assert.equal(
    (await api("GET", "/api/requests/sent", undefined, a.token)).json.find(
      (x) => x._id === pending._id,
    ).status,
    "Cancelled",
  );
  assert.equal(
    (
      await api(
        "PATCH",
        `/api/admin/listings/${id}/moderate`,
        { action: "restore" },
        admin.token,
      )
    ).json.status,
    "Active",
  );
  assert.equal((await api("GET", `/api/listings/${id}`)).status, 200);
});
test("suspension blocks access everywhere and can be undone; admins are protected", async () => {
  const admin = await promote("admin4"),
    sam = await signup("sam", true),
    samId = await idOf(sam);
  const status = (id, s) =>
    api(
      "PATCH",
      `/api/admin/users/${id}/status`,
      { status: s, reason: "test" },
      admin.token,
    );
  assert.equal((await status(await idOf(admin), "suspended")).status, 400); // not yourself
  assert.equal(
    (await status(await idOf(await promote("admin5")), "suspended")).status,
    403,
  ); // not other admins
  assert.equal(
    (
      await api(
        "GET",
        `/api/admin/users?search=sam%40t`,
        undefined,
        admin.token,
      )
    ).json.some((u) => u._id === samId && !("passwordHash" in u)),
    true,
  );
  assert.equal((await status(samId, "suspended")).json.status, "suspended");
  assert.equal(
    (await api("GET", "/api/auth/me", undefined, sam.token)).status,
    403,
  );
  assert.equal(
    (
      await api("POST", "/api/auth/login", {
        email: "sam@t.dev",
        password: "password123",
      })
    ).status,
    403,
  );
  assert.equal(
    (await api("POST", "/api/auth/refresh", {}, undefined, sam.cookie)).status,
    401,
  ); // sessions were ended
  await status(samId, "active");
  assert.equal(
    (
      await api("POST", "/api/auth/login", {
        email: "sam@t.dev",
        password: "password123",
      })
    ).status,
    200,
  );
});
test("suspending a user disconnects their open socket and blocks new ones", async () => {
  const admin = await promote("admin6"),
    zed = await signup("zed"),
    zedId = await idOf(zed);
  const s = await connect(zed.token),
    gone = once(s, "disconnect");
  await api(
    "PATCH",
    `/api/admin/users/${zedId}/status`,
    { status: "suspended" },
    admin.token,
  );
  await gone;
  await assert.rejects(connect(zed.token), /Unauthorized/);
});
const prof = (who, id) => api("GET", `/api/users/${id}`, undefined, who.token);
test("profiles: public fields only, editable, searchable, unique usernames", async () => {
  const ownerId = await idOf(owner),
    p = (await prof(a, ownerId)).json;
  assert.ok(!("email" in p) && !("passwordHash" in p));
  assert.ok(
    [
      "completedExchanges",
      "itemsLent",
      "itemsBorrowed",
      "reviewCount",
      "memberSince",
      "friendship",
    ].every((k) => k in p),
  );
  assert.equal(p.completedExchanges, p.itemsLent + p.itemsBorrowed);
  assert.equal(
    (
      await api(
        "PATCH",
        "/api/users/me",
        { username: "No Spaces!" },
        owner.token,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await api(
        "PATCH",
        "/api/users/me",
        { username: "Owner_One", bio: "I lend gear", role: "admin" },
        owner.token,
      )
    ).json.username,
    "owner_one",
  );
  assert.equal(
    (await api("PATCH", "/api/users/me", { username: "owner_one" }, a.token))
      .status,
    409,
  );
  assert.equal((await prof(a, ownerId)).json.bio, "I lend gear");
  assert.equal((await api("GET", "/api/users/me/../" + ownerId)).status, 401); // sign-in required
  const found = (
    await api("GET", "/api/users/search?q=owner_o", undefined, a.token)
  ).json.items;
  assert.ok(
    found.some((u) => u._id === ownerId) && found.every((u) => !("email" in u)),
  );
  assert.equal(
    (await api("GET", "/api/users/search?q=o", undefined, a.token)).status,
    400,
  );
  assert.equal(
    (
      await api(
        "GET",
        `/api/users/${new mongoose.Types.ObjectId()}`,
        undefined,
        a.token,
      )
    ).status,
    404,
  );
});
test("friends: states, permissions, duplicates, notifications, messages unaffected", async () => {
  const [f, g, h, m] = [
    await signup("fran"),
    await signup("gus"),
    await signup("hana"),
    await signup("mona"),
  ];
  const [fId, gId, hId, mId] = [
    await idOf(f),
    await idOf(g),
    await idOf(h),
    await idOf(m),
  ];
  const req = (who, id) =>
    api("POST", `/api/friends/${id}`, undefined, who.token);
  const step = (who, id, action) =>
    api("PATCH", `/api/friends/${id}/${action}`, undefined, who.token);
  const sg = await connect(g.token),
    live = once(sg, "friends:changed");
  assert.equal((await req(f, fId)).status, 400);
  assert.equal((await req(f, new mongoose.Types.ObjectId())).status, 404);
  const r = await req(f, gId);
  assert.equal(r.status, 201);
  await live;
  sg.close();
  assert.equal((await req(f, gId)).status, 409);
  assert.equal((await req(g, fId)).status, 409); // reverse request while pending
  assert.equal((await prof(f, gId)).json.friendship, "outgoing");
  assert.equal((await prof(g, fId)).json.friendship, "incoming");
  const id = r.json._id;
  for (const [who, action] of [
    [h, "accept"],
    [f, "accept"],
    [g, "cancel"],
    [h, "decline"],
  ])
    assert.equal((await step(who, id, action)).status, 404, action);
  assert.deepEqual(
    (await api("GET", "/api/friends/requests", undefined, h.token)).json,
    { incoming: [], outgoing: [] },
  ); // private
  assert.equal(
    (await api("GET", "/api/friends/requests", undefined, g.token)).json
      .incoming[0].user._id,
    fId,
  );
  assert.match(
    (await api("GET", "/api/notifications", undefined, g.token)).json.items[0]
      .text,
    /sent you a friend request/,
  );
  assert.equal((await step(g, id, "accept")).json.status, "accepted");
  assert.match(
    (await api("GET", "/api/notifications", undefined, f.token)).json.items[0]
      .text,
    /accepted your friend request/,
  );
  assert.equal((await step(g, id, "accept")).status, 404); // no double accept
  assert.equal((await req(g, fId)).status, 409); // already friends
  assert.deepEqual(
    [
      (await prof(f, gId)).json.friendship,
      (await prof(g, fId)).json.friendship,
    ],
    ["friends", "friends"],
  );
  const list = (await api("GET", "/api/friends?page=1", undefined, f.token))
    .json;
  assert.deepEqual([list.items.map((x) => x._id), list.total], [[gId], 1]);
  assert.equal(
    (await api("GET", "/api/friends", undefined, h.token)).json.total,
    0,
  );
  await api(
    "POST",
    `/api/messages/${gId}`,
    { text: "before unfriend" },
    f.token,
  );
  assert.equal(
    (await api("DELETE", `/api/friends/${gId}`, undefined, h.token)).status,
    404,
  );
  assert.equal(
    (await api("DELETE", `/api/friends/${gId}`, undefined, f.token)).status,
    204,
  );
  assert.equal((await prof(f, gId)).json.friendship, "none");
  assert.equal(
    (await api("GET", `/api/messages/${fId}`, undefined, g.token)).json.length,
    1,
  ); // conversation kept
  // declined and cancelled requests can be sent again
  const r2 = await req(f, hId);
  assert.equal((await step(h, r2.json._id, "decline")).json.status, "declined");
  assert.equal(
    (
      await api("GET", "/api/friends/requests", undefined, f.token)
    ).json.outgoing.some((x) => x.status === "declined"),
    true,
  );
  const r3 = await req(f, hId);
  assert.equal(r3.status, 201);
  assert.equal((await step(f, r3.json._id, "cancel")).json.status, "cancelled");
  assert.equal((await step(f, r3.json._id, "cancel")).status, 404);
  // messaging never creates friendship
  await api("POST", `/api/messages/${mId}`, { text: "hi" }, f.token);
  assert.equal((await prof(f, mId)).json.friendship, "none");
  // suspended people can't be requested and vanish from lists
  const admin = await promote("admin7");
  await api(
    "PATCH",
    `/api/admin/users/${mId}/status`,
    { status: "suspended" },
    admin.token,
  );
  assert.equal((await req(f, mId)).status, 404);
  assert.equal((await prof(f, mId)).status, 404);
  assert.equal((await req(m, fId)).status, 403);
});
test("friend request spam is rate limited per account", async () => {
  const i = await signup("ivan"),
    target = await idOf(owner);
  const codes = [];
  for (let n = 0; n < 9; n++)
    codes.push(
      (await api("POST", `/api/friends/${target}`, undefined, i.token)).status,
    );
  assert.equal(codes.at(-1), 429);
  assert.equal(codes[0], 201);
});
test("global user search: pagination, ratings, exclusions, privacy, rate limit", async () => {
  const names = ["srcha", "srchb", "srchc"],
    us = [];
  for (const n of names) us.push(await signup(n));
  const ids = await Promise.all(us.map(idOf)),
    { default: Review } = await import("../models/Review.js");
  for (const rating of [5, 4])
    await Review.create({
      request: new mongoose.Types.ObjectId(),
      author: ids[1],
      subject: ids[0],
      rating,
      text: "Good lender",
    });
  const s = (q, who = a) =>
    api("GET", `/api/users/search?q=${q}`, undefined, who.token);
  const p1 = (await s("srch&limit=2")).json,
    p2 = (await s("srch&limit=2&page=2")).json;
  assert.deepEqual(
    [p1.total, p1.items.length, p2.items.length, p2.page],
    [3, 2, 1, 2],
  );
  const first = [...p1.items, ...p2.items].find((u) => u._id === ids[0]);
  assert.deepEqual([first.rating, first.reviewCount], [4.5, 2]);
  assert.ok(
    [...p1.items, ...p2.items].every(
      (u) => !("email" in u) && !("role" in u) && u.location,
    ),
  );
  assert.equal(
    (await s("srch", us[0])).json.items.some((u) => u._id === ids[0]),
    false,
  ); // not yourself
  const admin = await promote("admin8");
  await api(
    "PATCH",
    `/api/admin/users/${ids[2]}/status`,
    { status: "suspended" },
    admin.token,
  );
  assert.equal((await s("srch")).json.total, 2); // suspended people vanish
  assert.equal((await s("srch&limit=99")).status, 400);
  const spammer = await signup("speedy"),
    codes = [];
  for (let n = 0; n < 31; n++) codes.push((await s("srch", spammer)).status);
  assert.deepEqual([codes[0], codes.at(-1)], [200, 429]);
});
