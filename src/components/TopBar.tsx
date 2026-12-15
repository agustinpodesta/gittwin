"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function Logo({ size = 22 }: { size?: number }) {
  // Two overlapping circles: you and your twin.
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="9" cy="12" r="7" fill="var(--accent)" opacity="0.9" />
      <circle cx="15" cy="12" r="7" fill="var(--warm)" opacity="0.75" />
    </svg>
  );
}

export default function TopBar({ onHome }: { onHome: () => void }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as "light" | "dark") ?? "light");
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("gt-theme", next);
    } catch {
      /* private mode */
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-[var(--topbar)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
        <button onClick={onHome} className="press flex items-center gap-2" aria-label="GitTwin home">
          <Logo />
          <span className="font-mono text-[13px] font-semibold tracking-[0.18em]">GITTWIN</span>
        </button>
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[11px] text-muted">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
            Live
          </span>
          <button
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="press flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
