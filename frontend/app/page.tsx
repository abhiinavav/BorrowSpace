"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Card, Item, categories } from "../lib/api";

const categoryIcons: Record<string, string> = {
  Cameras: "◎", Books: "▤", Tools: "⌁", Sports: "↗",
  Music: "♫", Camping: "⌂", Electronics: "⌘",
};

export default function Home() {
  const [items, setItems] = useState<Item[]>();
  useEffect(() => {
    api("/listings")
      .then((d) => setItems(d.items.slice(0, 6)))
      .catch(() => setItems([]));
  }, []);

  return (
    <>
      <section className="bs-hero">
        <div className="bs-hero-copy">
          <span className="bs-eyebrow">A little more community</span>
          <h1>Good things<br />are better <em>shared.</em></h1>
          <p>Find what you need, lend what you don’t. BorrowSpace makes it easy to share useful things with people around you.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/explore" className="btn">Explore the collection <span aria-hidden="true">↗</span></Link>
            <Link href="/dashboard" className="ghost">Share an item</Link>
          </div>
          <div className="mt-10 flex items-center gap-3 text-xs text-[#708075]">
            <span className="flex -space-x-2">
              {["#c6d5c2","#e8c9a8","#c9d5df"].map((c,i)=><span key={i} className="h-7 w-7 rounded-full border-2 border-[#e9eee5]" style={{background:c}} />)}
            </span>
            <span>Built around people, not things.</span>
          </div>
        </div>
        <div className="bs-hero-visual">
          <div className="bs-hero-photo">
            <img src="https://images.unsplash.com/photo-1494438549306-2e6c4b4d3d3d?auto=format&fit=crop&w=1200&q=85" alt="Warm, thoughtfully arranged shared living space" />
          </div>
          <div className="bs-floating-note">
            <strong>Borrow. Use. Return.</strong>
            <span>Less clutter. More possibility.</span>
          </div>
        </div>
      </section>

      <section>
        <div className="bs-section-head">
          <div><span className="bs-eyebrow">Find your next useful thing</span><h2>Explore by category</h2><p>From weekend projects to everyday essentials.</p></div>
          <Link href="/explore" className="ghost">View everything ↗</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c} className="bs-category" href={`/explore?category=${encodeURIComponent(c)}`}>
              <span aria-hidden="true">{categoryIcons[c] || "✳"}</span>
              <span>{c}<span className="float-right text-[#91a095]">↗</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="bs-section-head">
          <div><span className="bs-eyebrow">Fresh from the community</span><h2>Recently shared</h2><p>Useful finds, listed by people nearby.</p></div>
          <Link href="/explore" className="ghost">Discover more ↗</Link>
        </div>
        {items === undefined ? (
          <div className="grid-cards">{[1,2,3].map((n)=><div key={n} className="glass h-72 animate-pulse bg-[#edf0e9]" />)}</div>
        ) : items.length === 0 ? (
          <div className="glass text-center"><p className="text-[#718078]">Nothing listed just yet. Be the first to share something with your community.</p><Link href="/dashboard" className="btn mt-4">List your first item</Link></div>
        ) : (
          <div className="grid-cards">{items.map((i) => <Card key={i._id} item={i} />)}</div>
        )}
      </section>

      <section>
        <div className="bs-section-head"><div><span className="bs-eyebrow">Simple by design</span><h2>Sharing, made easy.</h2><p>Three steps. A better way to get things done.</p></div></div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["01","Find what you need","Browse useful items shared by people in your community."],
            ["02","Make it yours for a while","Choose your dates and send a simple borrow request."],
            ["03","Return the good favour","Meet up, enjoy your item, and bring it back in good shape."],
          ].map(([n,title,body])=><article className="bs-step" key={n}><b>{n}</b><h3>{title}</h3><p>{body}</p></article>)}
        </div>
      </section>

      <section className="mt-16 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[28px] bg-[#203f30] px-8 py-10 text-white md:flex-row md:items-center md:px-12">
        <div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#d5f36a]">Your neighbourhood has more to offer</span><h2 className="mt-3 max-w-xl font-serif text-4xl font-medium leading-tight tracking-tight">Have something sitting around? Let it do more.</h2></div>
        <Link href="/dashboard" className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-[#d5f36a] px-6 text-sm font-bold text-[#17231d] transition hover:-translate-y-1">Share an item ↗</Link>
      </section>
    </>
  );
}
