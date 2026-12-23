"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, useAuth } from "../../lib/api";
import { connectSocket } from "../../lib/socket";

export default function Notifications() {
  const { user } = useAuth(),
    router = useRouter();
  const [d, setD] = useState<{ items: any[]; unread: number }>(),
    [err, setErr] = useState("");
  const load = useCallback(
    () =>
      api("/notifications")
        .then(setD)
        .catch((e) => setErr(e.message)),
    [],
  );
  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (!user) return;
    load();
    const s = connectSocket();
    s.on("notification", load);
    return () => {
      s.close();
    };
  }, [user, router, load]);
  if (!user) return <p>Loading…</p>;
  const act = (f: () => Promise<unknown>) =>
    f()
      .then(load)
      .catch((e) => setErr(e.message));
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <h1 className="mr-auto text-4xl font-bold">Notifications</h1>
        <span role="status">{d?.unread ?? 0} unread</span>
        <button
          className="ghost"
          disabled={!d?.unread}
          onClick={() => act(() => api("/notifications/read-all", "PATCH"))}
        >
          Mark all as read
        </button>
      </div>
      {err && (
        <p role="alert" className="text-red-400">
          {err}
        </p>
      )}
      {!d ? (
        <p>Loading notifications…</p>
      ) : !d.items.length ? (
        <p className="text-slate-400">
          Nothing yet. You'll see requests, approvals and messages here.
        </p>
      ) : (
        <ul className="space-y-2">
          {d.items.map((n) => (
            <li
              key={n._id}
              className={`glass flex flex-wrap items-center gap-3 ${n.read ? "opacity-60" : ""}`}
            >
              <Link href={n.link} className="grow">
                {n.text}
              </Link>
              <time className="text-xs text-slate-400">
                {new Date(n.createdAt).toLocaleString()}
              </time>
              {!n.read && (
                <button
                  className="ghost"
                  onClick={() =>
                    act(() => api(`/notifications/${n._id}/read`, "PATCH"))
                  }
                >
                  Mark as read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
