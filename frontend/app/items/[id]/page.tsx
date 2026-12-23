
"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";

import { api, Item, useAuth } from "../../../lib/api";

const reasons = [
  "Suspicious listing",
  "Inappropriate content",
  "Misleading description",
  "Damaged item",
  "Missing item",
  "Abusive behaviour",
  "Other",
];

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [item, setItem] = useState<Item>();
  const [booked, setBooked] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  const [msg, setMsg] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);

    Promise.all([
      api(`/listings/${id}`),
      api(`/listings/${id}/availability`),
    ])
      .then(([listing, availability]) => {
        if (!active) return;
        setItem(listing);
        setBooked(availability.bookedDays ?? []);
        setMsg("");
      })
      .catch((e) => {
        if (active) setMsg(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!user) {
      setSaved(false);
      return;
    }

    api("/wishlist")
      .then((list) => {
        setSaved(list.some((i: any) => i._id === id));
      })
      .catch(() => {});
  }, [user, id]);

  const today = localDate(new Date());

  const days = Array.from({ length: 28 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    return localDate(date);
  });

  const length =
    start && end
      ? Math.round(
          (new Date(`${end}T00:00:00`).getTime() -
            new Date(`${start}T00:00:00`).getTime()) /
            86400000,
        ) + 1
      : 0;

  const images = item
    ? item.images?.length
      ? item.images
      : item.image
        ? [item.image]
        : []
    : [];

  const isOwner = !!user && user._id === item?.owner?._id;

  const rangeBooked =
    start && end
      ? booked.some((date) => date >= start && date <= end)
      : false;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");

    if (!start || !end) {
      setMsg("Please select your borrowing dates.");
      return;
    }

    if (length < 1 || length > (item?.maxDays ?? 0)) {
      setMsg(`You can borrow this item for a maximum of ${item?.maxDays} days.`);
      return;
    }

    if (rangeBooked) {
      setMsg("Some dates in this range are already booked. Please choose different dates.");
      return;
    }

    const message = String(
      new FormData(e.currentTarget).get("message") ?? "",
    );

    try {
      setSubmitting(true);

      await api("/requests", "POST", {
        listing: id,
        start,
        end,
        message,
      });

      setMsg("Your request has been sent. Track it in your dashboard.");
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleSaved() {
    try {
      await api(`/wishlist/${id}`, saved ? "DELETE" : "POST");
      setSaved(!saved);
      setMsg(saved ? "Removed from your saved items." : "Added to your saved items.");
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8fa] px-5 py-10">
        <div className="mx-auto max-w-7xl animate-pulse">
          <div className="mb-8 h-5 w-32 rounded bg-slate-200" />
          <div className="grid gap-8 lg:grid-cols-[1.5fr_0.8fr]">
            <div className="aspect-[4/3] rounded-3xl bg-slate-200" />
            <div className="space-y-5">
              <div className="h-8 w-3/4 rounded bg-slate-200" />
              <div className="h-4 w-1/2 rounded bg-slate-200" />
              <div className="h-40 rounded-2xl bg-slate-200" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f8fa] px-5">
        <div className="max-w-md text-center">
          <Package size={38} className="mx-auto mb-4 text-slate-300" />
          <h1 className="text-2xl font-bold text-slate-900">
            Item unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {msg || "We couldn't find this listing."}
          </p>
          <Link
            href="/explore"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-[#42664e]"
          >
            <ArrowLeft size={16} />
            Back to Discover
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-4 py-7 text-slate-900 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-[1350px]">

        {/* Breadcrumb */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-[#42664e]"
          >
            <ArrowLeft size={15} />
            Back to Discover
          </Link>

          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            BorrowSpace / Item details
          </span>
        </div>

        {/* Main layout */}
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(340px,0.8fr)]">

          {/* Left column */}
          <div className="min-w-0 space-y-8">

            {/* Image gallery */}
            <section>
              <div className="group relative aspect-[4/3] overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm sm:aspect-[16/10]">
                {images.length > 0 ? (
                  <img
                    src={images[selectedImage]}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-700"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-4 text-slate-300">
                    <Package size={60} strokeWidth={1} />
                    <span className="text-xs font-semibold uppercase tracking-[0.2em]">
                      No item image
                    </span>
                  </div>
                )}

                <div className="absolute left-5 top-5">
                  <span className="rounded-full border border-white/70 bg-white/95 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-700 shadow-sm backdrop-blur">
                    {item.category}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={toggleSaved}
                  disabled={!user || isOwner}
                  aria-label={saved ? "Remove from saved items" : "Save item"}
                  title={
                    !user
                      ? "Sign in to save this item"
                      : saved
                        ? "Remove from saved items"
                        : "Save item"
                  }
                  className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-white/70 bg-white/95 text-slate-700 shadow-sm transition hover:scale-105 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Heart
                    size={19}
                    className={saved ? "fill-rose-500 text-rose-500" : ""}
                  />
                </button>

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={() =>
                        setSelectedImage((current) =>
                          current === 0 ? images.length - 1 : current - 1,
                        )
                      }
                      className="absolute left-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:bg-white"
                    >
                      <ChevronLeft size={20} />
                    </button>

                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={() =>
                        setSelectedImage((current) =>
                          (current + 1) % images.length,
                        )
                      }
                      className="absolute right-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:bg-white"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}

                {images.length > 0 && (
                  <span className="absolute bottom-5 right-5 rounded-full bg-slate-950/65 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
                    {selectedImage + 1} / {images.length}
                  </span>
                )}
              </div>

              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                  {images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`View image ${index + 1}`}
                      className={`h-[76px] w-[90px] shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        selectedImage === index
                          ? "border-[#42664e]"
                          : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={image}
                        alt={`${item.title} ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Item information */}
            <section className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#edf3ee] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#42664e]">
                  {item.condition}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-semibold text-slate-500">
                  <MapPin size={12} />
                  {item.location}
                </span>
              </div>

              <h1 className="mt-5 break-words text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl">
                {item.title}
              </h1>

              <div className="my-6 h-px bg-slate-100" />

              <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                  About this item
                </h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                  {item.description || "No description has been provided."}
                </p>
              </div>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-2xl bg-[#f7f8fa] p-4">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#42664e] shadow-sm">
                    <Clock3 size={18} />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Borrowing period
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      Up to {item.maxDays} days
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl bg-[#f7f8fa] p-4">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#42664e] shadow-sm">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Community sharing
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      Shared by a member
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Availability */}
            <section className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64816c]">
                    Plan ahead
                  </p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight">
                    Availability
                  </h2>
                </div>

                <span className="flex items-center gap-2 text-[10px] text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
                  Booked
                  <span className="ml-2 h-2.5 w-2.5 rounded-sm bg-[#eaf1eb]" />
                  Available
                </span>
              </div>

              <p className="mb-5 mt-2 text-xs text-slate-500">
                Check the next 4 weeks before sending your request.
              </p>

              <div className="grid grid-cols-7 gap-2">
                {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
                  <div
                    key={`${day}-${index}`}
                    className="py-2 text-center text-[10px] font-bold text-slate-400"
                  >
                    {day}
                  </div>
                ))}

                {days.map((date) => {
                  const isBooked = booked.includes(date);
                  const isToday = date === today;

                  return (
                    <div
                      key={date}
                      title={`${formatDate(date)}${isBooked ? " — Booked" : " — Available"}`}
                      className={`flex aspect-square flex-col items-center justify-center rounded-xl text-xs font-semibold transition ${
                        isBooked
                          ? "bg-rose-50 text-rose-400 line-through"
                          : "bg-[#edf3ee] text-[#42664e]"
                      } ${isToday ? "ring-2 ring-[#42664e] ring-offset-2" : ""}`}
                    >
                      {Number(date.slice(8))}
                      {isToday && (
                        <span className="mt-0.5 text-[7px] uppercase">
                          Today
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 text-[11px] leading-5 text-slate-400">
                Availability can change as other borrowing requests are confirmed.
              </p>
            </section>

            {/* Owner */}
            <section className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64816c]">
                Meet the owner
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#eaf1eb] text-xl font-bold text-[#42664e]">
                    {(item.owner?.name || "C").charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-slate-900">
                      {item.owner?.name || "Community member"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Listing owner
                    </p>
                  </div>
                </div>

                <Link
                  href={`/profile/${item.owner._id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-[#42664e] hover:text-[#42664e]"
                >
                  <UserRound size={15} />
                  View profile
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </section>

            {/* Reviews */}
            <section className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-2">
                <Star size={17} className="text-amber-500" />
                <h2 className="text-xl font-bold tracking-tight">
                  Owner reviews
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                  {item.reviews?.length ?? 0}
                </span>
              </div>

              {item.reviews?.length ? (
                <div className="mt-5 space-y-3">
                  {item.reviews.map((review) => (
                    <div
                      key={review._id}
                      className="rounded-2xl bg-[#f7f8fa] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-800">
                          {review.author?.name || "Community member"}
                        </p>

                        <span className="flex items-center gap-1 text-xs font-bold text-amber-500">
                          <Star size={13} fill="currentColor" />
                          {review.rating}/5
                        </span>
                      </div>

                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {review.text}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl bg-[#f7f8fa] px-5 py-8 text-center">
                  <Star size={24} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-600">
                    No reviews yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Reviews from borrowers will appear here.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Right column */}
          <aside className="space-y-5 lg:sticky lg:top-28">

            {/* Borrow panel */}
            <section className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-[0_15px_45px_rgba(15,23,42,0.06)] sm:p-7">
              <div className="mb-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64816c]">
                  Make it yours temporarily
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
                  Borrow this item
                </h2>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Choose your dates and send a request to the owner.
                </p>
              </div>

              {!user ? (
                <div className="rounded-2xl bg-[#f7f8fa] p-5 text-center">
                  <UserRound
                    size={25}
                    className="mx-auto text-slate-400"
                  />
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    Sign in to borrow
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Create an account or log in to request this item.
                  </p>
                  <Link
                    href="/auth"
                    className="mt-5 block rounded-xl bg-[#294536] px-5 py-3 text-center text-xs font-bold text-white transition hover:bg-[#1d3528]"
                  >
                    Sign in to continue
                  </Link>
                </div>
              ) : isOwner ? (
                <div className="rounded-2xl bg-[#edf3ee] p-5">
                  <ShieldCheck
                    size={24}
                    className="text-[#42664e]"
                  />
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    This is your listing
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    You can manage this item from your personal dashboard.
                  </p>
                  <Link
                    href="/dashboard"
                    className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#42664e]"
                  >
                    Manage listing
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="start"
                      className="mb-2 block text-xs font-semibold text-slate-700"
                    >
                      Borrow from
                    </label>
                    <div className="relative">
                      <CalendarDays
                        size={16}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        id="start"
                        name="start"
                        type="date"
                        required
                        min={today}
                        value={start}
                        onChange={(e) => {
                          setStart(e.target.value);
                          if (end && e.target.value > end) setEnd("");
                        }}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-3 text-sm text-slate-700 outline-none transition focus:border-[#78917e] focus:ring-4 focus:ring-[#78917e]/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="end"
                      className="mb-2 block text-xs font-semibold text-slate-700"
                    >
                      Return by
                    </label>
                    <div className="relative">
                      <CalendarDays
                        size={16}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        id="end"
                        name="end"
                        type="date"
                        required
                        min={start || today}
                        value={end}
                        onChange={(e) => setEnd(e.target.value)}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-3 text-sm text-slate-700 outline-none transition focus:border-[#78917e] focus:ring-4 focus:ring-[#78917e]/10"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-[#f7f8fa] px-4 py-3">
                    <span className="text-xs text-slate-500">
                      Borrowing duration
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {length > 0 ? `${length} day(s)` : "Not selected"}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Maximum borrowing period: {item.maxDays} days.
                  </p>

                  {rangeBooked && (
                    <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-600">
                      Some selected dates are already booked. Please choose another range.
                    </p>
                  )}

                  <div>
                    <label
                      htmlFor="message"
                      className="mb-2 block text-xs font-semibold text-slate-700"
                    >
                      Message to owner
                      <span className="ml-1 font-normal text-slate-400">
                        (optional)
                      </span>
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      maxLength={500}
                      rows={3}
                      placeholder="Introduce yourself and tell the owner why you need this item..."
                      className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#78917e] focus:ring-4 focus:ring-[#78917e]/10"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      !start ||
                      !end ||
                      length < 1 ||
                      length > item.maxDays ||
                      rangeBooked
                    }
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#294536] px-5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#1d3528] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submitting ? "Sending request..." : "Send borrow request"}
                    {!submitting && <ArrowUpRight size={16} />}
                  </button>
                </form>
              )}

              {msg && (
                <p
                  role="status"
                  className="mt-4 rounded-xl bg-[#edf3ee] px-4 py-3 text-xs leading-5 text-[#42664e]"
                >
                  {msg}
                </p>
              )}

              <div className="mt-6 flex items-start gap-3 border-t border-slate-100 pt-5">
                <ShieldCheck
                  size={17}
                  className="mt-0.5 shrink-0 text-[#64816c]"
                />
                <p className="text-[10px] leading-5 text-slate-400">
                  Your request goes directly to the item owner. You can track
                  its status from your dashboard.
                </p>
              </div>
            </section>

            {/* Contact owner */}
            {user && !isOwner && (
              <Link
                href={`/messages?with=${item.owner._id}&name=${encodeURIComponent(item.owner.name)}`}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#78917e] hover:shadow-sm"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf3ee] text-[#42664e]">
                    <MessageCircle size={18} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-slate-800">
                      Have a question?
                    </span>
                    <span className="mt-1 block text-[11px] text-slate-400">
                      Message the owner directly
                    </span>
                  </span>
                </span>
                <ArrowUpRight size={17} className="text-slate-400" />
              </Link>
            )}

            {/* Report */}
            {user && !isOwner && <ReportForm listing={id} />}
          </aside>
        </div>
      </div>
    </main>
  );
}

function ReportForm({ listing }: { listing: string }) {
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      setSending(true);

      await api("/reports", "POST", {
        targetType: "listing",
        target: listing,
        category: data.get("category"),
        description: data.get("description"),
      });

      form.reset();
      setNote("Report submitted. Our team will review it.");
    } catch (err: any) {
      setNote(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <details className="group rounded-2xl border border-slate-200 bg-white p-5">
      <summary className="cursor-pointer list-none text-xs font-semibold text-slate-500 transition hover:text-rose-600">
        <span className="flex items-center justify-between">
          Report this listing
          <ChevronRight
            size={16}
            className="transition group-open:rotate-90"
          />
        </span>
      </summary>

      <form onSubmit={send} className="mt-5 space-y-3">
        <select
          name="category"
          aria-label="Report category"
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-[#78917e]"
        >
          {reasons.map((reason) => (
            <option key={reason}>{reason}</option>
          ))}
        </select>

        <textarea
          name="description"
          aria-label="Reason for report"
          placeholder="Tell us what is wrong with this listing..."
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#78917e]"
        />

        <button
          type="submit"
          disabled={sending}
          className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
        >
          {sending ? "Submitting..." : "Submit report"}
        </button>

        {note && (
          <p role="status" className="text-xs leading-5 text-slate-500">
            {note}
          </p>
        )}
      </form>
    </details>
  );
}
