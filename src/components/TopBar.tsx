"use client";

import { useId } from "react";
import { BLUE_AT, CAT, INK, PINK_AT } from "@/lib/mark";

// Masthead: wordmark on the left, live count on the right, a double rule underneath (like a printed zine).

export function Logo({ size = 26 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <clipPath id={id}><path d={CAT} transform={BLUE_AT} /></clipPath>
      <path d={CAT} transform={BLUE_AT} fill={INK.blue} />
      <path d={CAT} transform={PINK_AT} fill={INK.pink} />
      <g clipPath={`url(#${id})`}><path d={CAT} transform={PINK_AT} fill={INK.both} /></g>
    </svg>
  );
}

export default function TopBar({ onHome, count }: { onHome: () => void; count: number | null }) {
  return (
    <header className="mx-auto w-full max-w-[680px] px-5 pt-5">
      <div className="flex items-center justify-between pb-3">
        <button onClick={onHome} className="press flex items-center gap-2" aria-label="GitTwin home">
          <Logo />
          <span className="text-[19px] font-extrabold tracking-[-0.04em]" style={{ fontStretch: "80%" }}>
            gittwin
          </span>
        </button>
        <span className="flex items-center gap-2 font-mono text-[11px] text-muted">
          <span className="live-dot h-2 w-2 bg-pink" />
          {count === null ? "live" : `${count.toLocaleString()} matches · live`}
        </span>
      </div>
      <div className="border-t-2 border-text" />
      <div className="mt-[3px] border-t border-text" />
    </header>
  );
}
