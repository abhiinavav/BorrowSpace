
"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const current =
      document.documentElement.dataset.theme === "light" ? "light" : "dark";

    setTheme(current);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = next;
    setTheme(next);

    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border)] text-[var(--foreground)] transition hover:bg-[var(--surface-muted)]"
    >
      {theme === "dark" ? (
        <Sun size={19} strokeWidth={1.8} />
      ) : (
        <Moon size={19} strokeWidth={1.8} />
      )}
    </button>
  );
}
