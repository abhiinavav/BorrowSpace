"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, Item, useAuth } from "../../../lib/api";
export default function Detail() {
  const { id } = useParams<{ id: string }>(),
    { user } = useAuth();
  const [item, setItem] = useState<Item>(),
    [booked, setBooked] = useState<string[]>([]);
  const [msg, setMsg] = useState(""),
    [start, setStart] = useState(""),
    [end, setEnd] = useState("");
  useEffect(() => {
    Promise.all([api(`/listings/${id}`), api(`/listings/${id}/availability`)])
      .then(([i, a]) => {
        setItem(i);
        setBooked(a.bookedDays);
      })
      .catch((e) => setMsg(e.message));
  }, [id]);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (user)
      api("/wishlist")
        .then((l) => setSaved(l.some((i: any) => i._id === id)))
        .catch(() => {});
  }, [user, id]);
  if (!item) return <p>{msg || "Loading item…"}</p>;
  const today = new Date().toISOString().slice(0, 10);
  const days = Array.from({ length: 28 }, (_, n) =>
    new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10),
  );
  const length =
    start && end ? (Date.parse(end) - Date.parse(start)) / 864e5 + 1 : 0;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const message = String(new FormData(e.currentTarget).get("message"));
    try {
      await api("/requests", "POST", { listing: id, start, end, message });
      setMsg("Request sent. Track it in your dashboard.");
    } catch (err: any) {
      setMsg(err.message);
    }
  }
  return (
    <div className="grid gap-6 md:grid-cols-[1.5fr_1fr]">
      <section>
        <h1 className="text-4xl font-bold break-words">{item.title}</h1>
        <p className="my-2 text-cyan-300">
          {item.category}, {item.condition}, {item.location}
        </p>
        <p className="whitespace-pre-wrap text-slate-300">{item.description}</p>
        <h2 className="mb-2 mt-8 text-xl font-bold">Next 4 weeks</h2>
        <p className="mb-2 text-sm text-slate-400">
          Struck-through dates are booked.
        </p>
        <ul className="grid grid-cols-7 gap-1 text-center text-sm">
          {days.map((d) => (
            <li
              key={d}
              title={d}
              className={`rounded-lg py-2 ${booked.includes(d) ? "bg-red-500/20 line-through" : "bg-white/5"}`}
            >
              {Number(d.slice(8))}
            </li>
          ))}
        </ul>
        <p className="mt-6">
          <Link
            className="text-cyan-300 underline"
            href={`/profile/${item.owner._id}`}
          >
            View {item.owner.name}'s profile
          </Link>
        </p>
        <h2 className="mb-2 mt-8 text-xl font-bold">
          Reviews of {item.owner.name}
        </h2>
        {item.reviews?.length ? (
          item.reviews.map((r) => (
            <p key={r._id} className="glass mb-2">
              {r.rating} of 5 from {r.author?.name}: {r.text}
            </p>
          ))
        ) : (
          <p className="text-slate-400">No reviews yet.</p>
        )}
      </section>
      <aside className="glass h-fit space-y-3">
        <h2 className="text-xl font-bold">Borrow this item</h2>
        {!user ? (
          <Link className="btn" href="/auth">
            Sign in to borrow
          </Link>
        ) : user._id === item.owner._id ? (
          <p>This is your listing.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm">
              Start date
              <input
                name="start"
                type="date"
                required
                min={today}
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="input"
              />
            </label>
            <label className="block text-sm">
              Return date
              <input
                name="end"
                type="date"
                required
                min={start || today}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="input"
              />
            </label>
            <p className="text-sm text-slate-400">
              {length > 0 ? `${length} day(s), ` : ""}maximum {item.maxDays}
            </p>
            <textarea
              name="message"
              className="input"
              maxLength={500}
              placeholder="Message to the owner"
            />
            <button className="btn w-full">Send request</button>
          </form>
        )}
        <p role="status">{msg}</p>
        {user && user._id !== item.owner._id && (
          <div className="flex flex-wrap gap-2">
            <Link
              className="ghost"
              href={`/messages?with=${item.owner._id}&name=${encodeURIComponent(item.owner.name)}`}
            >
              Message owner
            </Link>
            <button
              className="ghost"
              onClick={async () => {
                try {
                  await api(`/wishlist/${id}`, saved ? "DELETE" : "POST");
                  setSaved(!saved);
                } catch (e: any) {
                  setMsg(e.message);
                }
              }}
            >
              {saved ? "Remove from wishlist" : "Save to wishlist"}
            </button>
          </div>
        )}
        {user && user._id !== item.owner._id && <ReportForm listing={id} />}
      </aside>
    </div>
  );
}

const reasons = [
  "Suspicious listing",
  "Inappropriate content",
  "Misleading description",
  "Damaged item",
  "Missing item",
  "Abusive behaviour",
  "Other",
];
function ReportForm({ listing }: { listing: string }) {
  const [note, setNote] = useState("");
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    try {
      await api("/reports", "POST", {
        targetType: "listing",
        target: listing,
        category: f.get("category"),
        description: f.get("description"),
      });
      form.reset();
      setNote("Report sent. We'll tell you what we decide.");
    } catch (err: any) {
      setNote(err.message);
    }
  }
  return (
    <details className="border-t border-white/10 pt-3">
      <summary className="cursor-pointer text-sm text-slate-400">
        Report this listing
      </summary>
      <form onSubmit={send} className="mt-3 space-y-2">
        <select name="category" aria-label="Report category" className="input">
          {reasons.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <textarea
          name="description"
          aria-label="Reason"
          className="input"
          placeholder="What is wrong with this listing?"
          required
          minLength={10}
          maxLength={1000}
        />
        <button className="ghost">Send report</button>
        <p role="status" className="text-sm">
          {note}
        </p>
      </form>
    </details>
  );
}
