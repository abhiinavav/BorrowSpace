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
import Logo from "../components/Logo";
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
  if (r.status === 401 && token && (await refresh()))
    r = await send(path, method, body);
  const data =
    r.status === 204 ? null : await r.json().catch(() => ({ error: "Server unavailable" }));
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
  const path = usePathname(), reduce = useReducedMotion();
  const logout = async () => {
    await api("/auth/logout", "POST");
    token = "";
    setUser(null);
    location.href = "/";
  };
  useEffect(() => {
    refresh().then((ok) => (ok ? reload() : setUser(null))).catch(() => setUser(null));
  }, []);
  const links = [
    ["/explore", "Explore"],
    ...(user ? [
      ["/dashboard", "My space"],
      ["/messages", "Messages"],
      ["/notifications", "Activity"],
      ["/wishlist", "Saved"],
      ["/profile", "Profile"],
      ...(user.role === "admin" ? [["/admin", "Admin"]] : []),
    ] : []),
  ];
  return (
    <Ctx.Provider value={{ user, reload, logout }}>
      <div className="bs-shell">
        <div className="bs-nav-wrap">
          <nav className="bs-nav" aria-label="Main navigation">
            <Link href="/" aria-label="BorrowSpace home" className="bs-brand"><Logo /></Link>
            <div className="bs-nav-links">
              {links.map(([href, label]) => (
                <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
              ))}
            </div>
            <div className="bs-nav-actions">
              {user && search}
              <ThemeToggle />
              {user ? (
                <button className="ghost" onClick={logout}>Log out</button>
              ) : (
                <Link href="/auth" className="btn">Get started <span aria-hidden="true">↗</span></Link>
              )}
            </div>
          </nav>
        </div>
        <motion.main
          key={path}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="bs-main"
        >
          {children}
        </motion.main>
      </div>
    </Ctx.Provider>
  );
}
export function Card({ item }: { item: Item }) {
  const image = item.images?.[0] || item.image;
  return (
    <Link href={`/items/${item._id}`} className="bs-item-card">
      <div className="bs-item-art">
        {image ? <img src={image} alt={item.title} loading="lazy" /> : (
          <span aria-hidden="true" className="text-5xl opacity-40">✳</span>
        )}
      </div>
      <div className="bs-item-info">
        <p className="bs-item-meta">{item.category} <span aria-hidden="true">·</span> {item.condition}</p>
        <h3 className="break-words">{item.title}</h3>
        <p>{item.owner?.name || "Community member"} <span aria-hidden="true">·</span> {item.location}</p>
      </div>
    </Link>
  );
}
