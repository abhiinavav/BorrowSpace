
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  Package,
  Plus,
  ArrowDownLeft,
  ArrowUpRight as ArrowOut,
  Clock3,
  CheckCircle2,
  XCircle,
  CalendarDays,
  MapPin,
  Pencil,
  Pause,
  Play,
  Archive,
  Star,
  RefreshCw,
  Layers3,
} from "lucide-react";
import { api, Item, useAuth, categories } from "../../lib/api";

const meetupText = (r: any) =>
  !r.meetup?.place
    ? "No meetup proposed yet"
    : r.meetup.confirmedBy?.length === 2
      ? "Meetup agreed"
      : `Meetup waiting for confirmation (${r.meetup.confirmedBy?.length ?? 0} of 2)`;

const statusStyle: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-blue-50 text-blue-700 border-blue-200",
  "Handed Over": "bg-violet-50 text-violet-700 border-violet-200",
  "Return Requested": "bg-orange-50 text-orange-700 border-orange-200",
  Returned: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  Active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Paused: "bg-amber-50 text-amber-700 border-amber-200",
  Archived: "bg-slate-100 text-slate-500 border-slate-200",
};

export default function Dashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const [mine, setMine] = useState<Item[]>([]);
  const [sent, setSent] = useState<any[]>([]);
  const [got, setGot] = useState<any[]>([]);
  const [edit, setEdit] = useState<Partial<Item>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<"lending" | "borrowing">(
    "lending",
  );

  const load = () =>
    Promise.all([
      api("/listings/mine"),
      api("/requests/sent"),
      api("/requests/received"),
    ]).then(([m, s, g]) => {
      setMine(m);
      setSent(s);
      setGot(g);
    });

  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (user) load().catch((e) => setMsg(e.message));
  }, [user]);

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Loading your workspace...
        </div>
      </div>
    );
  }

  const run = async (f: () => Promise<unknown>, ok: string) => {
    try {
      setBusy(true);
      await f();
      await load();
      setMsg(ok);
      return true;
    } catch (e: any) {
      setMsg(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const f: any = Object.fromEntries(new FormData(form));

    if (
      await run(
        () =>
          api(
            edit._id ? `/listings/${edit._id}` : "/listings",
            edit._id ? "PATCH" : "POST",
            { ...f, maxDays: Number(f.maxDays) },
          ),
        "Your listing has been saved successfully.",
      )
    ) {
      form.reset();
      setEdit({});
    }
  }

  const input = (
    name: "title" | "location" | "maxDays",
    label: string,
    type = "text",
  ) => (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      <input
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
        name={name}
        aria-label={label}
        placeholder={label}
        type={type}
        required
        min={1}
        max={60}
        defaultValue={edit[name]}
      />
    </label>
  );

  const row = (r: any, owner: boolean) => {
    const s = r.status;

    const actions = [
      ...(owner && s === "Pending" ? ["approve", "reject"] : []),
      ...((!owner && s === "Pending") || s === "Approved"
        ? ["cancel"]
        : []),
      ...(!owner && s === "Handed Over" ? ["return-request"] : []),
      ...(owner && s === "Return Requested" ? ["confirm-return"] : []),
    ];

    const labels: Record<string, string> = {
      approve: "Approve request",
      reject: "Decline",
      cancel: "Cancel request",
      handover: "Confirm handover",
      "return-request": "Start return",
      "confirm-return": "Confirm return",
    };

    return (
      <li
        key={r._id}
        className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900">
              {r.listing?.title ?? "Item request"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {owner ? `Requested by ${r.borrower?.name}` : `Owned by ${r.owner?.name}`}
            </p>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              statusStyle[s] ?? "border-slate-200 bg-slate-50 text-slate-600"
            }`}
          >
            {s}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
          <span className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-slate-400" />
            {r.start} to {r.end}
          </span>
        </div>

        {r.message && (
          <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-600">
            {r.message}
          </p>
        )}

        {s === "Approved" && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            {meetupText(r)}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {actions.map((a) => (
            <button
              key={a}
              disabled={busy}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                a === "reject" || a === "cancel"
                  ? "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
              onClick={() =>
                run(() => api(`/requests/${r._id}/${a}`, "PATCH"), "Request updated.")
              }
            >
              {labels[a]}
            </button>
          ))}

          {["Approved", "Handed Over", "Return Requested", "Returned"].includes(
            s,
          ) && (
            <Link
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
              href={`/transactions/${r._id}`}
            >
              Open exchange
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {s === "Returned" && !r.reviewed && (
          <form
            className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);

              run(
                () =>
                  api(`/requests/${r._id}/review`, "POST", {
                    rating: Number(f.get("rating")),
                    text: f.get("text"),
                  }),
                "Review posted successfully.",
              );
            }}
          >
            <select
              name="rating"
              aria-label="Rating"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>

            <input
              name="text"
              aria-label="Review"
              required
              minLength={3}
              maxLength={500}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
              placeholder="Share your experience..."
            />

            <button
              disabled={busy}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              <span className="flex items-center gap-2">
                <Star className="h-4 w-4" />
                Post review
              </span>
            </button>
          </form>
        )}
      </li>
    );
  };

  const section = (title: string, list: any[], owner: boolean) => (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          {title}
        </h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          {list.length} {list.length === 1 ? "request" : "requests"}
        </span>
      </div>

      {list.length ? (
        <ul className="space-y-3">{list.map((r) => row(r, owner))}</ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center">
          <Package className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Nothing here yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Your requests will appear here.
          </p>
        </div>
      )}
    </section>
  );

  const activeListings = mine.filter((i) => i.status === "Active").length;
  const pendingRequests = got.filter((r) => r.status === "Pending").length;
  const completedRequests = [...sent, ...got].filter(
    (r) => r.status === "Returned",
  ).length;

  return (
    <main className="relative isolate mx-auto min-h-screen w-full max-w-7xl space-y-8 bg-[#F7F9FC] px-4 py-8 pb-16 text-slate-900 sm:px-6 lg:px-8">
      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-blue-50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-indigo-50 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              YOUR BORROWSPACE
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Welcome back, {user.name?.split(" ")[0]}.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Your community sharing space is ready. Manage your items, keep
              track of exchanges and discover what's happening.
            </p>
          </div>

          <Link
            href="/explore"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:-translate-y-0.5 hover:bg-blue-700"
          >
            Discover items
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Overview */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
              At a glance
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Your activity
            </h2>
          </div>
          <span className="text-xs text-slate-400">Updated from your account</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                My listings
              </span>
              <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                <Layers3 className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
              {mine.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {activeListings} currently active
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Incoming requests
              </span>
              <span className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                <ArrowDownLeft className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
              {got.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {pendingRequests} waiting for your response
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Outgoing requests
              </span>
              <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                <ArrowOut className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
              {sent.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Items you've requested to borrow
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                Completed exchanges
              </span>
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
              {completedRequests}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Successfully returned items
            </p>
          </div>
        </div>
      </section>

      {/* Requests */}
      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
              Exchange centre
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Manage your exchanges
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Keep up with your lending and borrowing activity.
            </p>
          </div>

          <div className="inline-flex w-fit rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setActiveTab("lending")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === "lending"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              Lending ({got.length})
            </button>
            <button
              onClick={() => setActiveTab("borrowing")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === "borrowing"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              Borrowing ({sent.length})
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6">
          {activeTab === "lending"
            ? section("Requests for your items", got, true)
            : section("Items you've requested", sent, false)}
        </div>
      </section>

      {/* Listing form */}
      <section
        id="create-listing"
        className="scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-blue-100 p-2.5 text-blue-700">
              <Plus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {edit._id ? "Edit your listing" : "Share something with your community"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {edit._id
                  ? "Update the details of your item."
                  : "List an item that someone nearby could borrow."}
              </p>
            </div>
          </div>
        </div>

        <form
          key={edit._id ?? "new"}
          onSubmit={save}
          className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8"
        >
          {input("title", "Item title")}
          {input("location", "Approximate location")}

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Category
            </span>
            <select
              name="category"
              aria-label="Category"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              defaultValue={edit.category}
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Condition
            </span>
            <select
              name="condition"
              aria-label="Condition"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              defaultValue={edit.condition ?? "Good"}
            >
              {["New", "Like New", "Good", "Fair"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>

          {input("maxDays", "Maximum borrowing days", "number")}

          <label className="block sm:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Description
            </span>
            <textarea
              name="description"
              aria-label="Description"
              placeholder="Describe your item, its features and anything borrowers should know..."
              required
              minLength={10}
              maxLength={2000}
              rows={4}
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              defaultValue={edit.description}
            />
          </label>

          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {edit._id ? "Save changes" : "Publish listing"}
            </button>

            {edit._id && (
              <button
                type="button"
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                onClick={() => setEdit({})}
              >
                Cancel editing
              </button>
            )}
          </div>
        </form>
      </section>

      {/* My listings */}
      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
              Your collection
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              My listings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage the items you've shared with the community.
            </p>
          </div>

          <a
            href="#create-listing"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add an item
          </a>
        </div>

        {mine.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((i) => (
              <article
                key={i._id}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {i.category}
                    </p>
                    <Link
                      href={`/items/${i._id}`}
                      className="mt-2 block text-lg font-bold text-slate-900 transition hover:text-blue-700"
                    >
                      {i.title}
                    </Link>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                      statusStyle[i.status] ??
                      "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    {i.status}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
                  {i.description}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">
                    {i.location}
                  </span>
                  <Link
                    href={`/items/${i._id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                  >
                    View item
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {i.status !== "Archived" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      onClick={() => {
                        setEdit(i);
                        document
                          .getElementById("create-listing")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                      onClick={() =>
                        run(
                          () =>
                            api(`/listings/${i._id}`, "PATCH", {
                              status:
                                i.status === "Active" ? "Paused" : "Active",
                            }),
                          "Listing status updated.",
                        )
                      }
                    >
                      {i.status === "Active" ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      {i.status === "Active" ? "Pause" : "Resume"}
                    </button>

                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      onClick={() =>
                        run(
                          () =>
                            api(`/listings/${i._id}`, "PATCH", {
                              status: "Archived",
                            }),
                          "Listing archived.",
                        )
                      }
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Package className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-bold text-slate-900">
              Your collection starts here
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Share something useful with your community. Your published items
              will appear here.
            </p>
            <a
              href="#create-listing"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              List your first item
            </a>
          </div>
        )}
      </section>

      {/* Feedback */}
      {msg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-xl"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{msg}</span>
          <button
            onClick={() => setMsg("")}
            aria-label="Dismiss message"
            className="ml-2 text-slate-400 hover:text-slate-700"
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
