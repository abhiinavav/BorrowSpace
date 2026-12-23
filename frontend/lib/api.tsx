
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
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
  ArrowUpRight,
  Package,
} from "lucide-react";

import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { connectSocket } from "./socket";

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

// Prevent multiple refresh requests from running simultaneously.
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

  if (!r.ok) {
    throw new Error(data?.error ?? "Request failed");
  }

  if (data?.accessToken) {
    token = data.accessToken;
  }

  return data;
}

// ITEM TYPE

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
  "Cameras",
  "Books",
  "Tools",
  "Sports",
  "Music",
  "Camping",
  "Electronics",
];

// AUTHENTICATION

type User = {
  _id: string;
  name: string;
  role?: string;
} | null | undefined;

const Ctx = createContext<{
  user: User;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}>(null!);

export const useAuth = () => useContext(Ctx);

// REUSABLE HEADER BADGE

function HeaderIcon({
  href,
  label,
  children,
  count = 0,
}: {
  href: string;
  label: string;
  children: ReactNode;
  count?: number;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#596579] transition hover:bg-[#eef1f6] hover:text-[#5576d8]"
    >
      {children}

      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid min-h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-white bg-[#5576d8] px-1 text-[9px] font-extrabold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

// MAIN APPLICATION SHELL

export function Shell({
  children,
  search,
}: {
  children: ReactNode;
  search?: ReactNode;
}) {
  const [user, setUser] = useState<User>(undefined);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  const path = usePathname();
  const reduce = useReducedMotion();

  const reload = async () => {
    setUser(await api("/auth/me"));
  };

  const logout = async () => {
    try {
      await api("/auth/logout", "POST");
    } finally {
      token = "";
      setUser(null);
      location.href = "/";
    }
  };

  const loadNotificationCount = async () => {
    try {
      const data = await api("/notifications");

      const count =
        data?.unread ??
        data?.unreadCount ??
        (Array.isArray(data)
          ? data.filter((notification: any) => !notification.read).length
          : Array.isArray(data?.notifications)
            ? data.notifications.filter(
                (notification: any) => !notification.read,
              ).length
            : 0);

      setUnreadNotifications(Number(count) || 0);
    } catch {
      // Keep the header available if notifications cannot load.
    }
  };

  useEffect(() => {
    refresh()
      .then((ok) => (ok ? reload() : setUser(null)))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }

    loadNotificationCount();

    const socket = connectSocket();
    socket.on("notification", loadNotificationCount);

    const interval = setInterval(loadNotificationCount, 30000);

    return () => {
      socket.close();
      clearInterval(interval);
    };
  }, [user]);

  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  const navigation = [
    {
      label: "Explore",
      href: "/explore",
      icon: Compass,
    },
    ...(user
      ? [
          {
            label: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
          },
          {
            label: "Wishlist",
            href: "/wishlist",
            icon: Bookmark,
          },
          {
            label: "Profile",
            href: "/profile",
            icon: UserRound,
          },
        ]
      : []),
  ];

  return (
    <Ctx.Provider value={{ user, reload, logout }}>
      <div className="min-h-screen bg-[#f7f8fa] text-[#172033]">
        {/* HEADER */}
        <header className="sticky top-0 z-50 border-b border-[#e8ebf1] bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[76px] max-w-[1440px] items-center gap-5 px-5 sm:px-9 lg:px-14">
            {/* BRAND */}
            <Link
              href="/"
              aria-label="BorrowSpace home"
              className="flex shrink-0 items-center"
            >
              <Logo />
            </Link>

            {/* DESKTOP NAVIGATION */}
            <nav className="ml-7 hidden items-center gap-1 lg:flex">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active =
                  path === item.href ||
                  (item.href !== "/" && path.startsWith(item.href + "/"));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition ${
                      active
                        ? "bg-[#edf1fc] text-[#5576d8]"
                        : "text-[#657086] hover:bg-[#f3f5f8] hover:text-[#172033]"
                    }`}
                  >
                    <Icon size={15} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* OPTIONAL SEARCH */}
            <div className="ml-auto hidden max-w-[300px] flex-1 md:block">
              {user && search}
            </div>

            {/* RIGHT ACTIONS */}
            <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
              {user ? (
                <>
                  <HeaderIcon
                    href="/messages"
                    label="Messages"
                  >
                    <MessageCircle size={19} strokeWidth={1.8} />
                  </HeaderIcon>

                  <HeaderIcon
                    href="/notifications"
                    label="Notifications"
                    count={unreadNotifications}
                  >
                    <Bell size={19} strokeWidth={1.8} />
                  </HeaderIcon>
                </>
              ) : (
                <Link
                  href="/login"
                  className="hidden rounded-full px-4 py-2.5 text-xs font-bold text-[#596579] transition hover:bg-[#f3f5f8] sm:block"
                >
                  Sign in
                </Link>
              )}

              <ThemeToggle />

              {user ? (
                <button
                  onClick={logout}
                  title="Log out"
                  aria-label="Log out"
                  className="ml-1 grid h-10 w-10 place-items-center rounded-full text-[#657086] transition hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut size={19} strokeWidth={1.8} />
                </button>
              ) : (
                <Link
                  href="/register"
                  className="hidden h-10 items-center gap-2 rounded-full bg-[#5576d8] px-5 text-xs font-bold text-white transition hover:bg-[#3f60c1] sm:flex"
                >
                  Get started
                  <ArrowUpRight size={15} />
                </Link>
              )}

              {/* MOBILE MENU BUTTON */}
              <button
                onClick={() => setMobileOpen((open) => !open)}
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
                className="ml-1 grid h-10 w-10 place-items-center rounded-full text-[#26334b] transition hover:bg-[#f1f3f7] lg:hidden"
              >
                {mobileOpen ? <X size={21} /> : <Menu size={21} />}
              </button>
            </div>
          </div>

          {/* MOBILE MENU */}
          {mobileOpen && (
            <div className="border-t border-[#e8ebf1] bg-white px-5 py-5 lg:hidden">
              <div className="mx-auto max-w-[1440px]">
                {user && search && (
                  <div className="mb-4">{search}</div>
                )}

                <nav className="grid gap-1">
                  {navigation.map((item) => {
                    const Icon = item.icon;
                    const active =
                      path === item.href ||
                      (item.href !== "/" && path.startsWith(item.href + "/"));

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                          active
                            ? "bg-[#edf1fc] text-[#5576d8]"
                            : "text-[#596579] hover:bg-[#f3f5f8]"
                        }`}
                      >
                        <Icon size={18} />
                        {item.label}
                      </Link>
                    );
                  })}

                  {user && (
                    <>
                      <Link
                        href="/messages"
                        className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#596579] hover:bg-[#f3f5f8]"
                      >
                        <MessageCircle size={18} />
                        Messages
                      </Link>

                      <Link
                        href="/notifications"
                        className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#596579] hover:bg-[#f3f5f8]"
                      >
                        <Bell size={18} />
                        Notifications
                        {unreadNotifications > 0 && (
                          <span className="ml-auto rounded-full bg-[#5576d8] px-2 py-1 text-[10px] font-bold text-white">
                            {unreadNotifications}
                          </span>
                        )}
                      </Link>
                    </>
                  )}
                </nav>

                <div className="mt-4 border-t border-[#e8ebf1] pt-4">
                  {user ? (
                    <button
                      onClick={logout}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut size={18} />
                      Log out
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <Link
                        href="/login"
                        className="rounded-xl border border-[#e2e6ee] px-4 py-3 text-center text-sm font-bold text-[#26334b]"
                      >
                        Sign in
                      </Link>

                      <Link
                        href="/register"
                        className="rounded-xl bg-[#5576d8] px-4 py-3 text-center text-sm font-bold text-white"
                      >
                        Register
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </header>

        {/* PAGE CONTENT */}
        <motion.main
          key={path}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {children}
        </motion.main>

        {/* FOOTER */}
        <footer className="border-t border-[#e8ebf1] bg-white px-5 py-8 sm:px-9 lg:px-14">
          <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 sm:flex-row">
            <Link
              href="/"
              aria-label="BorrowSpace home"
              className="flex items-center"
            >
              <Logo />
            </Link>

            <p className="text-center text-xs text-[#929cad]">
              Share resources. Build connections.
            </p>

            <p className="text-xs text-[#929cad]">
              © {new Date().getFullYear()} BorrowSpace
            </p>
          </div>
        </footer>
      </div>
    </Ctx.Provider>
  );
}

