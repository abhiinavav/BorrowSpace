"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, Card, Item, useAuth } from "../../lib/api";

export default function Wishlist() {
  const { user } = useAuth(),
    router = useRouter();
  const [items, setItems] = useState<Item[]>(),
    [err, setErr] = useState("");
  const load = useCallback(
    () =>
      api("/wishlist")
        .then(setItems)
        .catch((e) => setErr(e.message)),
    [],
  );
  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (user) load();
  }, [user, router, load]);
  if (!user) return <p>Loading…</p>;
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">Wishlist</h1>
      {err && (
        <p role="alert" className="text-red-400">
          {err}
        </p>
      )}
      {!items ? (
        <p>Loading saved items…</p>
      ) : !items.length ? (
        <p className="text-slate-400">
          Nothing saved yet.{" "}
          <Link className="text-cyan-300 underline" href="/explore">
            Explore items
          </Link>
        </p>
      ) : (
        <div className="grid-cards">
          {items.map((i) => (
            <div key={i._id} className="space-y-2">
              <Card item={i} />
              <button
                className="ghost"
                onClick={() =>
                  api(`/wishlist/${i._id}`, "DELETE")
                    .then(load)
                    .catch((e) => setErr(e.message))
                }
              >
                Remove from wishlist
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
