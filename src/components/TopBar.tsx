"use client";

// Masthead: wordmark on the left, live count on the right, a double rule underneath (like a printed zine).

export function Logo({ size = 22 }: { size?: number }) {
  // Two squares, two inks, overprinted where they overlap.
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="2" y="5" width="13" height="13" fill="var(--blue)" />
      <rect x="9" y="8" width="13" height="13" fill="var(--pink)" style={{ mixBlendMode: "multiply" }} />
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
