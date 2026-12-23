
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  PackageOpen,
  Users,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { api, Card, Item, categories } from "../lib/api";

<<<<<<< HEAD
const categoryIcons: Record<string, string> = {
  Cameras: "◎", Books: "▤", Tools: "⌁", Sports: "↗",
  Music: "♫", Camping: "⌂", Electronics: "⌘",
};
=======
const categoryVisuals = [
  { name: "Cameras", symbol: "01", color: "bg-[#dce5f7]" },
  { name: "Books", symbol: "02", color: "bg-[#f1e4d7]" },
  { name: "Tools", symbol: "03", color: "bg-[#e4e8dc]" },
  { name: "Sports", symbol: "04", color: "bg-[#eee1e7]" },
  { name: "Music", symbol: "05", color: "bg-[#e9e5d9]" },
  { name: "Camping", symbol: "06", color: "bg-[#dce9e5]" },
  { name: "Electronics", symbol: "07", color: "bg-[#e4e2f1]" },
];
>>>>>>> 8bd6a95 (Updated  frontend for BORROWSPACE)

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;

    async function loadItems() {
      try {
        const response = await api<any>("/listings");

        const list = Array.isArray(response)
          ? response
          : response?.items ?? response?.listings ?? [];

        if (active) setItems(list);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load listings",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadItems();

    return () => {
      active = false;
    };
  }, []);

