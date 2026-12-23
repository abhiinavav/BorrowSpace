"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, useAuth } from "../../lib/api";
import { connectSocket } from "../../lib/socket";
import ProfilePanel, { Avatar } from "../../components/ProfilePanel";

type Peer = { _id: string; name: string };
const when = (d: string) =>
  new Date(d).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export default function Messages() {
  const { user } = useAuth(),
    router = useRouter();
  const [tab, setTab] = useState<"messages" | "friends" | "requests">(
    "messages",
  );
  const [convos, setConvos] = useState<any[]>([]),
    [peer, setPeer] = useState<Peer | null>(null),
    [msgs, setMsgs] = useState<any[]>([]),
    [profileId, setProfileId] = useState<string | null>(null);
  const [friends, setFriends] = useState<{ items: any[]; total: number }>({
      items: [],
      total: 0,
    }),
    [fpage, setFpage] = useState(1),
    [reqs, setReqs] = useState<any>({ incoming: [], outgoing: [] }),
    [tick, setTick] = useState(0);
  const [q, setQ] = useState(""),
    [results, setResults] = useState<any[] | null>(null);
  const [text, setText] = useState(""),
    [err, setErr] = useState(""),
    [live, setLive] = useState(false),
    [typing, setTyping] = useState(false),
    [online, setOnline] = useState<string[]>([]),
    [ready, setReady] = useState(false);
  const sock = useRef<any>(null),
    peerRef = useRef<Peer | null>(null),
    timer = useRef<any>(null),
    lastTyping = useRef(0),
    friendsRef = useRef<() => void>(() => {});
  peerRef.current = peer;
  const loadConvos = useCallback(
    () =>
      api("/messages")
        .then((c) => {
          setConvos(c);
          sock.current?.emit(
            "presence:query",
            c.map((x: any) => x._id),
            setOnline,
          );
          setReady(true);
        })
        .catch((e) => setErr(e.message)),
    [],
  );
  const loadFriends = useCallback(
    () =>
      Promise.all([api(`/friends?page=${fpage}`), api("/friends/requests")])
        .then(([f, r]) => {
          setFriends(f);
          setReqs(r);
          setTick((t) => t + 1);
        })
        .catch((e) => setErr(e.message)),
    [fpage],
  );
  friendsRef.current = loadFriends;
  const open = useCallback(
    async (p: Peer) => {
      setProfileId(null);
      setPeer(p);
      setTab("messages");
      setErr("");
      try {
        setMsgs(await api(`/messages/${p._id}`));
        loadConvos();
      } catch (e: any) {
        setErr(e.message);
      }
    },
    [loadConvos],
  );
  useEffect(() => {
    if (user) loadFriends();
  }, [user, loadFriends]);
  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (!user) return;
    const s = connectSocket();
    sock.current = s;
    s.on("connect", () => {
      setLive(true);
      loadConvos();
    });
    s.on("disconnect", () => setLive(false));
    s.on("connect_error", () => setLive(false));
    s.on("message", (m: any) => {
      if (peerRef.current?._id === m.sender)
        api(`/messages/${m.sender}`)
          .then(setMsgs)
          .catch(() => {});
      loadConvos();
    });
    s.on("read", ({ by }: any) => {
      if (peerRef.current?._id === by)
        api(`/messages/${by}`)
          .then(setMsgs)
          .catch(() => {});
    });
    s.on("typing", ({ from }: any) => {
      if (peerRef.current?._id === from) {
        setTyping(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setTyping(false), 2500);
      }
    });
    s.on("presence", ({ user: u, online: o }: any) =>
      setOnline((prev) =>
        o ? [...new Set([...prev, u])] : prev.filter((x) => x !== u),
      ),
    );
    s.on("friends:changed", () => friendsRef.current());
    const p = new URLSearchParams(location.search);
    if (p.get("with"))
      open({ _id: p.get("with")!, name: p.get("name") ?? "this person" });
    else loadConvos();
    return () => {
      s.close();
    };
  }, [user, router, loadConvos, open]);
  useEffect(() => {
    if (q.trim().length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(
      () =>
        api("/users/search?q=" + encodeURIComponent(q.trim()))
          .then((r) => setResults(r.items))
          .catch((e) => setErr(e.message)),
      300,
    );
    return () => clearTimeout(t);
  }, [q]);
  if (!user) return <p>Loading…</p>;
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!peer || !text.trim()) return;
    try {
      const m = await api("/messages/" + peer._id, "POST", { text });
      setMsgs((x) => [...x, m]);
      setText("");
      setErr("");
      loadConvos();
    } catch (er: any) {
      setErr(er.message);
    }
  }
  const lastMine = [...msgs].reverse().find((m) => m.sender === user._id),
    showMain = !!peer || !!profileId;
  const person = (u: any, extra?: React.ReactNode) => (
    <li key={u._id} className="flex items-center gap-3">
      <button
        className="flex grow items-center gap-3 text-left"
        onClick={() => {
          setPeer(null);
          setProfileId(u._id);
          setQ("");
        }}
      >
        <Avatar name={u.name} />
        <span>
          <span className="block font-semibold">{u.name}</span>
          <span className="block text-sm text-slate-400">
            {u.username ? `@${u.username}` : u.location}
          </span>
        </span>
      </button>
      {extra}
    </li>
  );
  const tabBtn = (t: typeof tab, label: string, badge = 0) => (
    <button
      role="tab"
      aria-selected={tab === t}
      className={`ghost grow ${tab === t ? "border-cyan-400" : ""}`}
      onClick={() => setTab(t)}
    >
      {label}
      {badge > 0 && ` (${badge})`}
    </button>
  );
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
      <aside className={`glass space-y-3 ${showMain ? "hidden md:block" : ""}`}>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Messages</h1>
          <p role="status" className="text-sm text-slate-400">
            {live ? "Live" : "Offline"}
          </p>
        </div>
        <input
          className="input"
          aria-label="Search people"
          placeholder="Search by name or username"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {results ? (
          <ul className="space-y-3">
            {results.length ? (
              results.map((u) => person(u))
            ) : (
              <li className="text-slate-400">No one found.</li>
            )}
          </ul>
        ) : (
          <>
            <div role="tablist" className="flex gap-2">
              {tabBtn("messages", "Messages")}
              {tabBtn("friends", "Friends")}
              {tabBtn("requests", "Requests", reqs.incoming.length)}
            </div>
            {tab === "messages" && (
              <ul className="space-y-1">
                {ready && !convos.length && (
                  <li className="text-slate-400">
                    No conversations yet. Message an owner from an item page, or
                    find a friend.
                  </li>
                )}
                {convos.map((c) => (
                  <li key={c._id}>
                    <button
                      className="ghost flex w-full items-center gap-3 text-left"
                      onClick={() =>
                        open({ _id: c._id, name: c.peer?.name ?? "Unknown" })
                      }
                    >
                      <Avatar name={c.peer?.name ?? "?"} />
                      <span className="min-w-0 grow">
                        <span className="font-semibold">{c.peer?.name}</span>
                        {online.includes(c._id) && (
                          <span className="ml-2 text-xs text-emerald-400">
                            Online
                          </span>
                        )}
                        <span className="block truncate text-sm text-slate-400">
                          {c.last?.text}
                        </span>
                      </span>
                      <span className="text-right text-xs text-slate-400">
                        {c.last && when(c.last.createdAt)}
                        {c.unread > 0 && (
                          <span
                            className="ml-2 rounded-full bg-indigo-500 px-2 text-white"
                            aria-label="unread messages"
                          >
                            {c.unread}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {tab === "friends" && (
              <>
                <ul className="space-y-3">
                  {!friends.items.length && (
                    <li className="text-slate-400">
                      No friends yet. Search for someone above and send a
                      request.
                    </li>
                  )}
                  {friends.items.map((u) =>
                    person(
                      u,
                      <button
                        className="ghost"
                        onClick={() => open({ _id: u._id, name: u.name })}
                      >
                        Message
                      </button>,
                    ),
                  )}
                </ul>
                {friends.total > 20 && (
                  <div className="flex items-center gap-2">
                    <button
                      className="ghost"
                      disabled={fpage <= 1}
                      onClick={() => setFpage(fpage - 1)}
                    >
                      Previous
                    </button>
                    <span>Page {fpage}</span>
                    <button
                      className="ghost"
                      disabled={fpage * 20 >= friends.total}
                      onClick={() => setFpage(fpage + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
            {tab === "requests" && (
              <div className="space-y-4">
                <section>
                  <h2 className="mb-2 font-semibold">Received</h2>
                  <ul className="space-y-3">
                    {!reqs.incoming.length && (
                      <li className="text-slate-400">No requests waiting.</li>
                    )}
                    {reqs.incoming.map((r: any) =>
                      person(
                        r.user,
                        <span className="flex gap-1">
                          <button
                            className="btn !px-3"
                            onClick={() =>
                              api(`/friends/${r._id}/accept`, "PATCH")
                                .then(loadFriends)
                                .catch((e) => setErr(e.message))
                            }
                          >
                            Accept
                          </button>
                          <button
                            className="ghost"
                            onClick={() =>
                              api(`/friends/${r._id}/decline`, "PATCH")
                                .then(loadFriends)
                                .catch((e) => setErr(e.message))
                            }
                          >
                            Decline
                          </button>
                        </span>,
                      ),
                    )}
                  </ul>
                </section>
                <section>
                  <h2 className="mb-2 font-semibold">Sent</h2>
                  <ul className="space-y-3">
                    {!reqs.outgoing.length && (
                      <li className="text-slate-400">
                        You haven't sent any requests.
                      </li>
                    )}
                    {reqs.outgoing.map((r: any) =>
                      person(
                        r.user,
                        <span className="flex items-center gap-2 text-sm">
                          <span className="text-slate-400">
                            {r.status === "pending" ? "Pending" : "Declined"}
                          </span>
                          {r.status === "pending" && (
                            <button
                              className="ghost"
                              onClick={() =>
                                api(`/friends/${r._id}/cancel`, "PATCH")
                                  .then(loadFriends)
                                  .catch((e) => setErr(e.message))
                              }
                            >
                              Cancel
                            </button>
                          )}
                        </span>,
                      ),
                    )}
                  </ul>
                </section>
              </div>
            )}
          </>
        )}
        {err && !peer && (
          <p role="alert" className="text-red-400">
            {err}
          </p>
        )}
      </aside>
      <section
        className={`glass min-h-96 flex-col gap-2 ${showMain ? "flex" : "hidden md:flex"}`}
      >
        {(peer || profileId) && (
          <button
            className="ghost self-start md:hidden"
            onClick={() => {
              setPeer(null);
              setProfileId(null);
            }}
          >
            Back
          </button>
        )}
        {profileId ? (
          <ProfilePanel
            id={profileId}
            refresh={tick}
            onChanged={loadFriends}
            onMessage={open}
          />
        ) : !peer ? (
          <p className="text-slate-400">
            Choose a conversation, or search for someone.
          </p>
        ) : (
          <>
            <button
              className="flex items-center gap-3 self-start text-left"
              onClick={() => setProfileId(peer._id)}
              aria-label={`Open ${peer.name}'s profile`}
            >
              <Avatar name={peer.name} />
              <h2 className="text-xl font-bold">{peer.name}</h2>
            </button>
            <ul className="flex grow flex-col gap-2">
              {msgs.length === 0 && (
                <li className="text-slate-400">No messages yet. Say hello.</li>
              )}
              {msgs.map((m) => (
                <li
                  key={m._id}
                  title={when(m.createdAt)}
                  className={`max-w-[80%] rounded-2xl px-3 py-2 ${m.sender === user._id ? "self-end bg-indigo-500/40" : "self-start bg-white/10"}`}
                >
                  {m.text}
                </li>
              ))}
            </ul>
            {lastMine?.read && (
              <p className="self-end text-xs text-slate-400">Read</p>
            )}
            {typing && (
              <p className="text-sm text-cyan-300">{peer.name} is typing…</p>
            )}
            {err && (
              <p role="alert" className="text-red-400">
                {err}
              </p>
            )}
            <form onSubmit={send} className="flex gap-2">
              <input
                className="input"
                aria-label="Message"
                value={text}
                maxLength={1000}
                placeholder="Write a message"
                onChange={(e) => {
                  setText(e.target.value);
                  if (Date.now() - lastTyping.current > 1000) {
                    lastTyping.current = Date.now();
                    sock.current?.emit("typing", peer._id);
                  }
                }}
              />
              <button className="btn">Send</button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
