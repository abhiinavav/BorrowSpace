"use client";
import { useEffect, useState } from "react";
import { api, Card, Item, categories } from "../../lib/api";
export default function Explore() {
  const [q, setQ] = useState<Record<string, string>>();
  const [data, setData] = useState<{ items: Item[]; total: number }>();
  const [error, setError] = useState("");
  useEffect(() => {
    setQ({
      page: "1",
      ...Object.fromEntries(new URLSearchParams(location.search)),
    });
  }, []);
  useEffect(() => {
    if (!q) return;
    let live = true;
    const t = setTimeout(
      () =>
        api(
          "/listings?" +
            new URLSearchParams(Object.entries(q).filter(([, v]) => v)),
        )
          .then((d) => {
            if (live) {
              setData(d);
              setError("");
            }
          })
          .catch((e) => live && setError(e.message)),
      300,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  const set = (k: string, v: string) => setQ({ ...q, page: "1", [k]: v });
  const page = Number(q?.page ?? 1),
    pages = Math.max(1, Math.ceil((data?.total ?? 0) / 12));
  const select = (k: string, label: string, options: string[]) => (
    <select
      aria-label={label}
      className="input"
      value={q?.[k] ?? ""}
      onChange={(e) => set(k, e.target.value)}
    >
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
  return (
    <>
      <h1 className="mb-6 text-4xl font-bold">Explore items</h1>
      <div className="mb-6 grid gap-3 md:grid-cols-4">
        <input
          aria-label="Search"
          className="input"
          placeholder="Search items"
          value={q?.search ?? ""}
          onChange={(e) => set("search", e.target.value)}
        />
        {select("category", "All categories", categories)}
        {select("condition", "Any condition", [
          "New",
          "Like New",
          "Good",
          "Fair",
        ])}
        {select("sort", "Newest first", ["oldest", "title"])}
      </div>
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
      {!data ? (
        <p>Loading items…</p>
      ) : !data.items.length ? (
        <p className="text-slate-400">No items match. Try fewer filters.</p>
      ) : (
        <div className="grid-cards">
          {data.items.map((i) => (
            <Card key={i._id} item={i} />
          ))}
        </div>
      )}
      <div className="mt-6 flex items-center gap-3">
        <button
          className="ghost"
          disabled={page <= 1}
          onClick={() => setQ({ ...q, page: String(page - 1) })}
        >
          Previous
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button
          className="ghost"
          disabled={page >= pages}
          onClick={() => setQ({ ...q, page: String(page + 1) })}
        >
          Next
        </button>
      </div>
    </>
  );
}
