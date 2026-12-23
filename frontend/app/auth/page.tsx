"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "../../components/Logo";
import { api, useAuth } from "../../lib/api";
export default function Auth() {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { reload } = useAuth(),
    router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f: any = Object.fromEntries(new FormData(e.currentTarget));
    if (signup && f.password !== f.confirm)
      return setError("Passwords do not match");
    setBusy(true);
    try {
      const { confirm, ...body } = f;
      await api(`/auth/${signup ? "register" : "login"}`, "POST", {
        ...body,
        remember: !!f.remember,
        ...(signup && { acceptTerms: !!f.acceptTerms }),
      });
      await reload();
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }
  const field = (name: string, label: string, type = "text") => (
    <label className="block text-sm">
      {label}
      <input
        className="input mt-1"
        name={name}
        type={type}
        required
        minLength={type === "password" ? 8 : 2}
      />
    </label>
  );
  return (
    <form onSubmit={submit} className="glass mx-auto max-w-md space-y-4">
      <Logo />
      <h1 className="text-3xl font-bold">
        {signup ? "Create your account" : "Sign in"}
      </h1>
      {signup && (
        <>
          {field("name", "Full name")}
          {field("location", "Neighbourhood or college")}
        </>
      )}
      {field("email", "Email", "email")}
      {field("password", "Password", "password")}
      {signup && (
        <>
          {field("confirm", "Confirm password", "password")}
          <label className="flex gap-2 text-sm">
            <input type="checkbox" name="acceptTerms" required />I accept the
            terms of use
          </label>
        </>
      )}
      <label className="flex gap-2 text-sm">
        <input type="checkbox" name="remember" />
        Remember me
      </label>
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
      <button className="btn w-full" disabled={busy}>
        {signup ? "Create account" : "Sign in"}
      </button>
      <button
        type="button"
        className="ghost w-full"
        onClick={() => {
          setSignup(!signup);
          setError("");
        }}
      >
        {signup ? "I already have an account" : "I'm new here"}
      </button>
    </form>
  );
}
