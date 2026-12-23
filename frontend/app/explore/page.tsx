
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  MapPin,
  PackageOpen,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { api, Item, categories } from "../../lib/api";

function DiscoverCard({ item }: { item: Item }) {
  const image = item.images?.[0] || item.image;

  return (
    <Link
      href={`/items/${item._id}`}
      className="group block overflow-hidden rounded-[22px] border border-slate-200/80 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_18px_45px_rgba(15,23,42,0.09)]"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#edf0f4]">
        {image ? (
          <img
            src={image}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-300">
            <PackageOpen size={38} strokeWidth={1.2} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">
              Image unavailable
            </span>
          </div>
        )}

        {/* Category */}
        <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/95 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-slate-700 shadow-sm backdrop-blur">
          {item.category}
        </span>

        {/* View arrow */}
        <span className="absolute bottom-4 right-4 grid h-10 w-10 translate-y-2 place-items-center rounded-full bg-white text-slate-900 opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight size={19} />
        </span>
      </div>

      {/* Details */}
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded-md bg-[#f1f4f2] px-2.5 py-1 text-[10px] font-semibold text-[#486653]">
            {item.condition}
          </span>

          <span className="flex min-w-0 items-center gap-1 text-[11px] text-slate-400">
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">{item.location}</span>
          </span>
        </div>

        <h3 className="line-clamp-1 text-[17px] font-bold tracking-tight text-slate-900 transition-colors group-hover:text-[#42664e]">
          {item.title}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[38px] text-[12px] leading-[1.6] text-slate-500">
          {item.description || "A useful find shared by your community."}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e9efe9] text-xs font-bold text-[#42664e]">
              {(item.owner?.name || "C").charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-slate-700">
                {item.owner?.name || "Community member"}
              </p>
              <p className="text-[10px] text-slate-400">Item owner</p>
            </div>
          </div>

          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#42664e]">
            View item
          </span>
        </div>
      </div>
    </Link>
  );
}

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

    const t = setTimeout(() => {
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
        .catch((e) => live && setError(e.message));
    }, 300);

    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const set = (k: string, v: string) =>
    setQ({ ...q, page: "1", [k]: v });

  const page = Number(q?.page ?? 1);
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 12));

  const select = (k: string, label: string, options: string[]) => (
    <select
      aria-label={label}
      className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none transition focus:border-[#78917e] focus:ring-4 focus:ring-[#78917e]/10"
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
    <main className="min-h-screen bg-[#f7f8fa] px-4 py-8 text-slate-900 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-[1450px]">

        {/* Heading */}
        <section className="mb-9">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.23em] text-[#64816c]">
            BorrowSpace collection
          </p>

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Discover useful things.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
                Explore things shared by your community. Find something
                useful, connect with its owner and borrow with ease.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-500">
              <span className="font-bold text-slate-900">
                {data?.total ?? "—"}
              </span>{" "}
              items available
            </div>
          </div>
        </section>

        {/* Filters */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex items-center gap-2 px-1 text-xs font-semibold text-slate-600">
            <SlidersHorizontal size={15} />
            Refine your search
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                aria-label="Search items"
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#78917e] focus:ring-4 focus:ring-[#78917e]/10"
                placeholder="Search items..."
                value={q?.search ?? ""}
                onChange={(e) => set("search", e.target.value)}
              />
            </div>

            {select("category", "All categories", categories)}

            {select("condition", "Any condition", [
              "New",
              "Like New",
              "Good",
              "Fair",
            ])}

            {select("sort", "Newest first", ["oldest", "title"])}
          </div>
        </section>

        {/* Results */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                Explore the collection
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Handpicked finds from the BorrowSpace community.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600"
            >
              {error}
            </div>
          )}

          {!data ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="overflow-hidden rounded-[22px] border border-slate-200 bg-white"
                >
                  <div className="aspect-[4/3] animate-pulse bg-slate-100" />
                  <div className="space-y-3 p-5">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : !data.items.length ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
              <PackageOpen
                size={34}
                className="mx-auto mb-4 text-slate-300"
              />
              <h3 className="text-lg font-bold text-slate-800">
                Nothing found this time
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Try changing your search or removing a filter.
              </p>
              <button
                onClick={() =>
                  setQ({
                    page: "1",
                    search: "",
                    category: "",
                    condition: "",
                    sort: "",
                  })
                }
                className="mt-5 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#42664e]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.items.map((item) => (
                <DiscoverCard key={item._id} item={item} />
              ))}
            </div>
          )}
        </section>

        {/* Pagination */}
        {data && data.items.length > 0 && (
          <div className="mt-10 flex items-center justify-center gap-5">
            <button
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={page <= 1}
              onClick={() =>
                setQ({ ...q, page: String(page - 1) })
              }
            >
              Previous
            </button>

            <span className="text-xs font-medium text-slate-500">
              Page <strong className="text-slate-900">{page}</strong> of{" "}
              {pages}
            </span>

            <button
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={page >= pages}
              onClick={() =>
                setQ({ ...q, page: String(page + 1) })
              }
            >
              Next
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
