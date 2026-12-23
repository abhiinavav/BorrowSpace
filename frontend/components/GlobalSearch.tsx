"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../lib/api";
import { Avatar } from "./ProfilePanel";

// Search box in the main navigation: finds any active user by name or username. Arrow keys move, Enter opens, Escape closes.
export default function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState(""),
    [items, setItems] = useState<any[]>([]),
    [total, setTotal] = useState(0),
    [page, setPage] = useState(1),
    [active, setActive] = useState(-1);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle"),
    [err, setErr] = useState(""),
    [open, setOpen] = useState(false);
  const run = useCallback(async (query: string, p: number) => {
    setState("loading");
    try {
      const r = await api(
        `/users/search?${new URLSearchParams({ q: query, page: String(p) })}`,
      );
      setItems((prev) => (p === 1 ? r.items : [...prev, ...r.items]));
      setTotal(r.total);
      setPage(p);
      setState("idle");
      setErr("");
    } catch (e: any) {
      setErr(e.message);
      setState("error");
    }
  }, []);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) {
      setItems([]);
      setTotal(0);
      setState("idle");
      setErr("");
      return;
    }
    const id = setTimeout(() => run(t, 1), 300); // debounce
    return () => clearTimeout(id);
  }, [q, run]);
  useEffect(() => setActive(-1), [items]);
  const show = open && q.trim().length >= 2;
  const go = (u: any) => {
    setOpen(false);
    setQ("");
    router.push(`/profile/${u._id}`);
  };
  function keys(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Enter" && show && items[active]) {
      e.preventDefault();
      go(items[active]);
    }
  }
  return (
    <div
      className="relative order-last w-full md:order-none md:w-72"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <input
        type="search"
        className="input !rounded-full"
        aria-label="Find people"
        placeholder="Find people by name or username"
        value={q}
        aria-expanded={show}
        aria-controls="people-results"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={keys}
      />
      {show && (
        <div
          id="people-results"
          className="glass absolute left-0 right-0 top-12 z-20 max-h-96 overflow-auto !p-2"
        >
          {state === "error" && (
            <p role="alert" className="p-2 text-red-400">
              {err}
            </p>
          )}
          {state === "loading" && !items.length && (
            <p role="status" className="p-2 text-slate-400">
              Searching…
            </p>
          )}
          {state === "idle" && !items.length && (
            <p role="status" className="p-2 text-slate-400">
              No one found.
            </p>
          )}
          <ul data-testid="search-results">
            {items.map((u, i) => (
              <li key={u._id}>
                <button
                  tabIndex={-1}
                  aria-current={i === active ? "true" : undefined}
                  data-active={i === active}
                  className={`flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/10 ${i === active ? "bg-white/10 ring-2 ring-cyan-400" : ""}`}
                  onClick={() => go(u)}
                >
                  <Avatar name={u.name} />
                  <span className="min-w-0 grow">
                    <span className="block font-semibold">{u.name}</span>
                    <span className="block truncate text-sm text-slate-400">
                      {u.username ? `@${u.username}, ` : ""}
                      {u.location}
                    </span>
                  </span>
                  <span className="text-xs text-slate-300">
                    {u.rating
                      ? `★ ${u.rating} (${u.reviewCount})`
                      : "No reviews"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {items.length < total && (
            <button
              className="ghost mt-2 w-full"
              aria-disabled={state === "loading"}
              onClick={() => state !== "loading" && run(q.trim(), page + 1)}
            >
              {state === "loading" ? "Loading…" : "Load more"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
