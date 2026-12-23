"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Circle,
  MessageCircle,
  MoreHorizontal,
  Search,
  Send,
  UserRound,
  Users,
} from "lucide-react";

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

const shortTime = (d?: string) => {
  if (!d) return "";
  return new Date(d).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function Messages() {
  const { user } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<"messages" | "friends" | "requests">(
    "messages",
  );

  const [convos, setConvos] = useState<any[]>([]);
  const [peer, setPeer] = useState<Peer | null>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [profileId, setProfileId] = useState<string | null>(null);

  const [friends, setFriends] = useState<{ items: any[]; total: number }>({
    items: [],
    total: 0,
  });

  const [fpage, setFpage] = useState(1);
  const [reqs, setReqs] = useState<any>({
    incoming: [],
    outgoing: [],
  });

  const [tick, setTick] = useState(0);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<any[] | null>(null);

  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [live, setLive] = useState(false);
  const [typing, setTyping] = useState(false);
  const [online, setOnline] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  const sock = useRef<any>(null);
  const peerRef = useRef<Peer | null>(null);
  const timer = useRef<any>(null);
  const lastTyping = useRef(0);
  const friendsRef = useRef<() => void>(() => {});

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
      Promise.all([
        api(`/friends?page=${fpage}`),
        api("/friends/requests"),
      ])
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
      setTyping(false);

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
      if (peerRef.current?._id === m.sender) {
        api(`/messages/${m.sender}`)
          .then(setMsgs)
          .catch(() => {});
      }

      loadConvos();
    });

    s.on("read", ({ by }: any) => {
      if (peerRef.current?._id === by) {
        api(`/messages/${by}`)
          .then(setMsgs)
          .catch(() => {});
      }
    });

    s.on("typing", ({ from }: any) => {
      if (peerRef.current?._id === from) {
        setTyping(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setTyping(false), 2500);
      }
    });

    s.on("presence", ({ user: u, online: o }: any) => {
      setOnline((prev) =>
        o ? [...new Set([...prev, u])] : prev.filter((x) => x !== u),
      );
    });

    s.on("friends:changed", () => friendsRef.current());

    const p = new URLSearchParams(location.search);

    if (p.get("with")) {
      open({
        _id: p.get("with")!,
        name: p.get("name") ?? "this person",
      });
    } else {
      loadConvos();
    }

    return () => {
      s.close();
      clearTimeout(timer.current);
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

  if (!user) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#f7f8fa]">
        <p className="text-sm text-slate-500">Loading your messages…</p>
      </div>
    );
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();

    if (!peer || !text.trim()) return;

    try {
      const m = await api(`/messages/${peer._id}`, "POST", {
        text: text.trim(),
      });

      setMsgs((x) => [...x, m]);
      setText("");
      setErr("");
      loadConvos();
    } catch (er: any) {
      setErr(er.message);
    }
  }

  const lastMine = [...msgs].reverse().find((m) => m.sender === user._id);
  const showMain = !!peer || !!profileId;

  const person = (u: any, extra?: React.ReactNode) => (
    <li
      key={u._id}
      className="flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-slate-50"
    >
      <button
        className="flex min-w-0 grow items-center gap-3 text-left"
        onClick={() => {
          setPeer(null);
          setProfileId(u._id);
          setQ("");
        }}
      >
        <Avatar name={u.name} />

        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-slate-800">
            {u.name}
          </span>

          <span className="block truncate text-xs text-slate-400">
            {u.username ? `@${u.username}` : u.location}
          </span>
        </span>
      </button>

      {extra}
    </li>
  );

  const tabBtn = (
    t: typeof tab,
    label: string,
    badge = 0,
    Icon?: any,
  ) => (
    <button
      role="tab"
      aria-selected={tab === t}
      onClick={() => setTab(t)}
      className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold transition ${
        tab === t
          ? "bg-slate-900 text-white shadow-sm"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      {Icon && <Icon size={15} />}
      {label}
      {badge > 0 && (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] ${
            tab === t
              ? "bg-white/20 text-white"
              : "bg-rose-100 text-rose-600"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );

 
{/* Replace the outer return layout in Messages with this structure.
    Keep your existing state, functions, effects and event handlers. */}

return (
  <main className="min-h-[75vh] bg-[#f7f8fa] px-3 py-5 text-slate-900 sm:px-6 sm:py-8">
    <div className="mx-auto max-w-[1450px]">
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64816c]">
          BorrowSpace / Connect
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Your conversations
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Stay connected with the people sharing your community.
        </p>
      </div>

      <div className="grid min-h-[680px] overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm md:grid-cols-[340px_minmax(0,1fr)]">
        {/* Inbox sidebar */}
        <aside className={`flex min-h-0 flex-col border-r border-slate-100 ${
          showMain ? "hidden md:flex" : "flex"
        }`}>
          <div className="border-b border-slate-100 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Messages</h2>
              <span className={`flex items-center gap-1.5 text-[10px] font-semibold ${
                live ? "text-emerald-600" : "text-slate-400"
              }`}>
                <span className={`h-2 w-2 rounded-full ${
                  live ? "bg-emerald-500" : "bg-slate-300"
                }`} />
                {live ? "Connected" : "Offline"}
              </span>
            </div>

            <div className="relative mt-5">
              <input
                className="h-11 w-full rounded-xl border border-slate-200 bg-[#f7f8fa] px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#78917e] focus:bg-white"
                aria-label="Search people"
                placeholder="Search people..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[#f4f6f4] p-1" role="tablist">
              {([
                ["messages", "Chats"],
                ["friends", "Friends"],
                ["requests", `Requests${reqs.incoming.length ? ` (${reqs.incoming.length})` : ""}`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                    tab === key
                      ? "bg-white text-[#294536] shadow-sm"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {results ? (
              <ul className="space-y-1">
                {results.length ? results.map((u) => person(u)) : (
                  <li className="p-5 text-center text-sm text-slate-400">
                    No people found.
                  </li>
                )}
              </ul>
            ) : (
              <>
                {tab === "messages" && (
                  <ul className="space-y-1">
                    {ready && !convos.length && (
                      <li className="px-4 py-10 text-center text-sm leading-6 text-slate-400">
                        No conversations yet.
                        <br />Find someone to start a conversation.
                      </li>
                    )}

                    {convos.map((c) => (
                      <li key={c._id}>
                        <button
                          onClick={() => open({
                            _id: c._id,
                            name: c.peer?.name ?? "Unknown",
                          })}
                          className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                            peer?._id === c._id
                              ? "bg-[#edf3ee]"
                              : "hover:bg-[#f7f8fa]"
                          }`}
                        >
                          <div className="relative">
                            <Avatar name={c.peer?.name ?? "?"} size={46} />
                            {online.includes(c._id) && (
                              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                            )}
                          </div>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-slate-800">
                              {c.peer?.name ?? "Community member"}
                            </span>
                            <span className="mt-1 block truncate text-xs text-slate-400">
                              {c.last?.text || "Start a conversation"}
                            </span>
                          </span>

                          <span className="flex shrink-0 flex-col items-end gap-2">
                            <span className="text-[9px] text-slate-400">
                              {c.last && when(c.last.createdAt)}
                            </span>
                            {c.unread > 0 && (
                              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#294536] px-1.5 text-[10px] font-bold text-white">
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
                  <ul className="space-y-2">
                    {!friends.items.length && (
                      <li className="p-5 text-center text-sm text-slate-400">
                        Your friends will appear here.
                      </li>
                    )}
                    {friends.items.map((u) =>
                      person(
                        u,
                        <button
                          className="rounded-lg bg-[#edf3ee] px-3 py-2 text-[10px] font-bold text-[#42664e]"
                          onClick={() => open({ _id: u._id, name: u.name })}
                        >
                          Message
                        </button>,
                      ),
                    )}
                  </ul>
                )}

                {tab === "requests" && (
                  <div className="space-y-6 p-2">
                    <section>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Received
                      </h3>
                      <ul className="space-y-3">
                        {!reqs.incoming.length && (
                          <li className="text-sm text-slate-400">
                            No incoming requests.
                          </li>
                        )}
                        {reqs.incoming.map((r: any) =>
                          person(
                            r.user,
                            <div className="flex gap-1">
                              <button
                                className="rounded-lg bg-[#294536] px-2 py-1.5 text-[10px] font-bold text-white"
                                onClick={() =>
                                  api(`/friends/${r._id}/accept`, "PATCH")
                                    .then(loadFriends)
                                    .catch((e) => setErr(e.message))
                                }
                              >
                                Accept
                              </button>
                              <button
                                className="rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-500"
                                onClick={() =>
                                  api(`/friends/${r._id}/decline`, "PATCH")
                                    .then(loadFriends)
                                    .catch((e) => setErr(e.message))
                                }
                              >
                                Decline
                              </button>
                            </div>,
                          ),
                        )}
                      </ul>
                    </section>

                    <section>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Sent
                      </h3>
                      <ul className="space-y-3">
                        {!reqs.outgoing.length && (
                          <li className="text-sm text-slate-400">
                            No sent requests.
                          </li>
                        )}
                        {reqs.outgoing.map((r: any) =>
                          person(
                            r.user,
                            <span className="text-[10px] text-slate-400">
                              {r.status === "pending" ? "Pending" : "Declined"}
                              {r.status === "pending" && (
                                <button
                                  className="ml-2 font-bold text-rose-500"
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
          </div>

          {err && !peer && (
            <p role="alert" className="border-t border-slate-100 p-3 text-xs text-rose-500">
              {err}
            </p>
          )}
        </aside>

        {/* Chat area */}
        <section className={`min-w-0 flex-col ${
          showMain ? "flex" : "hidden md:flex"
        }`}>
          {profileId ? (
            <div className="p-4 sm:p-6">
              <button
                className="mb-5 text-xs font-semibold text-slate-400 md:hidden"
                onClick={() => setProfileId(null)}
              >
                ← Back to chats
              </button>
              <ProfilePanel
                id={profileId}
                refresh={tick}
                onChanged={loadFriends}
                onMessage={open}
              />
            </div>
          ) : peer ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    className="mr-1 text-xs text-slate-400 md:hidden"
                    onClick={() => setPeer(null)}
                  >
                    ←
                  </button>
                  <button
                    onClick={() => setProfileId(peer._id)}
                    className="flex min-w-0 items-center gap-3 text-left"
                  >
                    <div className="relative">
                      <Avatar name={peer.name} size={42} />
                      {online.includes(peer._id) && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                      )}
                    </div>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-slate-900">
                        {peer.name}
                      </span>
                      <span className="mt-1 block text-[10px] text-slate-400">
                        {online.includes(peer._id) ? "Active now" : "BorrowSpace member"}
                      </span>
                    </span>
                  </button>
                </div>
                <button
                  onClick={() => setProfileId(peer._id)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-500 hover:bg-slate-50"
                >
                  View profile
                </button>
              </div>

              <div className="flex min-h-[430px] flex-1 flex-col gap-3 overflow-y-auto bg-[#fbfcfb] p-4 sm:p-6">
                {msgs.length === 0 && (
                  <div className="m-auto text-center">
                    <Avatar name={peer.name} size={64} />
                    <h3 className="mt-4 font-bold text-slate-800">
                      Say hello to {peer.name}
                    </h3>
                    <p className="mt-2 text-xs text-slate-400">
                      Start a conversation with your community.
                    </p>
                  </div>
                )}

                {msgs.map((m) => {
                  const mine = m.sender === user._id;
                  return (
                    <div
                      key={m._id}
                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[82%] sm:max-w-[70%]`}>
                        <div
                          title={when(m.createdAt)}
                          className={`rounded-2xl px-4 py-3 text-sm leading-6 ${
                            mine
                              ? "rounded-br-md bg-[#294536] text-white"
                              : "rounded-bl-md border border-slate-100 bg-white text-slate-700 shadow-sm"
                          }`}
                        >
                          {m.text}
                        </div>
                        <p className={`mt-1 text-[9px] text-slate-400 ${
                          mine ? "text-right" : "text-left"
                        }`}>
                          {when(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {typing && (
                  <p className="text-xs text-slate-400">
                    {peer.name} is typing…
                  </p>
                )}
                {lastMine?.read && (
                  <p className="text-right text-[10px] font-medium text-[#64816c]">
                    Seen
                  </p>
                )}
                {err && (
                  <p role="alert" className="text-xs text-rose-500">{err}</p>
                )}
              </div>

              <form
                onSubmit={send}
                className="flex items-center gap-2 border-t border-slate-100 bg-white p-3 sm:p-4"
              >
                <input
                  className="h-12 min-w-0 flex-1 rounded-full border border-slate-200 bg-[#f7f8fa] px-5 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#78917e] focus:bg-white"
                  aria-label="Message"
                  value={text}
                  maxLength={1000}
                  placeholder="Write a message..."
                  onChange={(e) => {
                    setText(e.target.value);
                    if (Date.now() - lastTyping.current > 1000) {
                      lastTyping.current = Date.now();
                      sock.current?.emit("typing", peer._id);
                    }
                  }}
                />
                <button
                  disabled={!text.trim()}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#294536] text-white transition hover:bg-[#1d3528] disabled:opacity-40"
                  aria-label="Send message"
                >
                  ↑
                </button>
              </form>
            </>
          ) : (
            <div className="flex min-h-[600px] flex-col items-center justify-center px-6 text-center">
              <div className="grid h-20 w-20 place-items-center rounded-full bg-[#edf3ee] text-[#42664e]">
                <MessageCircle size={34} strokeWidth={1.3} />
              </div>
              <h2 className="mt-6 text-xl font-bold text-slate-900">
                Your space to connect
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
                Select a conversation or find a community member to start chatting.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  </main>
);

}