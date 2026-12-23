
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UserRound,
  MapPin,
  AtSign,
  FileText,
  ArrowUpRight,
  Save,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Camera,
} from "lucide-react";
import { api, useAuth } from "../../lib/api";

export default function EditProfile() {
  const { user, reload } = useAuth();
  const router = useRouter();

  const [me, setMe] = useState<any>();
  const [msg, setMsg] = useState("");
  const [bad, setBad] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user === null) router.replace("/auth");

    if (user) {
      api("/auth/me")
        .then(setMe)
        .catch((e) => {
          setMsg(e.message);
          setBad(true);
        });
    }
  }, [user, router]);

  if (!user || !me) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-500">
        <RefreshCw className="mr-3 h-5 w-5 animate-spin" />
        {msg || "Loading your profile..."}
      </div>
    );
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const f = Object.fromEntries(
      new FormData(e.currentTarget),
    ) as Record<string, string>;

    if (!f.username) delete f.username;

    try {
      setSaving(true);
      setMsg("");

      const updated = await api("/users/me", "PATCH", f);
      setMe(updated);
      await reload();

      setMsg("Your profile has been updated.");
      setBad(false);
    } catch (er: any) {
      setMsg(er.message);
      setBad(true);
    } finally {
      setSaving(false);
    }
  }

  const initials = (me.name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part: string) => part[0])
    .join("")
    .toUpperCase();

  const field = (
    name: string,
    label: string,
    placeholder: string,
    props: any = {},
  ) => (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      <input
        name={name}
        defaultValue={me[name] ?? ""}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
        {...props}
      />
    </label>
  );

  return (
    <div className="relative left-1/2 w-screen -translate-x-1/2 bg-[#F7F9FC] text-slate-900">
      <main className="mx-auto min-h-screen max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-32 bg-gradient-to-r from-slate-900 via-blue-950 to-blue-800 sm:h-40" />

          <div className="relative px-6 pb-7 sm:px-9">
            <div className="-mt-12 flex flex-col justify-between gap-5 sm:-mt-14 sm:flex-row sm:items-end">
              <div className="flex items-end gap-4">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border-4 border-white bg-blue-100 text-3xl font-bold text-blue-700 shadow-md sm:h-28 sm:w-28">
                  {initials}
                </div>

                <div className="min-w-0 pb-1">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                    Your account
                  </p>
                  <h1 className="mt-1 truncate text-2xl font-bold text-slate-950 sm:text-3xl">
                    {me.name}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Manage your BorrowSpace identity
                  </p>
                </div>
              </div>

              <Link
                href={`/profile/${me._id}`}
                className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                View public profile
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Community member
              </span>

              <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                <MapPin className="h-4 w-4" />
                {me.location || "Location not added"}
              </span>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <form
            key={me._id}
            onSubmit={save}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                  <UserRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Personal information
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Keep your community profile up to date.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-6 sm:p-8">
              {field("name", "Full name", "Your full name", {
                required: true,
                minLength: 2,
                maxLength: 80,
              })}

              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <AtSign className="h-4 w-4 text-slate-400" />
                  Username
                </div>
                <input
                  name="username"
                  defaultValue={me.username ?? ""}
                  placeholder="Choose a username"
                  pattern="[A-Za-z0-9_]{3,20}"
                  title="3-20 letters, numbers or underscores"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
                <p className="mt-2 text-xs text-slate-400">
                  3–20 letters, numbers or underscores.
                </p>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  General location
                </div>
                <input
                  name="location"
                  defaultValue={me.location ?? ""}
                  placeholder="Area, neighbourhood or college"
                  required
                  minLength={2}
                  maxLength={120}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
                <p className="mt-2 text-xs text-slate-400">
                  Use a general area or college, not your exact address.
                </p>
              </div>

              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <FileText className="h-4 w-4 text-slate-400" />
                  About you
                </span>
                <textarea
                  name="bio"
                  defaultValue={me.bio ?? ""}
                  placeholder="Tell your community a little about yourself..."
                  maxLength={200}
                  rows={4}
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
                <p className="mt-2 text-right text-xs text-slate-400">
                  Maximum 200 characters
                </p>
              </label>

              {msg && (
                <div
                  role={bad ? "alert" : "status"}
                  className={`flex items-center gap-2 rounded-xl p-4 text-sm ${
                    bad
                      ? "border border-rose-200 bg-rose-50 text-rose-700"
                      : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {bad ? (
                    <AlertCircle className="h-5 w-5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                  )}
                  {msg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <p className="text-xs text-slate-400">
                  Your changes will update your public profile.
                </p>

                <button
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>
          </form>

          <aside className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ShieldCheck className="h-5 w-5" />
              </div>

              <h3 className="mt-4 font-bold text-slate-900">
                Your community identity
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Your profile helps other members know who they're connecting
                with when sharing items.
              </p>
            </div>

            <div className="rounded-3xl border border-blue-100 bg-blue-50/70 p-6">
              <h3 className="font-bold text-slate-900">
                Make your profile count.
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Add a clear name, general location and a short introduction
                to help build trust.
              </p>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}
