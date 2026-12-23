
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Heart,
  ArrowRight,
  Bookmark,
  PackageOpen,
  Trash2,
  RefreshCw,
  Search,
} from "lucide-react";
import { api, Card, Item, useAuth } from "../../lib/api";

export default function Wishlist() {
  const { user } = useAuth();
  const router = useRouter();

  const [items, setItems] = useState<Item[]>();
  const [err, setErr] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setErr("");
      const data = await api<Item[]>("/wishlist");
      setItems(data);
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (user) load();
  }, [user, router, load]);

  if (!user) return <p className="p-8 text-slate-500">Loading...</p>;

  async function remove(id: string) {
    try {
      setRemoving(id);
      await api(`/wishlist/${id}`, "DELETE");
      await load();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setRemoving(null);
    }
  }

  return (
    <div className="relative left-1/2 w-screen -translate-x-1/2 bg-[#F7F9FC] text-slate-900">
      <main className="mx-auto min-h-screen max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-rose-50 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600">
                <Heart className="h-3.5 w-3.5" />
                YOUR SAVED COLLECTION
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Things worth keeping.
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-slate-500 sm:text-base">
                Keep track of useful finds and items you might want to borrow
                from your community.
              </p>
            </div>

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <Bookmark className="h-8 w-8" />
            </div>
          </div>
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                Your collection
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Saved items
              </h2>
            </div>

            <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600">
              {items?.length ?? 0} saved
            </span>
          </div>

          {err && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
            >
              {err}
              <button
                onClick={load}
                className="ml-3 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {!items ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
              <RefreshCw className="mr-3 h-5 w-5 animate-spin" />
              Loading your saved items...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                <Heart className="h-8 w-8" />
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                Your wishlist is waiting.
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Save interesting items while browsing and come back whenever
                you're ready.
              </p>

              <Link
                href="/explore"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Search className="h-4 w-4" />
                Explore items
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((item) => (
                <article
                  key={item._id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                >
                  <Card item={item} />

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <Link
                      href={`/items/${item._id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-800"
                    >
                      View item
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <button
                      disabled={removing === item._id}
                      onClick={() => remove(item._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      {removing === item._id ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <PackageOpen className="mt-1 h-5 w-5 shrink-0 text-blue-600" />
            <div>
              <h3 className="font-bold text-slate-900">
                Found something useful?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Explore more items shared by your community.
              </p>
            </div>
          </div>

          <Link
            href="/explore"
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-700 hover:text-blue-900"
          >
            Browse collection
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