// MARKETPLACE ITEM CARD

export function Card({ item }: { item: Item }) {
  const image = item.images?.[0] || item.image;

  return (
    <Link
      href={`/items/${item._id}`}
      className="group block min-w-0 overflow-hidden rounded-2xl border border-[#e7eaf0] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#cbd6f3] hover:shadow-[0_12px_35px_rgba(35,53,91,0.09)]"
    >
      {/* ITEM IMAGE */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#edf0f5]">
        {image ? (
          <img
            src={image}
            alt={item.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#a1aabd]">
            <Package size={32} strokeWidth={1.4} />
            <span className="text-[10px] font-semibold uppercase tracking-wider">
              No image available
            </span>
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-[#52617b] shadow-sm">
          {item.category}
        </span>

        <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-[#5576d8] opacity-0 shadow-sm transition group-hover:opacity-100">
          <ArrowUpRight size={16} />
        </span>
      </div>

      {/* ITEM DETAILS */}
      <div className="p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-bold uppercase tracking-wider text-[#8a95a8]">
            {item.condition}
          </span>

          {item.status && (
            <span className="shrink-0 rounded-full bg-[#edf5ee] px-2 py-1 text-[9px] font-bold text-[#477653]">
              {item.status}
            </span>
          )}
        </div>

        <h3 className="line-clamp-1 text-sm font-extrabold tracking-tight text-[#172033] transition group-hover:text-[#5576d8] sm:text-base">
          {item.title}
        </h3>

        <p className="mt-2 line-clamp-1 text-xs text-[#8993a5]">
          {item.owner?.name || "Community member"}
          {item.location ? ` · ${item.location}` : ""}
        </p>
      </div>
    </Link>
  );
}
