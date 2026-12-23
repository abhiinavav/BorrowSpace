"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, useAuth } from "../../../lib/api";

const when = (d: string) =>
  new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
export default function Exchange() {
  const { id } = useParams<{ id: string }>(),
    { user } = useAuth(),
    router = useRouter();
  const [r, setR] = useState<any>(),
    [records, setRecords] = useState<any[]>([]),
    [msg, setMsg] = useState("");
  const load = useCallback(
    () =>
      Promise.all([api(`/requests/${id}`), api(`/requests/${id}/conditions`)])
        .then(([a, b]) => {
          setR(a);
          setRecords(b);
        })
        .catch((e) => setMsg(e.message)),
    [id],
  );
  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (user) load();
  }, [user, load, router]);
  if (!user || !r) return <p>{msg || "Loading exchange…"}</p>;
  const run = async (f: () => Promise<unknown>, ok: string) => {
    try {
      await f();
      await load();
      setMsg(ok);
    } catch (e: any) {
      setMsg(e.message);
    }
  };
  const isOwner = r.owner._id === user._id,
    m = r.meetup,
    s = r.status;
  const agreed = m?.confirmedBy?.length === 2,
    mine = m?.confirmedBy?.includes(user._id);
  const proposer =
    m?.proposedBy === r.owner._id ? r.owner.name : r.borrower.name;
  const phases =
    (
      {
        Approved: ["handover"],
        "Handed Over": ["handover", "return"],
        "Return Requested": ["return"],
        Returned: ["return"],
      } as any
    )[s] ?? [];
  const step = (path: string, label: string) => (
    <button
      className="btn"
      onClick={() =>
        run(() => api(`/requests/${id}/${path}`, "PATCH"), "Updated")
      }
    >
      {label}
    </button>
  );
  function propose(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: any = {
      place: f.get("place"),
      address: f.get("address"),
      at: new Date(String(f.get("at"))).toISOString(),
    };
    if (f.get("lat") && f.get("lng")) {
      body.lat = Number(f.get("lat"));
      body.lng = Number(f.get("lng"));
    }
    run(
      () => api(`/requests/${id}/meetup`, "PUT", body),
      "Meetup proposed. The other person needs to confirm it",
    );
  }
  function record(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      form = e.currentTarget;
    run(async () => {
      await api(`/requests/${id}/conditions`, "POST", {
        phase: f.get("phase"),
        description: f.get("description"),
        damage: f.get("damage"),
      });
      form.reset();
    }, "Condition recorded");
  }
  return (
    <div className="space-y-8">
      <Link href="/dashboard" className="text-sm text-cyan-300">
        Back to dashboard
      </Link>
      <h1 className="text-4xl font-bold">{r.listing?.title}</h1>
      <p className="text-slate-400">
        {r.start} to {r.end}.{" "}
        {isOwner ? `Borrower: ${r.borrower.name}` : `Owner: ${r.owner.name}`}.{" "}
        <span className="text-cyan-300">{s}</span>
      </p>
      <p role="status" className="min-h-6 text-cyan-300">
        {msg}
      </p>

      <section className="glass space-y-3">
        <h2 className="text-2xl font-bold">Meetup</h2>
        {m?.place ? (
          <>
            <p>
              <strong>{m.place}</strong>
              {m.address && `, ${m.address}`}
              <br />
              {when(m.at)}. Proposed by {proposer}.
              {m.lat != null && (
                <>
                  {" "}
                  <a
                    className="text-cyan-300 underline"
                    target="_blank"
                    rel="noreferrer"
                    href={`https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lng}#map=17/${m.lat}/${m.lng}`}
                  >
                    View map pin
                  </a>
                </>
              )}
            </p>
            <p role="status">
              {agreed
                ? "Both of you have agreed to this meetup."
                : `Confirmed by ${m.confirmedBy.length} of 2.`}
            </p>
            {s === "Approved" && !mine && (
              <button
                className="btn"
                onClick={() =>
                  run(
                    () =>
                      api(`/requests/${id}/meetup/confirm`, "POST", {
                        version: m.version,
                      }),
                    "You confirmed the meetup",
                  )
                }
              >
                Confirm this meetup
              </button>
            )}
          </>
        ) : (
          <p className="text-slate-400">No meetup proposed yet.</p>
        )}
        {s === "Approved" ? (
          <form onSubmit={propose} className="grid gap-2 md:grid-cols-2">
            <h3 className="font-semibold md:col-span-2">
              {m?.place
                ? "Suggest a different place or time"
                : "Propose a meetup"}
            </h3>
            <input
              className="input"
              name="place"
              aria-label="Place name"
              placeholder="Place name"
              required
              minLength={2}
              maxLength={100}
            />
            <input
              className="input"
              name="address"
              aria-label="Address"
              placeholder="Address"
              maxLength={200}
            />
            <input
              className="input"
              name="at"
              aria-label="Date and time"
              type="datetime-local"
              required
            />
            <div className="flex gap-2">
              <input
                className="input"
                name="lat"
                aria-label="Latitude"
                placeholder="Latitude"
                type="number"
                step="any"
                min={-90}
                max={90}
              />
              <input
                className="input"
                name="lng"
                aria-label="Longitude"
                placeholder="Longitude"
                type="number"
                step="any"
                min={-180}
                max={180}
              />
            </div>
            <button className="btn md:col-span-2">Send proposal</button>
          </form>
        ) : (
          <p className="text-sm text-slate-400">
            Meetups can only be changed while the booking is approved.
          </p>
        )}
      </section>

      <section className="glass space-y-3">
        <h2 className="text-2xl font-bold">Handover and return</h2>
        {isOwner && s === "Approved" && (
          <>
            <button
              className="btn"
              disabled={!agreed}
              onClick={() =>
                run(
                  () => api(`/requests/${id}/handover`, "PATCH"),
                  "Handover confirmed",
                )
              }
            >
              Confirm handover
            </button>
            {!agreed && (
              <p className="text-sm text-slate-400">
                Available once you both agree on a meetup.
              </p>
            )}
          </>
        )}
        {!isOwner && s === "Approved" && (
          <p className="text-slate-400">
            The owner confirms the handover once you have both agreed on a
            meetup.
          </p>
        )}
        {!isOwner &&
          s === "Handed Over" &&
          step("return-request", "Start return")}
        {isOwner &&
          s === "Return Requested" &&
          step("confirm-return", "Confirm return")}
        {["Pending", "Rejected", "Cancelled"].includes(s) && (
          <p className="text-slate-400">
            Nothing to do for a {s.toLowerCase()} request.
          </p>
        )}
      </section>

      <section className="glass space-y-3">
        <h2 className="text-2xl font-bold">Item condition</h2>
        {records.length ? (
          <ul className="space-y-2">
            {records.map((c) => (
              <li key={c._id} className="rounded-xl bg-white/5 p-3">
                <p className="text-sm text-cyan-300">
                  {c.phase === "handover" ? "Before handover" : "At return"}, by{" "}
                  {c.author?.name}, {when(c.createdAt)}
                </p>
                <p>{c.description}</p>
                {c.damage && (
                  <p className="text-sm text-amber-300">Damage: {c.damage}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-400">No condition records yet.</p>
        )}
        {phases.length > 0 && (
          <form onSubmit={record} className="grid gap-2">
            <select name="phase" aria-label="Record type" className="input">
              {phases.map((p: string) => (
                <option key={p} value={p}>
                  {p === "handover" ? "Before handover" : "At return"}
                </option>
              ))}
            </select>
            <textarea
              name="description"
              aria-label="Condition"
              className="input"
              placeholder="Describe the item's condition"
              required
              minLength={3}
              maxLength={1000}
            />
            <input
              name="damage"
              aria-label="Damage"
              className="input"
              placeholder="Any damage (optional)"
              maxLength={500}
            />
            <button className="btn">Save record</button>
          </form>
        )}
      </section>
    </div>
  );
}
