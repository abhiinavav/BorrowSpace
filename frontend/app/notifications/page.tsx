"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Check,
  CheckCheck,
  Clock3,
  Inbox,
  ArrowUpRight,
} from "lucide-react";

import { api, useAuth } from "../../lib/api";
import { connectSocket } from "../../lib/socket";

type NotificationData = {
  items: any[];
  unread: number;
};

const formatDate = (date: string) =>
  new Date(date).toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function Notifications() {
  const { user } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<NotificationData>();
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const result = await api<NotificationData>("/notifications");
      setData(result);
      setErr("");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (!user) return;

    load();

    const socket = connectSocket();
    socket.on("notification", load);

    return () => {
      socket.close();
    };
  }, [user, router, load]);

  if (!user) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#f7f8fa]">
        <p className="text-sm text-slate-500">
          Loading your notifications…
        </p>
      </div>
    );
  }

  const act = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const unread = data?.unread ?? 0;

  const items =
    filter === "unread"
      ? data?.items.filter((n) => !n.read) ?? []
      : data?.items ?? [];

  return (
    <main className="min-h-[calc(100vh-120px)] bg-[#f7f8fa] px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-4xl">
        {/* Heading */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-500">
              Stay in the loop
            </p>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Notifications
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Updates about your activity and community.
            </p>
          </div>

          <div className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-rose-50 text-rose-500">
              <Bell size={17} />
            </span>

            <span>
              <span className="block text-lg font-bold leading-5">
                {unread}
              </span>
              <span className="text-[10px] font-medium text-slate-400">
                Unread
              </span>
            </span>
          </div>
        </div>

        {/* Notification panel */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_12px_45px_rgba(15,23,42,0.04)]">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setFilter("all")}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  filter === "all"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                All activity
              </button>

              <button
                onClick={() => setFilter("unread")}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  filter === "unread"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Unread
                {unread > 0 && (
                  <span className="ml-2 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] text-rose-600">
                    {unread}
                  </span>
                )}
              </button>
            </div>

            <button
              disabled={!unread}
              onClick={() =>
                act(() => api("/notifications/read-all", "PATCH"))
              }
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck size={15} />
              Mark all as read
            </button>
          </div>

          {err && (
            <div
              role="alert"
              className="mx-5 mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600 sm:mx-7"
            >
              {err}
            </div>
          )}

          {/* Loading */}
          {loading && !data ? (
            <div className="space-y-4 p-6">
              {[1, 2, 3].map((x) => (
                <div key={x} className="flex animate-pulse items-center gap-4">
                  <div className="h-11 w-11 rounded-2xl bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 rounded bg-slate-100" />
                    <div className="h-2 w-1/3 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : !items.length ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center px-6 text-center">
              <div className="mb-5 grid h-16 w-16 place-items-center rounded-[24px] bg-indigo-50 text-indigo-500">
                {filter === "unread" ? (
                  <CheckCheck size={27} />
                ) : (
                  <Inbox size={27} />
                )}
              </div>

              <h2 className="text-lg font-bold text-slate-800">
                {filter === "unread"
                  ? "You're all caught up"
                  : "No notifications yet"}
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
                {filter === "unread"
                  ? "There are no unread updates right now. You're up to date."
                  : "When someone interacts with you or sends an update, you'll see it here."}
              </p>

              {filter === "all" && (
                <Link
                  href="/explore"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-semibold text-white transition hover:bg-indigo-600"
                >
                  Explore BorrowSpace
                  <ArrowUpRight size={15} />
                </Link>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((n) => (
                <li
                  key={n._id}
                  className={`group flex items-start gap-4 px-5 py-5 transition sm:px-7 ${
                    n.read
                      ? "bg-white hover:bg-slate-50"
                      : "bg-indigo-50/40 hover:bg-indigo-50/70"
                  }`}
                >
                  {/* Activity icon */}
                  <div className="relative mt-0.5 shrink-0">
                    <div
                      className={`grid h-11 w-11 place-items-center rounded-2xl ${
                        n.read
                          ? "bg-slate-100 text-slate-500"
                          : "bg-indigo-100 text-indigo-600"
                      }`}
                    >
                      <Bell size={18} />
                    </div>

                    {!n.read && (
                      <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-indigo-500" />
                    )}
                  </div>

                  {/* Notification content */}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={n.link || "/notifications"}
                      onClick={() => {
                        if (!n.read) {
                          act(() =>
                            api(`/notifications/${n._id}/read`, "PATCH"),
                          );
                        }
                      }}
                      className="block"
                    >
                      <p
                        className={`break-words text-sm leading-6 ${
                          n.read
                            ? "font-medium text-slate-600"
                            : "font-semibold text-slate-900"
                        }`}
                      >
                        {n.text}
                      </p>

                      <span className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <Clock3 size={12} />
                        {formatDate(n.createdAt)}
                      </span>
                    </Link>
                  </div>

                  {/* Read action */}
                  {!n.read && (
                    <button
                      title="Mark as read"
                      aria-label="Mark notification as read"
                      onClick={() =>
                        act(() =>
                          api(`/notifications/${n._id}/read`, "PATCH"),
                        )
                      }
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 opacity-100 transition hover:bg-white hover:text-indigo-600 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <Check size={17} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Footer */}
          {data && data.items.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-4 text-center sm:px-7">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                You're viewing your latest activity
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}