
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import Logo from "../../components/Logo";
import { api, useAuth } from "../../lib/api";

export default function Auth({
  initialMode = "login",
}: {
  initialMode?: "login" | "register";
}) {
  const [signup, setSignup] = useState(initialMode === "register");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { reload } = useAuth();
  const router = useRouter();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const f: any = Object.fromEntries(new FormData(e.currentTarget));

    if (signup && f.password !== f.confirm) {
      setError("Passwords do not match");
      return;
    }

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
      setError(err.message || "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  function switchMode() {
    setSignup(!signup);
    setError("");
    setShowPassword(false);
    setShowConfirm(false);
    router.push(signup ? "/login" : "/register");
  }

  function field(
    name: string,
    label: string,
    type = "text",
    placeholder = "",
    autoComplete = "off",
  ) {
    const isPassword = type === "password";
    const visible =
      name === "confirm" ? showConfirm : showPassword;

    return (
      <div className="space-y-2">
        <label
          htmlFor={name}
          className="block text-[13px] font-semibold text-slate-700"
        >
          {label}
        </label>

        <div className="relative">
          <input
            id={name}
            name={name}
            type={isPassword ? (visible ? "text" : "password") : type}
            placeholder={placeholder}
            required
            minLength={isPassword ? 8 : name === "name" || name === "location" ? 2 : undefined}
            autoComplete={autoComplete}
            className="h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          />

          {isPassword && (
            <button
              type="button"
              onClick={() =>
                name === "confirm"
                  ? setShowConfirm(!showConfirm)
                  : setShowPassword(!showPassword)
              }
              aria-label={visible ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
            >
              {visible ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f5f9] p-3 sm:p-5 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1440px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_80px_rgba(15,23,42,0.08)] lg:min-h-[calc(100vh-64px)] lg:grid-cols-[1fr_0.95fr]">

        {/* LEFT: AUTHENTICATION FORM */}

        <section className="flex flex-col px-6 py-8 sm:px-12 lg:px-16 xl:px-24">
          <div className="mb-12">
            <Logo />
          </div>

          <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center pb-8">

            <div className="mb-8">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                <Sparkles size={14} />
                {signup ? "Join the community" : "Welcome back"}
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-[38px]">
                {signup ? (
                  <>Create your<br />BorrowSpace account.</>
                ) : (
                  <>Good to see<br />you again.</>
                )}
              </h1>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                {signup
                  ? "Start sharing useful things and connecting with people around you."
                  : "Sign in to continue discovering, borrowing and sharing."}
              </p>
            </div>

            <form onSubmit={submit} className="space-y-5">

              {signup && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {field("name", "Full name", "text", "Your name", "name")}
                  {field(
                    "location",
                    "Your location",
                    "text",
                    "Neighbourhood or college",
                    "address-level2",
                  )}
                </div>
              )}

              {field(
                "email",
                "Email address",
                "email",
                "you@example.com",
                "email",
              )}

              {field(
                "password",
                "Password",
                "password",
                "Enter your password",
                signup ? "new-password" : "current-password",
              )}

              {signup && (
                <>
                  {field(
                    "confirm",
                    "Confirm password",
                    "password",
                    "Enter your password again",
                    "new-password",
                  )}

                  <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      name="acceptTerms"
                      required
                      className="mt-1 h-4 w-4 accent-blue-600"
                    />
                    <span className="leading-5">
                      I agree to the{" "}
                      <span className="font-semibold text-slate-900">
                        Terms of Use
                      </span>{" "}
                      and community guidelines.
                    </span>
                  </label>
                </>
              )}

              {!signup && (
                <div className="flex items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-500">
                    <input
                      type="checkbox"
                      name="remember"
                      className="h-4 w-4 accent-blue-600"
                    />
                    Remember me
                  </label>
                </div>
              )}

              {signup && (
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-500">
                  <input
                    type="checkbox"
                    name="remember"
                    className="h-4 w-4 accent-blue-600"
                  />
                  Remember me
                </label>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="group flex h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-[#2855d9] text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-[#1d45bd] hover:shadow-blue-600/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy
                  ? "Please wait..."
                  : signup
                    ? "Create your account"
                    : "Sign in to BorrowSpace"}

                {!busy && (
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            <div className="mt-8 text-center text-sm text-slate-500">
              {signup
                ? "Already have an account?"
                : "Don't have an account yet?"}{" "}
              <button
                type="button"
                onClick={switchMode}
                className="font-semibold text-blue-700 transition hover:text-blue-900"
              >
                {signup ? "Sign in" : "Create account"}
              </button>
            </div>

            <div className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck size={15} />
              Your account and personal information are protected.
            </div>
          </div>
        </section>

        {/* RIGHT: BRAND VISUAL */}

        <section className="relative hidden overflow-hidden bg-[#14213d] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">

          {/* Background decoration */}

          <div className="pointer-events-none absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full border border-white/[0.07]" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-[350px] w-[350px] rounded-full border border-white/[0.07]" />
          <div className="pointer-events-none absolute -bottom-48 -left-32 h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[100px]" />

          <div className="relative z-10 flex items-center gap-2 text-sm font-medium text-blue-200">
            <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_12px_#60a5fa]" />
            A better way to share resources
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[490px] py-12">

            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-blue-300">
                Borrow. Share. Connect.
              </span>

              <h2 className="mt-5 text-4xl font-bold leading-[1.2] tracking-tight xl:text-5xl">
                The things you need.
                <br />
                The people you meet.
                <br />
                <span className="text-blue-400">
                  One community.
                </span>
              </h2>

              <p className="mt-5 max-w-[390px] text-sm leading-7 text-slate-300">
                Why buy something you'll only use once? Discover useful
                items, share what you own and build connections in your
                community.
              </p>
            </div>

            {/* Floating marketplace preview */}

            <div className="relative mt-12">

              <div className="absolute -left-5 -top-7 z-10 rounded-2xl border border-white/10 bg-[#243451] p-4 shadow-2xl sm:-left-10">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
                    <CheckCircle2 size={21} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Community sharing
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Built on trust
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-[24px] border border-white/10 bg-[#1d2c49] p-3 shadow-2xl">
                <div className="relative h-[210px] overflow-hidden rounded-[17px] bg-[#dce7f6] sm:h-[250px]">
                  <img
                    src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1000&auto=format&fit=crop&q=85"
                    alt="Camera available to borrow"
                    className="h-full w-full object-cover"
                  />

                  <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-900 shadow-lg">
                    Available to borrow
                  </div>
                </div>

                <div className="flex items-center justify-between px-2 pb-2 pt-4">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Discover something useful.
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Shared by your community
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 text-white">
                    <ArrowRight size={19} />
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-6 -right-4 rounded-2xl border border-white/10 bg-[#243451] px-4 py-3 shadow-xl sm:-right-8">
                <p className="text-xs font-semibold text-white">
                  Share more.
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Waste less.
                </p>
              </div>

            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
            <span>BorrowSpace Community</span>
            <span>Share resources. Build connections.</span>
          </div>
        </section>
      </div>
    </main>
  );
}
