"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Card, Item, categories } from "../lib/api";
export default function Home() {
  const [items, setItems] = useState<Item[]>();
  useEffect(() => {
    api("/listings")
      .then((d) => setItems(d.items.slice(0, 6)))
      .catch(() => setItems([]));
  }, []);
  return (
    <>
      <section className="grid items-center gap-10 py-10 md:grid-cols-2">
        <div>
          <h1 className="text-5xl font-bold md:text-7xl">
            Borrow more.
            <br />
            Buy less.
          </h1>
          <p className="my-6 max-w-md text-slate-400">
            Borrow useful things from people nearby. Save money, waste less and
            get to know your community.
          </p>
          <Link href="/explore" className="btn mr-3">
            Explore items
          </Link>
          <Link href="/dashboard" className="ghost">
            List an item
          </Link>
        </div>
        <div className="space-y-4">
          {items?.slice(0, 3).map((i, n) => (
            <div
              key={i._id}
              className="float"
              style={{ marginLeft: n * 32, animationDelay: `${n}s` }}
            >
              <Card item={i} />
            </div>
          ))}
        </div>
      </section>
      <h2 className="mb-4 mt-10 text-2xl font-bold">Browse categories</h2>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <Link key={c} className="ghost" href={`/explore?category=${c}`}>
            {c}
          </Link>
        ))}
      </div>
      <h2 className="mb-4 mt-12 text-2xl font-bold">Recently listed</h2>
      {items?.length === 0 ? (
        <p className="text-slate-400">
          Nothing listed yet. Be the first to share something.
        </p>
      ) : (
        <div className="grid-cards">
          {items?.map((i) => (
            <Card key={i._id} item={i} />
          ))}
        </div>
      )}
      <h2 className="mb-4 mt-12 text-2xl font-bold">How it works</h2>
      <ol className="grid-cards">
        {[
          "Find an item and pick your dates.",
          "The owner approves, then hands it over.",
          "Return it and review each other.",
        ].map((s, n) => (
          <li key={s} className="glass">
            {n + 1}. {s}
          </li>
        ))}
      </ol>
    </>
  );
}
