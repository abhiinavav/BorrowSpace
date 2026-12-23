"use client";
import { useCallback, useEffect, useState } from "react";
import { api, useAuth } from "../../lib/api";

const stats: [string, string][] = [
  ["users", "Users"],
  ["activeUsers", "Active users"],
  ["listings", "Active listings"],
  ["activeTransactions", "Active exchanges"],
  ["completedTransactions", "Completed exchanges"],
  ["pendingReports", "Open reports"],
  ["openDisputes", "Open disputes"],
];

function ReportRow({
  r,
  act,
}: {
  r: any;
  act: (id: string, status: string, resolution?: string) => void;
}) {
  const [note, setNote] = useState("");
  const closed = r.status === "Resolved" || r.status === "Dismissed";
  return (
    <li className="glass space-y-2">
      <p>
        <span className="text-cyan-300">{r.category}</span> on a {r.targetType},
        from {r.reporter?.name}. <strong>{r.status}</strong>
      </p>
      <p className="text-sm text-slate-300">{r.description}</p>
      {closed ? (
        <p className="text-sm text-slate-400">Resolution: {r.resolution}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <input
            className="input !w-auto grow"
            aria-label="Resolution note"
            placeholder="Resolution note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          {r.status === "Open" && (
            <button
              className="ghost"
              onClick={() => act(r._id, "Under Review")}
            >
              Start review
            </button>
          )}
          <button
            className="ghost"
            disabled={note.trim().length < 3}
            onClick={() => act(r._id, "Resolved", note)}
          >
            Resolve
          </button>
          <button
            className="ghost"
            disabled={note.trim().length < 3}
            onClick={() => act(r._id, "Dismissed", note)}
          >
            Dismiss
          </button>
        </div>
      )}
    </li>
  );
}

export default function Admin() {
  const { user } = useAuth();
  const [d, setD] = useState<any>(),
    [reports, setReports] = useState<any[]>([]),
    [users, setUsers] = useState<any[]>([]),
    [listings, setListings] = useState<any[]>([]);
  const [search, setSearch] = useState(""),
    [msg, setMsg] = useState("");
  const load = useCallback(
    () =>
      Promise.all([
        api("/admin/dashboard"),
        api("/admin/reports"),
        api("/admin/users?" + new URLSearchParams({ search })),
        api("/admin/listings"),
      ])
        .then(([a, b, c, e]) => {
          setD(a);
          setReports(b);
          setUsers(c);
          setListings(e);
        })
        .catch((e) => setMsg(e.message)),
    [search],
  );
  useEffect(() => {
    if (user?.role === "admin") {
      const t = setTimeout(load, 250);
      return () => clearTimeout(t);
    }
  }, [user, load]);
  if (user === undefined) return <p>Loading…</p>;
  if (user?.role !== "admin") return <p role="alert">Admins only.</p>;
  const run = async (f: () => Promise<unknown>) => {
    try {
      await f();
      await load();
      setMsg("Updated");
    } catch (e: any) {
      setMsg(e.message);
    }
  };
  return (
    <div className="space-y-10">
      <h1 className="text-4xl font-bold">Admin</h1>
      <p role="status" className="min-h-6 text-cyan-300">
        {msg}
      </p>
      {d && (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map(([k, l]) => (
            <li key={k} className="glass">
              <p className="text-3xl font-bold">{d[k]}</p>
              <p className="text-sm text-slate-400">{l}</p>
            </li>
          ))}
        </ul>
      )}
      <section>
        <h2 className="mb-3 text-2xl font-bold">Reports and disputes</h2>
        {reports.length ? (
          <ul className="space-y-3">
            {reports.map((r) => (
              <ReportRow
                key={r._id}
                r={r}
                act={(id, status, resolution) =>
                  run(() =>
                    api(`/admin/reports/${id}`, "PATCH", {
                      status,
                      resolution,
                    }),
                  )
                }
              />
            ))}
          </ul>
        ) : (
          <p className="text-slate-400">No reports yet.</p>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-2xl font-bold">Listings</h2>
        {listings.length ? (
          <ul className="grid-cards">
            {listings.map((l) => (
              <li key={l._id} className="glass space-y-2">
                <p className="font-semibold break-words">{l.title}</p>
                <p className="text-sm text-slate-400">
                  {l.owner?.name}, {l.status}
                </p>
                <div className="flex flex-wrap gap-2">
                  {l.status !== "Removed" && (
                    <button
                      className="ghost"
                      onClick={() =>
                        run(() =>
                          api(`/admin/listings/${l._id}/moderate`, "PATCH", {
                            action: "remove",
                          }),
                        )
                      }
                    >
                      Remove
                    </button>
                  )}
                  {l.status === "Active" && (
                    <button
                      className="ghost"
                      onClick={() =>
                        run(() =>
                          api(`/admin/listings/${l._id}/moderate`, "PATCH", {
                            action: "pause",
                          }),
                        )
                      }
                    >
                      Pause
                    </button>
                  )}
                  {l.status !== "Active" && (
                    <button
                      className="ghost"
                      onClick={() =>
                        run(() =>
                          api(`/admin/listings/${l._id}/moderate`, "PATCH", {
                            action: "restore",
                          }),
                        )
                      }
                    >
                      Restore
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-400">No listings.</p>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-2xl font-bold">Users</h2>
        <input
          className="input mb-3"
          aria-label="Search users"
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {users.length ? (
          <ul className="space-y-2">
            {users.map((u) => (
              <li
                key={u._id}
                className="glass flex flex-wrap items-center gap-3"
              >
                <span className="grow break-all">
                  {u.name}, {u.email} ({u.role}, {u.status})
                </span>
                {u.role !== "admin" &&
                  u._id !== user._id &&
                  (u.status === "active" ? (
                    <button
                      className="ghost"
                      onClick={() =>
                        run(() =>
                          api(`/admin/users/${u._id}/status`, "PATCH", {
                            status: "suspended",
                          }),
                        )
                      }
                    >
                      Suspend
                    </button>
                  ) : (
                    <button
                      className="ghost"
                      onClick={() =>
                        run(() =>
                          api(`/admin/users/${u._id}/status`, "PATCH", {
                            status: "active",
                          }),
                        )
                      }
                    >
                      Restore
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-400">No users match.</p>
        )}
      </section>
    </div>
  );
}
