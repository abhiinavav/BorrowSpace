"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, Item, useAuth, categories } from "../../lib/api";
const meetupText = (r: any) =>
  !r.meetup?.place
    ? "No meetup proposed yet"
    : r.meetup.confirmedBy?.length === 2
      ? "Meetup agreed"
      : `Meetup waiting for confirmation (${r.meetup.confirmedBy?.length ?? 0} of 2)`;
export default function Dashboard() {
  const { user } = useAuth(),
    router = useRouter();
  const [mine, setMine] = useState<Item[]>([]),
    [sent, setSent] = useState<any[]>([]),
    [got, setGot] = useState<any[]>([]);
  const [edit, setEdit] = useState<Partial<Item>>({}),
    [msg, setMsg] = useState("");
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
  if (!user) return <p>Loading…</p>;
  const run = async (f: () => Promise<unknown>, ok: string) => {
    try {
      await f();
      await load();
      setMsg(ok);
      return true;
    } catch (e: any) {
      setMsg(e.message);
      return false;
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
        "Listing saved",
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
    <input
      className="input"
      name={name}
      aria-label={label}
      placeholder={label}
      type={type}
      required
      min={1}
      max={60}
      defaultValue={edit[name]}
    />
  );
  const row = (r: any, owner: boolean) => {
    const s = r.status;
    const actions = [
      ...(owner && s === "Pending" ? ["approve", "reject"] : []),
      ...((!owner && s === "Pending") || s === "Approved" ? ["cancel"] : []),
      ...(!owner && s === "Handed Over" ? ["return-request"] : []),
      ...(owner && s === "Return Requested" ? ["confirm-return"] : []),
    ];
    const labels: any = {
      approve: "Approve",
      reject: "Reject",
      cancel: "Cancel",
      handover: "Confirm handover",
      "return-request": "Start return",
      "confirm-return": "Confirm return",
    };
    return (
      <li key={r._id} className="glass space-y-2">
        <h3 className="font-semibold">{r.listing?.title}</h3>
        <p className="text-sm text-slate-400">
          {owner ? `For ${r.borrower?.name}` : `From ${r.owner?.name}`},{" "}
          {r.start} to {r.end}. <span className="text-cyan-300">{s}</span>
        </p>
        {r.message && <p className="text-sm">{r.message}</p>}
        {s === "Approved" && (
          <p className="text-sm text-cyan-300">{meetupText(r)}</p>
        )}
        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <button
              key={a}
              className="ghost"
              onClick={() =>
                run(() => api(`/requests/${r._id}/${a}`, "PATCH"), "Updated")
              }
            >
              {labels[a]}
            </button>
          ))}
          {["Approved", "Handed Over", "Return Requested", "Returned"].includes(
            s,
          ) && (
            <Link className="ghost" href={`/transactions/${r._id}`}>
              Open exchange
            </Link>
          )}
        </div>
        {s === "Returned" && !r.reviewed && (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(
                () =>
                  api(`/requests/${r._id}/review`, "POST", {
                    rating: Number(f.get("rating")),
                    text: f.get("text"),
                  }),
                "Review posted",
              );
            }}
          >
            <select name="rating" aria-label="Rating" className="input !w-20">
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
              className="input !w-auto grow"
              placeholder="How did it go?"
            />
            <button className="ghost">Post review</button>
          </form>
        )}
      </li>
    );
  };
  const section = (title: string, list: any[], owner: boolean) => (
    <section>
      <h2 className="mb-3 text-2xl font-bold">{title}</h2>
      {list.length ? (
        <ul className="space-y-3">{list.map((r) => row(r, owner))}</ul>
      ) : (
        <p className="text-slate-400">Nothing here yet.</p>
      )}
    </section>
  );
  return (
    <>
      <h1 className="text-4xl font-bold">Hello, {user.name}</h1>
      <p role="status" className="my-3 min-h-6 text-cyan-300">
        {msg}
      </p>
      <div className="grid gap-8 md:grid-cols-2">
        {section("Lending", got, true)}
        {section("Borrowing", sent, false)}
      </div>
      <h2 className="mb-3 mt-10 text-2xl font-bold">
        {edit._id ? "Edit listing" : "List an item"}
      </h2>
      <form
        key={edit._id ?? "new"}
        onSubmit={save}
        className="glass grid gap-3 md:grid-cols-2"
      >
        {input("title", "Item title")}
        {input("location", "Approximate location")}
        <select
          name="category"
          aria-label="Category"
          className="input"
          defaultValue={edit.category}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          name="condition"
          aria-label="Condition"
          className="input"
          defaultValue={edit.condition ?? "Good"}
        >
          {["New", "Like New", "Good", "Fair"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {input("maxDays", "Maximum days", "number")}
        <textarea
          name="description"
          aria-label="Description"
          placeholder="Description"
          required
          minLength={10}
          maxLength={2000}
          className="input md:col-span-2"
          defaultValue={edit.description}
        />
        <button className="btn">
          {edit._id ? "Save changes" : "Publish listing"}
        </button>
        {edit._id && (
          <button type="button" className="ghost" onClick={() => setEdit({})}>
            Stop editing
          </button>
        )}
      </form>
      <ul className="grid-cards mt-4">
        {mine.map((i) => (
          <li key={i._id} className="glass space-y-2">
            <Link href={`/items/${i._id}`} className="font-semibold">
              {i.title}
            </Link>
            <p className="text-sm text-slate-400">{i.status}</p>
            {i.status !== "Archived" && (
              <div className="flex flex-wrap gap-2">
                <button className="ghost" onClick={() => setEdit(i)}>
                  Edit
                </button>
                <button
                  className="ghost"
                  onClick={() =>
                    run(
                      () =>
                        api(`/listings/${i._id}`, "PATCH", {
                          status: i.status === "Active" ? "Paused" : "Active",
                        }),
                      "Updated",
                    )
                  }
                >
                  {i.status === "Active" ? "Pause" : "Resume"}
                </button>
                <button
                  className="ghost"
                  onClick={() =>
                    run(
                      () =>
                        api(`/listings/${i._id}`, "PATCH", {
                          status: "Archived",
                        }),
                      "Listing removed",
                    )
                  }
                >
                  Remove
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