<<<<<<< HEAD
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
=======
  const filteredItems = useMemo(() => {
    const search = query.trim().toLowerCase();

    return items.filter((item) => {
      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;

      const matchesSearch =
        !search ||
        item.title?.toLowerCase().includes(search) ||
        item.description?.toLowerCase().includes(search) ||
        item.category?.toLowerCase().includes(search) ||
        item.location?.toLowerCase().includes(search);

      return matchesCategory && matchesSearch;
    });
  }, [items, activeCategory, query]);

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#172033]">

      {/* INTRO / HERO */}
      <section className="px-5 pb-12 pt-12 sm:px-9 lg:px-14 lg:pt-16">
        <div className="mx-auto max-w-[1440px]">

          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">

            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#dce2ed] bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#52617b]">
                <span className="h-2 w-2 rounded-full bg-[#5777d5]" />
                Your community marketplace
              </div>

              <h1 className="max-w-[720px] text-5xl font-black leading-[1.03] tracking-[-0.065em] sm:text-6xl lg:text-[78px]">
                Need something?
                <br />
                <span className="text-[#5576d8]">Borrow it.</span>
              </h1>

              <p className="mt-6 max-w-[470px] text-sm leading-7 text-[#69758a] sm:text-base">
                Discover useful things shared by people around you.
                Spend less, share more, and make better use of what we own.
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="/explore"
                  className="inline-flex h-12 items-center gap-3 rounded-xl bg-[#5576d8] px-6 text-sm font-bold text-white transition hover:bg-[#3f60c1]"
                >
                  Explore marketplace
                  <ArrowUpRight size={17} />
                </Link>

                <Link
                  href="/register"
                  className="inline-flex h-12 items-center rounded-xl border border-[#dce2ed] bg-white px-6 text-sm font-bold text-[#172033] transition hover:border-[#5576d8]"
                >
                  Start sharing
                </Link>
              </div>
            </div>

            {/* Visual feature panel */}
            <div className="relative min-h-[350px] overflow-hidden rounded-[28px] bg-[#dce5f7] p-5 sm:min-h-[410px] sm:p-8">
              <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#b9c9f0]" />
              <div className="absolute -bottom-24 -left-12 h-64 w-64 rounded-full bg-[#c5d2ef]" />

              <div className="relative z-10 flex h-full min-h-[310px] flex-col justify-between sm:min-h-[350px]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#53688f]">
                      BorrowSpace picks
                    </p>
                    <h2 className="mt-3 max-w-[270px] text-3xl font-black leading-tight tracking-[-0.05em] text-[#1b2b4b]">
                      More access.
                      <br />
                      Less ownership.
                    </h2>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#5576d8]">
                    <ArrowUpRight size={21} />
                  </span>
                </div>

                <div className="relative mt-5 flex items-end justify-center">
                  <img
                    src="https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=85"
                    alt="Laptop available to share"
                    className="h-[190px] w-[85%] rounded-2xl object-cover shadow-xl sm:h-[220px]"
                  />
                  <div className="absolute bottom-3 left-2 rounded-xl bg-white px-4 py-3 shadow-lg sm:left-0">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-[#8290a5]">
                      A smarter choice
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#172033]">
                      Borrow. Use. Return.
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* CATEGORY DISCOVERY */}
      <section className="border-y border-[#e7eaf0] bg-white px-5 py-8 sm:px-9 lg:px-14">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-extrabold tracking-tight">
              Browse categories
            </h2>
            <Link
              href="/explore"
              className="flex items-center gap-1 text-xs font-bold text-[#5576d8]"
            >
              All categories <ArrowRight size={14} />
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            <button
              onClick={() => setActiveCategory("All")}
              className={`shrink-0 rounded-xl px-5 py-4 text-xs font-bold transition ${
                activeCategory === "All"
                  ? "bg-[#172033] text-white"
                  : "bg-[#f1f3f7] text-[#59657a] hover:bg-[#e7ebf3]"
              }`}
            >
              All items
            </button>

            {categoryVisuals
              .filter((category) => categories.includes(category.name))
              .map((category) => (
                <button
                  key={category.name}
                  onClick={() => setActiveCategory(category.name)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-xs font-bold transition ${
                    activeCategory === category.name
                      ? "bg-[#5576d8] text-white"
                      : `${category.color} text-[#26334b] hover:brightness-95`
                  }`}
                >
                  <span className="text-[10px] opacity-60">
                    {category.symbol}
                  </span>
                  {category.name}
                </button>
              ))}
          </div>
        </div>
      </section>

      {/* MARKETPLACE */}
      <section className="px-5 py-14 sm:px-9 lg:px-14 lg:py-20">
        <div className="mx-auto max-w-[1440px]">

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#5576d8]">
                The community collection
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-[-0.05em] sm:text-4xl">
                Things worth borrowing.
              </h2>
              <p className="mt-2 text-sm text-[#788397]">
                Discover what people are sharing.
              </p>
            </div>

            <Link
              href="/explore"
              className="flex w-fit items-center gap-2 rounded-lg border border-[#dce2ed] bg-white px-5 py-3 text-xs font-bold transition hover:border-[#5576d8] hover:text-[#5576d8]"
            >
              View marketplace <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Local listing search */}
          <div className="mt-9 flex h-12 max-w-[480px] items-center gap-3 rounded-xl border border-[#e2e6ee] bg-white px-4 focus-within:border-[#5576d8]">
            <Search size={18} className="shrink-0 text-[#8b96a8]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items, categories or locations..."
              className="h-full w-full bg-transparent text-sm text-[#172033] outline-none placeholder:text-[#9aa3b2]"
            />
          </div>

          <div className="mb-6 mt-9 flex items-center justify-between">
            <p className="text-xs font-bold text-[#536078]">
              {activeCategory === "All" ? "All listings" : activeCategory}
              <span className="ml-2 font-normal text-[#929cad]">
                ({filteredItems.length})
              </span>
            </p>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#929cad]">
              Community listings
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="aspect-[4/5] animate-pulse rounded-2xl bg-[#e9edf3]"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#e5e9f0] bg-white px-6 py-12 text-center">
              <PackageOpen className="mx-auto text-[#8b96a8]" size={30} />
              <p className="mt-4 font-bold">Listings couldn't be loaded.</p>
              <p className="mt-2 text-sm text-[#788397]">{error}</p>
              <button
                onClick={() => location.reload()}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#172033] px-5 py-3 text-xs font-bold text-white"
              >
                <RotateCcw size={14} /> Try again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-[#e5e9f0] bg-white px-6 py-16 text-center">
              <PackageOpen className="mx-auto text-[#8b96a8]" size={32} />
              <h3 className="mt-4 text-xl font-extrabold">
                Nothing here yet.
              </h3>
              <p className="mt-2 text-sm text-[#788397]">
                Try another category or search.
              </p>
              <button
                onClick={() => {
                  setActiveCategory("All");
                  setQuery("");
                }}
                className="mt-5 text-xs font-bold text-[#5576d8]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
              {filteredItems.slice(0, 8).map((item) => (
                <Card key={item._id} item={item} />
              ))}
            </div>
          )}

          {!loading && filteredItems.length > 8 && (
            <div className="mt-12 text-center">
              <Link
                href="/explore"
                className="inline-flex items-center gap-3 rounded-xl bg-[#172033] px-7 py-4 text-xs font-bold text-white transition hover:bg-[#5576d8]"
              >
                Explore all listings <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-[#172033] px-5 py-16 text-white sm:px-9 lg:px-14 lg:py-20">
        <div className="mx-auto max-w-[1440px]">

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9db5ff]">
                Simple by design
              </p>
              <h2 className="mt-4 max-w-[520px] text-4xl font-black leading-tight tracking-[-0.05em] sm:text-5xl">
                Three steps.
                <br />
                A better way to share.
              </h2>
            </div>

            <p className="max-w-[340px] text-sm leading-7 text-white/55">
              No unnecessary purchases. Just people helping people make
              better use of the things they already have.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Find something",
                description:
                  "Browse useful items shared by members of your community.",
                icon: Search,
              },
              {
                number: "02",
                title: "Make a request",
                description:
                  "Connect with the owner and arrange your borrowing.",
                icon: Users,
              },
              {
                number: "03",
                title: "Return & repeat",
                description:
                  "Return the item and keep the sharing cycle going.",
                icon: RotateCcw,
              },
            ].map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-7 transition hover:bg-white/[0.08]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#9db5ff]">
                      {step.number}
                    </span>
                    <Icon size={22} className="text-[#9db5ff]" />
                  </div>
                  <h3 className="mt-10 text-xl font-extrabold">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-white/55">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* COMMUNITY CTA */}
      <section className="px-5 py-16 sm:px-9 lg:px-14 lg:py-20">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-8 rounded-[26px] bg-[#dce5f7] p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#5576d8]">
              <ShieldCheck size={18} />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
                Sharing starts here
              </span>
            </div>
            <h2 className="mt-5 max-w-[550px] text-4xl font-black leading-tight tracking-[-0.055em] text-[#172033] sm:text-5xl">
              Have something useful? Put it to good use.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#536078]">
              Join the community and let your belongings help someone else.
            </p>
          </div>

          <Link
            href="/register"
            className="inline-flex h-14 shrink-0 items-center justify-center gap-3 rounded-xl bg-[#5576d8] px-7 text-sm font-bold text-white transition hover:bg-[#3f60c1]"
          >
            Join BorrowSpace <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

    </main>
>>>>>>> 8bd6a95 (Updated  frontend for BORROWSPACE)
  );
}
