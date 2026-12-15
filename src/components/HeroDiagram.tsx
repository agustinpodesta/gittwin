// The "how it works" card: you and your twin, joined by the two things that make a twin.
// Pure SVG + CSS, no JS. Arcs draw in, dots flow along them, the nodes breathe.

const STEPS = ["Type a username", "We read your commits", "Core + outlier", "Meet your twin"];

export default function HeroDiagram() {
  return (
    <div
      className="rise relative w-full overflow-hidden rounded-3xl border border-line bg-surface shadow-lift"
      style={{ animationDelay: "120ms" }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(70% 90% at 0% 0%, var(--accent-soft), transparent 60%), radial-gradient(60% 80% at 100% 100%, var(--warm-soft), transparent 60%)",
        }}
      />
      <div className="relative flex items-start justify-between px-5 pt-4 text-[11px] text-muted">
        <span className="font-mono font-semibold tracking-[0.18em] text-text">GITTWIN</span>
        <span className="hidden sm:inline">same main thing · same weird side quest</span>
      </div>

      <div className="relative mx-auto aspect-[560/250] w-full max-w-[560px]">
        <svg viewBox="0 0 560 250" className="absolute inset-0 h-full w-full" fill="none" aria-hidden>
          {/* core arc */}
          <path d="M140 125 C 210 20, 350 20, 420 125" stroke="var(--line-2)" strokeWidth="2" />
          <path className="draw" pathLength={1} d="M140 125 C 210 20, 350 20, 420 125" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
          <path className="flow" d="M140 125 C 210 20, 350 20, 420 125" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
          {/* outlier arc */}
          <path d="M420 125 C 350 230, 210 230, 140 125" stroke="var(--line-2)" strokeWidth="2" />
          <path className="draw" pathLength={1} style={{ animationDelay: "0.5s" }} d="M420 125 C 350 230, 210 230, 140 125" stroke="var(--warm)" strokeWidth="2.5" strokeLinecap="round" />
          <path className="flow" d="M420 125 C 350 230, 210 230, 140 125" stroke="var(--warm)" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
          {/* nodes */}
          <g className="breathe">
            <circle cx="140" cy="125" r="30" fill="var(--accent)" />
            <circle cx="140" cy="125" r="30" stroke="var(--surface)" strokeWidth="4" />
          </g>
          <g className="breathe" style={{ animationDelay: "1.6s" }}>
            <circle cx="420" cy="125" r="30" fill="var(--warm)" />
            <circle cx="420" cy="125" r="30" stroke="var(--surface)" strokeWidth="4" />
          </g>
          <text x="140" y="131" textAnchor="middle" fill="#fff" fontSize="17" fontWeight="700">You</text>
          <text x="420" y="132" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="700">?</text>
        </svg>

        {/* labels as HTML so they stay crisp and themeable */}
        <Chip className="left-1/2 top-[11%] -translate-x-1/2" tone="accent">🎯 Core repo</Chip>
        <Chip className="bottom-[10%] left-1/2 -translate-x-1/2" tone="warm">🃏 Outlier repo</Chip>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
          <div className="font-serif text-[clamp(28px,6vw,40px)] leading-none text-text">94%</div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">dev twin</div>
        </div>
        <div className="absolute left-[25%] top-[75%] -translate-x-1/2 text-center text-[11px] leading-tight sm:text-xs">
          <div className="font-semibold">your-next-app</div>
          <div className="text-muted">+ a tiny game</div>
        </div>
        <div className="absolute left-[75%] top-[75%] -translate-x-1/2 text-center text-[11px] leading-tight sm:text-xs">
          <div className="font-semibold">their-next-app</div>
          <div className="text-muted">+ a tiny game</div>
        </div>
      </div>

      <ol className="relative flex flex-wrap justify-center gap-1.5 px-4 pb-4">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className="rise flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold shadow-soft"
            style={{ animationDelay: `${500 + i * 90}ms` }}
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-btn text-[10px] text-btn-ink">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Chip({ children, className, tone }: { children: React.ReactNode; className: string; tone: "accent" | "warm" }) {
  return (
    <span
      className={`absolute whitespace-nowrap rounded-full border bg-surface px-2.5 py-1 text-[11px] font-semibold shadow-soft sm:text-xs ${className}`}
      style={{ borderColor: tone === "accent" ? "var(--accent)" : "var(--warm)", color: tone === "accent" ? "var(--accent-ink)" : "var(--warm)" }}
    >
      {children}
    </span>
  );
}
