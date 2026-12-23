
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Flag,
  MessageCircle,
  ShieldCheck,
  Star,
  UserPlus,
  UserRound,
  Users,
  UserMinus,
} from "lucide-react";
import { api, useAuth } from "../lib/api";

export function Avatar({
  name,
  size = 40,
}: {
  name: string;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#dce9df] to-[#b9cfbf] font-bold text-[#294536]"
      style={{ width: size, height: size }}
    >
      {(name || "?")[0].toUpperCase()}
    </span>
  );
}

const reasons = [
  "Abusive behaviour",
  "Suspicious listing",
  "Inappropriate content",
  "Other",
];

export default function ProfilePanel({
  id,
  onMessage,
  onChanged,
  refresh = 0,
}: {
  id: string;
  onMessage: (p: { _id: string; name: string }) => void;
  onChanged?: () => void;
  refresh?: number;
}) {
  useAuth();

  const [p, setP] = useState<any>();
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [report, setReport] = useState("");
  const [reporting, setReporting] = useState(false);

  const load = useCallback(() => {
    return api(`/users/${id}`)
      .then((x) => {
        setP(x);
        setErr("");
      })
      .catch((e) => {
        setP(undefined);
        setErr(e.message);
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load, refresh]);

  if (err) {
    return (
      <div className="rounded-3xl border border-red-100 bg-white p-8 text-center">
        <p className="font-semibold text-slate-800">
          Unable to load this profile
        </p>
        <p className="mt-2 text-sm text-red-500">{err}</p>
        <button
          onClick={load}
          className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!p) {
    return (
      <div className="animate-pulse space-y-5 rounded-3xl bg-white p-8">
        <div className="h-24 w-24 rounded-full bg-slate-100" />
        <div className="h-6 w-1/2 rounded bg-slate-100" />
        <div className="h-4 w-3/4 rounded bg-slate-100" />
        <div className="h-24 rounded-2xl bg-slate-100" />
      </div>
    );
  }

  const run = async (f: () => Promise<unknown>) => {
    try {
      await f();
      await load();
      onChanged?.();
      setNote("Your changes have been updated.");
    } catch (e: any) {
      setNote(e.message);
    }
  };

  async function sendReport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);

    try {
      setReporting(true);
      await api("/reports", "POST", {
        targetType: "user",
        target: id,
        category: f.get("category"),
        description: f.get("description"),
      });
      form.reset();
      setReport("Report submitted. Our team will review it.");
    } catch (e: any) {
      setReport(e.message);
    } finally {
      setReporting(false);
    }
  }

  const isSelf = p.friendship === "self";

  const stats = [
    { label: "Items lent", value: p.itemsLent ?? 0, icon: UserRound },
    { label: "Items borrowed", value: p.itemsBorrowed ?? 0, icon: Users },
    {
      label: "Completed exchanges",
      value: p.completedExchanges ?? 0,
      icon: ShieldCheck,
    },
  ];

  const friendshipText: Record<string, string> = {
    friends: "You're connected",
    outgoing: "Request sent",
    incoming: "Wants to connect",
    none: "Not connected yet",
  };

  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      {/* Cover */}
      <div className="relative h-36 overflow-hidden bg-[#294536] sm:h-44">
        <div className="absolute -right-10 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="absolute bottom-5 left-7 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/60">
          BorrowSpace community
        </div>
      </div>

      <div className="px-5 pb-7 sm:px-8">
        {/* Profile heading */}
        <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
          <div className="rounded-full border-[5px] border-white">
            <Avatar name={p.name} size={92} />
          </div>

          {isSelf ? (
            <Link
              href="/profile"
              className="mb-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-[#42664e] hover:text-[#42664e]"
            >
              Edit profile <ArrowUpRight size={15} />
            </Link>
          ) : (
            <button
              onClick={() => onMessage({ _id: id, name: p.name })}
              className="mb-2 inline-flex items-center gap-2 rounded-xl bg-[#294536] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#1d3528]"
            >
              <MessageCircle size={16} />
              Message
            </button>
          )}
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">
              {p.name}
            </h2>
            {p.friendship === "friends" && (
              <span className="flex items-center gap-1 rounded-full bg-[#edf3ee] px-2.5 py-1 text-[10px] font-semibold text-[#42664e]">
                <Check size={12} /> Connected
              </span>
            )}
          </div>

          <p className="mt-1 text-sm text-slate-400">
            {p.username ? `@${p.username}` : "BorrowSpace member"}
          </p>

          {p.location && (
            <p className="mt-2 text-xs text-slate-500">
              {p.location}
            </p>
          )}
        </div>

        {p.bio && (
          <p className="mt-5 max-w-2xl whitespace-pre-wrap text-sm leading-7 text-slate-600">
            {p.bio}
          </p>
        )}

        {/* Rating */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-600">
            <Star size={14} fill="currentColor" />
            {p.rating ? Number(p.rating).toFixed(1) : "New"}
          </span>
          <span className="text-xs text-slate-400">
            {p.reviewCount ?? 0} reviews
          </span>
        </div>

        {/* Statistics */}
        <div className="mt-7 grid grid-cols-3 gap-2">
          {stats.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-2xl bg-[#f7f8fa] p-3 sm:p-4"
            >
              <Icon size={17} className="mb-3 text-[#64816c]" />
              <p className="text-xl font-bold text-slate-900">{value}</p>
              <p className="mt-1 text-[10px] leading-4 text-slate-500">
                {label}
              </p>
            </div>
          ))}
        </div>

        {/* Member date */}
        <div className="mt-6 flex items-center gap-2 text-xs text-slate-400">
          <CalendarDays size={15} />
          Member since{" "}
          {p.memberSince
            ? new Date(p.memberSince).toLocaleDateString([], {
                month: "long",
                year: "numeric",
              })
            : "—"}
        </div>

        {/* Friendship actions */}
        {!isSelf && (
          <section className="mt-7 border-t border-slate-100 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Your connection
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {friendshipText[p.friendship] ?? "Community member"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {p.friendship === "none" && (
                  <button
                    onClick={() => run(() => api(`/friends/${id}`, "POST"))}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#294536] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1d3528]"
                  >
                    <UserPlus size={15} /> Add friend
                  </button>
                )}

                {p.friendship === "incoming" && (
                  <>
                    <button
                      onClick={() =>
                        run(() =>
                          api(`/friends/${p.requestId}/accept`, "PATCH"),
                        )
                      }
                      className="rounded-xl bg-[#294536] px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      Accept request
                    </button>
                    <button
                      onClick={() =>
                        run(() =>
                          api(`/friends/${p.requestId}/decline`, "PATCH"),
                        )
                      }
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
                    >
                      Decline
                    </button>
                  </>
                )}

                {p.friendship === "outgoing" && (
                  <button
                    onClick={() =>
                      run(() =>
                        api(`/friends/${p.requestId}/cancel`, "PATCH"),
                      )
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
                  >
                    Cancel request
                  </button>
                )}

                {p.friendship === "friends" && (
                  <button
                    onClick={() => {
                      if (confirm("Remove this person from your friends?")) {
                        run(() => api(`/friends/${id}`, "DELETE"));
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:text-rose-600"
                  >
                    <UserMinus size={15} /> Remove friend
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {note && (
          <p role="status" className="mt-4 rounded-xl bg-[#edf3ee] p-3 text-xs text-[#42664e]">
            {note}
          </p>
        )}

        {/* Report */}
        {!isSelf && (
          <details className="mt-7 border-t border-slate-100 pt-5">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-slate-400 hover:text-rose-600">
              <Flag size={14} /> Report this user
            </summary>

            <form onSubmit={sendReport} className="mt-4 space-y-3">
              <select
                name="category"
                aria-label="Report category"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-[#78917e]"
              >
                {reasons.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>

              <textarea
                name="description"
                aria-label="Reason for report"
                placeholder="Tell us what happened..."
                required
                minLength={10}
                maxLength={1000}
                rows={3}
                className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-[#78917e]"
              />

              <button
                disabled={reporting}
                className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
              >
                {reporting ? "Submitting..." : "Submit report"}
              </button>

              {report && (
                <p role="status" className="text-xs text-slate-500">
                  {report}
                </p>
              )}
            </form>
          </details>
        )}
      </div>
    </div>
  );
}
