// Fig. 1: your contribution graph (blue ink) printed over your twin's (pink ink).
// Where both of you committed, the inks overprint into a third color. That overlap is the match.
// Pure SVG + CSS animation, deterministic (no hydration mismatch).

const COLS = 26;
const ROWS = 7;
const CELL = 11;
const GAP = 3;

function rand(i: number, seed: number) {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Twins share a rhythm: correlated patterns with some independent noise.
const cells = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = Math.floor(i / ROWS);
  const row = i % ROWS;
  const weekend = row === 0 || row === 6;
  const base = rand(i, 1);
  const burst = Math.sin(col / 3.1) > 0.1 ? 0.25 : -0.05;
  const you = base + burst - (weekend ? 0.25 : 0) > 0.55;
  const twin = (rand(i, 7) < 0.7 ? base : rand(i, 3)) + burst - (weekend ? 0.15 : 0) > 0.57;
  return { col, row, you, twin };
});

export default function HeroDiagram() {
  const W = COLS * (CELL + GAP) - GAP;
  const H = ROWS * (CELL + GAP) - GAP;
  const pos = (c: { col: number; row: number }) => ({ x: c.col * (CELL + GAP), y: c.row * (CELL + GAP) });
  const both = cells.filter((c) => c.you && c.twin).length;

  return (
    <figure className="rise w-full" style={{ animationDelay: "120ms" }}>
      <div className="flex items-baseline justify-between border-b border-text pb-1.5 font-mono text-[11px] text-muted">
        <span>fig. 1 · two contribution graphs, one print</span>
        <span className="hidden sm:inline">{both} shared days</span>
      </div>

      <div className="py-5">
        <svg viewBox={`-2 -2 ${W + 4} ${H + 4}`} className="h-auto w-full" aria-label="Your commits in blue overprinted with your twin's commits in pink">
          {/* empty grid */}
          {cells.map((c, i) => (
            <rect key={`e${i}`} {...pos(c)} width={CELL} height={CELL} fill="var(--paper-2)" />
          ))}
          {/* ink A: you */}
          <g>
            {cells.map((c, i) =>
              c.you ? (
                <rect key={`a${i}`} className="ink-in" style={{ animationDelay: `${c.col * 28}ms` }} {...pos(c)} width={CELL} height={CELL} fill="var(--blue)" />
              ) : null,
            )}
          </g>
          {/* ink B: your twin, printed second, slightly off-register */}
          <g style={{ mixBlendMode: "multiply" }} transform="translate(1.5 1)">
            {cells.map((c, i) =>
              c.twin ? (
                <rect key={`b${i}`} className="ink-in" style={{ animationDelay: `${500 + c.col * 28}ms` }} {...pos(c)} width={CELL} height={CELL} fill="var(--pink)" />
              ) : null,
            )}
          </g>
        </svg>
      </div>

      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-rule pt-2 text-xs text-muted">
        <Key color="var(--blue)">you</Key>
        <Key color="var(--pink)">your twin</Key>
        <span className="flex items-center gap-1.5">
          <span className="relative h-3 w-3">
            <span className="absolute inset-0 bg-blue" />
            <span className="absolute inset-0 bg-pink" style={{ mixBlendMode: "multiply" }} />
          </span>
          <b className="font-semibold text-text">both: that&apos;s the match</b>
        </span>
      </figcaption>
    </figure>
  );
}

function Key({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-3 w-3" style={{ background: color }} />
      {children}
    </span>
  );
}

// How it works, drawn as a git graph: your branch, your twin's branch, one merge.
const STEPS: { hash: string; text: string; who: "you" | "twin" | "merge" }[] = [
  { hash: "a1f3c2e", text: "Type any GitHub username", who: "you" },
  { hash: "9be04d1", text: "We read your repos and your last 100 commits", who: "you" },
  { hash: "77c1aa0", text: "We find your core repo and your weirdest side project", who: "you" },
  { hash: "HEAD", text: "Meet the developer who shares both", who: "merge" },
];
const ROW = 46;

export function CommitLog() {
  const h = STEPS.length * ROW;
  const y = (i: number) => i * ROW + ROW / 2;
  return (
    <section className="rise w-full" style={{ animationDelay: "220ms" }}>
      <div className="border-b border-text pb-1.5 font-mono text-[11px] text-muted">$ git log --graph how-it-works</div>
      <div className="relative mt-1 flex">
        <svg width="44" height={h} viewBox={`0 0 44 ${h}`} className="shrink-0" aria-hidden>
          <path className="draw" pathLength={1} d={`M12 ${y(0)} L12 ${y(3)}`} stroke="var(--blue)" strokeWidth="2.5" fill="none" />
          <path
            className="draw"
            pathLength={1}
            style={{ animationDelay: "0.4s" }}
            d={`M32 ${y(0) - 6} L32 ${y(2)} C32 ${y(3) - 10}, 12 ${y(3) - 18}, 12 ${y(3)}`}
            stroke="var(--pink)"
            strokeWidth="2.5"
            fill="none"
          />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx="12" cy={y(i)} r="5" fill="var(--paper)" stroke="var(--blue)" strokeWidth="2.5" />
          ))}
          {[0, 1, 2].map((i) => (
            <circle key={`t${i}`} cx="32" cy={y(i)} r="3.5" fill="var(--pink)" />
          ))}
          <rect x="5" y={y(3) - 7} width="14" height="14" fill="var(--blue)" />
          <rect x="8" y={y(3) - 4} width="14" height="14" fill="var(--pink)" style={{ mixBlendMode: "multiply" }} />
        </svg>
        <ol className="min-w-0 flex-1">
          {STEPS.map((s) => (
            <li key={s.hash} className="flex items-center gap-3 border-b border-dashed border-rule" style={{ height: ROW }}>
              <code className={`shrink-0 font-mono text-[11px] ${s.who === "merge" ? "font-bold text-pink" : "text-faint"}`}>{s.hash}</code>
              <span className={`truncate text-[15px] ${s.who === "merge" ? "font-bold" : ""}`}>{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
