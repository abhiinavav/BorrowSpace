"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, useAuth } from "../../lib/api";

export default function EditProfile() {
  const { user, reload } = useAuth(),
    router = useRouter();
  const [me, setMe] = useState<any>(),
    [msg, setMsg] = useState(""),
    [bad, setBad] = useState(false);
  useEffect(() => {
    if (user === null) router.replace("/auth");
    if (user)
      api("/auth/me")
        .then(setMe)
        .catch((e) => {
          setMsg(e.message);
          setBad(true);
        });
  }, [user, router]);
  if (!user || !me) return <p>{msg || "Loading…"}</p>;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    if (!f.username) delete f.username;
    try {
      setMe(await api("/users/me", "PATCH", f));
      await reload();
      setMsg("Profile saved");
      setBad(false);
    } catch (er: any) {
      setMsg(er.message);
      setBad(true);
    }
  }
  const field = (name: string, label: string, props: any = {}) => (
    <label className="block text-sm">
      {label}
      <input
        className="input mt-1"
        name={name}
        defaultValue={me[name] ?? ""}
        {...props}
      />
    </label>
  );
  return (
    <form onSubmit={save} className="glass mx-auto max-w-md space-y-4">
      <h1 className="text-3xl font-bold">Your profile</h1>
      {field("name", "Full name", {
        required: true,
        minLength: 2,
        maxLength: 80,
      })}
      {field("username", "Username", {
        pattern: "[A-Za-z0-9_]{3,20}",
        title: "3-20 letters, numbers or underscores",
      })}
      {field("location", "General location (area or college, not an address)", {
        required: true,
        minLength: 2,
        maxLength: 120,
      })}
      <label className="block text-sm">
        Bio
        <textarea
          className="input mt-1"
          name="bio"
          defaultValue={me.bio ?? ""}
          maxLength={200}
        />
      </label>
      <p
        role={bad ? "alert" : "status"}
        className={bad ? "text-red-400" : "text-cyan-300"}
      >
        {msg}
      </p>
      <button className="btn w-full">Save profile</button>
      <Link className="ghost block text-center" href={`/profile/${me._id}`}>
        View public profile
      </Link>
    </form>
  );
}
