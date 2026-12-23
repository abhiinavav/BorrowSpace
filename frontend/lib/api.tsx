
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { connectSocket } from "./socket";

import {
  Compass,
  MessageCircle,
  Bell,
  LogOut,
  UserRound,
  LayoutDashboard,
  Bookmark,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";


import { LogoMark } from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";


let token = "";

const send = (path: string, method: string, body?: unknown) =>
  fetch("/api" + path, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      "content-type": "application/json",
      "x-requested-with": "borrowspace",
      ...(token && { authorization: `Bearer ${token}` }),
    },
  });
// Refresh tokens are single-use, so only one refresh may run at a time, across tabs too.
let pending: Promise<boolean> | null = null;

const refresh = (): Promise<boolean> =>
  (pending ??= (async () => {
    try {
      return await navigator.locks.request("refresh", async () => {
        const r = await send("/auth/refresh", "POST");
        token = r.ok ? (await r.json()).accessToken : "";
        return r.ok;
      });
    } finally {
      pending = null;
    }
  })());
export const getToken = () => token;

export async function api<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  let r = await send(path, method, body);

  if (r.status === 401 && token && (await refresh())) {
    r = await send(path, method, body);
  }

  const data =
    r.status === 204
      ? null
      : await r.json().catch(() => ({ error: "Server unavailable" }));
  if (!r.ok) throw new Error(data?.error ?? "Request failed");

  if (data?.accessToken) token = data.accessToken;

  return data;
}


export type Item = {
  _id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  location: string;
  maxDays: number;
  status: string;
  owner: any;
  reviews?: any[];
  images?: string[];
  image?: string;
};

export const categories = [
  "Cameras", "Books", "Tools", "Sports", "Music", "Camping", "Electronics",
];

type User = { _id: string; name: string; role?: string } | null | undefined;
const Ctx = createContext<{
  user: User;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}>(null!);

export const useAuth = () => useContext(Ctx);




export function Shell({ children, search }: { children: ReactNode; search?: ReactNode }) {
  const [user, setUser] = useState<User>(undefined);
  const reload = async () => setUser(await api("/auth/me"));
  const path = usePathname(),
    reduce = useReducedMotion();
  const logout = async () => {
    try {
      await api("/auth/logout", "POST");
    } finally {
      token = "";
      setUser(null);
      location.href = "/";
    }
  };

  useEffect(() => {
    refresh().then((ok) => (ok ? reload() : setUser(null))).catch(() => setUser(null));
  }, []);
  return (
    <Ctx.Provider value={{ user, reload, logout }}>
      <nav className="sticky top-3 z-10 mx-auto flex max-w-6xl flex-wrap items-center gap-4 rounded-full border border-white/10 bg-[#111827]/80 px-5 py-3 backdrop-blur-xl">
        <Link href="/" aria-label="BorrowSpace home">
          <Logo />
        </Link>
        {user && search}
        <span className="mr-auto" />
        <Link href="/explore">Explore</Link>
        <ThemeToggle />
        {user ? (
          <>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/messages">Messages</Link>
            <Link href="/notifications">Notifications</Link>
            <Link href="/wishlist">Wishlist</Link>
            <Link href="/profile">Profile</Link>
            {user.role === "admin" && <Link href="/admin">Admin</Link>}
            <button className="ghost" onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <Link href="/auth" className="btn">
            Sign in
          </Link>
        )}
      </nav>
      <motion.main
        key={path}
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto max-w-6xl px-4 py-10"
      >
        {children}
      </motion.main>
    </Ctx.Provider>
  );
}



export function Card({ item }: { item: Item }) {
  return (
    <Link
      href={`/items/${item._id}`}
      className="glass block hover:border-cyan-400/60"
    >
      <p className="text-sm text-cyan-300">
        {item.category}, {item.condition}
      </p>
      <h3 className="my-2 text-xl font-semibold break-words">{item.title}</h3>
      <p className="text-sm text-slate-400">
        {item.owner?.name} in {item.location}
      </p>
    </Link>
  );
}
