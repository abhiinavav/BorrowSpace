"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, useAuth } from "../lib/api";

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 font-bold text-white"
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
  const [p, setP] = useState<any>(),
    [err, setErr] = useState(""),
    [note, setNote] = useState(""),
    [report, setReport] = useState("");
  const load = useCallback(
    () =>
      api(`/users/${id}`)
        .then((x) => {
          setP(x);
          setErr("");
        })
        .catch((e) => {
          setP(undefined);
          setErr(e.message);
        }),
    [id],
  );
  useEffect(() => {
    load();
  }, [load, refresh]);
  if (err)
    return (
      <p role="alert" className="text-red-400">
        {err}
      </p>
    );
  if (!p) return <p>Loading profile…</p>;
  const run = async (f: () => Promise<unknown>) => {
    try {
      await f();
      await load();
      onChanged?.();
      setNote("");
    } catch (e: any) {
      setNote(e.message);
    }
  };
  const act = (label: string, f: () => Promise<unknown>, ghost = true) => (
    <button className={ghost ? "ghost" : "btn"} onClick={() => run(f)}>
      {label}
    </button>
  );
  async function sendReport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    try {
      await api("/reports", "POST", {
        targetType: "user",
        target: id,
        category: f.get("category"),
        description: f.get("description"),
      });
      form.reset();
      setReport("Report sent. We'll review it.");
    } catch (er: any) {
      setReport(er.message);
    }
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar name={p.name} size={72} />
        <div>
          <h2 className="text-2xl font-bold break-words">{p.name}</h2>
          <p className="text-slate-400">
            {p.username ? `@${p.username}` : "No username yet"}, {p.location}
          </p>
        </div>
      </div>
      {p.bio && <p className="text-slate-300">{p.bio}</p>}
      <p>
        {p.rating
          ? `${p.rating} out of 5 from ${p.reviewCount} review${p.reviewCount === 1 ? "" : "s"}`
          : "No reviews yet"}
      </p>
      <ul className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Items lent", p.itemsLent],
          ["Items borrowed", p.itemsBorrowed],
          ["Completed exchanges", p.completedExchanges],
        ].map(([l, v]) => (
          <li key={l} className="rounded-xl bg-white/5 p-3">
            <p className="text-2xl font-bold">{v}</p>
            <p className="text-xs text-slate-400">{l}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-slate-400">
        Member since{" "}
        {new Date(p.memberSince).toLocaleDateString([], {
          month: "long",
          year: "numeric",
        })}
      </p>
      {p.friendship === "self" ? (
        <Link href="/profile" className="btn">
          Edit profile
        </Link>
      ) : (
        <>
          <p role="status" className="text-cyan-300">
            {
              {
                friends: "You are friends",
                outgoing: "Friend request sent",
                incoming: "Sent you a friend request",
                none: "Not friends yet",
              }[p.friendship as "none"]
            }
          </p>
          <div className="flex flex-wrap gap-2">
            {p.friendship === "none" &&
              act("Add friend", () => api(`/friends/${id}`, "POST"), false)}
            {p.friendship === "incoming" && (
              <>
                {act(
                  "Accept request",
                  () => api(`/friends/${p.requestId}/accept`, "PATCH"),
                  false,
                )}
                {act("Decline request", () =>
                  api(`/friends/${p.requestId}/decline`, "PATCH"),
                )}
              </>
            )}
            {p.friendship === "outgoing" &&
              act("Cancel request", () =>
                api(`/friends/${p.requestId}/cancel`, "PATCH"),
              )}
            {p.friendship === "friends" &&
              act("Remove friend", () => api(`/friends/${id}`, "DELETE"))}
            <button
              className="ghost"
              onClick={() => onMessage({ _id: id, name: p.name })}
            >
              Message
            </button>
          </div>
          {note && (
            <p role="alert" className="text-red-400">
              {note}
            </p>
          )}
          <details className="border-t border-white/10 pt-3">
            <summary className="cursor-pointer text-sm text-slate-400">
              Report user
            </summary>
            <form onSubmit={sendReport} className="mt-3 space-y-2">
              <select
                name="category"
                aria-label="Report category"
                className="input"
              >
                {reasons.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <textarea
                name="description"
                aria-label="Reason"
                className="input"
                placeholder="What happened?"
                required
                minLength={10}
                maxLength={1000}
              />
              <button className="ghost">Send report</button>
              <p role="status" className="text-sm">
                {report}
              </p>
            </form>
          </details>
        </>
      )}
    </div>
  );
}
