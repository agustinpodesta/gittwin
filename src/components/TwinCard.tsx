"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import type { AnalyzeResponse, DevProfile } from "@/lib/types";
import { COPY } from "@/lib/copy";

type Mode = "twin" | "nemesis";

const r = (n: number) => Math.round(n);

function Avatar({ p, ring }: { p: DevProfile; ring: string }) {
  return (
    <div className="flex w-[92px] flex-col items-center">
      <div className="rounded-2xl p-[3px]" style={{ background: ring }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          crossOrigin="anonymous"
          src={p.avatar_url ?? `https://github.com/${p.username}.png`}
          alt={p.username}
          width={80}
          height={80}
          className="block h-20 w-20 rounded-[13px] bg-zinc-800 object-cover"
        />
      </div>
      <div className="mt-1.5 w-full truncate text-center text-[11px] font-bold">@{p.username}</div>
    </div>
  );
}

function Sticker({ text, rot, color }: { text: string; rot: number; color: string }) {
  return (
    <span
      className="inline-block max-w-[170px] truncate rounded-md border-2 border-black px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-black shadow-[2px_2px_0_#000]"
      style={{ background: color, transform: `rotate(${rot}deg)` }}
    >
      ★ {text}
    </span>
  );
}

const TwinCard = forwardRef<HTMLDivElement, { data: AnalyzeResponse; mode: Mode }>(function TwinCard(
  { data, mode },
  ref,
) {
  const a = data.profile;
  const pairing = mode === "twin" ? data.twin : data.nemesis;
  const b = pairing.profile;
  const twin = mode === "twin";
  const c1 = twin ? "#1DB954" : "#F43F5E";
  const c2 = "#8B5CF6";
  const grad = `linear-gradient(135deg, ${c1}, ${c2})`;
  const overlap = Math.max(0, Math.min(100, pairing.stack_overlap));
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / 400)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[400px] overflow-hidden" style={{ aspectRatio: "2 / 3" }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: 400, height: 600, transform: `scale(${scale})` }}>
        <div
          ref={ref}
          className="kinetic-border relative h-[600px] w-[400px] rounded-[28px] p-[4px]"
          style={{ backgroundImage: `linear-gradient(90deg, ${c1}, ${c2}, ${c1}, ${c2})` }}
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[24px] bg-[#09090B] p-4 font-body">
            <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full opacity-40 blur-3xl" style={{ background: c1 }} />
            <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full opacity-40 blur-3xl" style={{ background: c2 }} />

            <div className="relative flex items-center justify-between">
              <span className="font-display text-sm font-bold tracking-tight">Git<span style={{ color: c1 }}>Twin</span></span>
              <span className="rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-widest text-black" style={{ background: grad }}>
                {twin ? COPY.twinLabel : COPY.nemesisLabel}
              </span>
            </div>

            <div className="relative mt-3 flex items-start justify-between">
              <Avatar p={a} ring={grad} />
              <svg viewBox="0 0 120 40" className="mt-5 h-10 w-[120px]" fill="none" aria-hidden>
                <defs>
                  <linearGradient id={`wg-${mode}`} x1="0" x2="1">
                    <stop offset="0" stopColor={c1} />
                    <stop offset="1" stopColor={c2} />
                  </linearGradient>
                </defs>
                <path d="M0 20 Q15 -2 30 20 T60 20 T90 20 T120 20" stroke={`url(#wg-${mode})`} strokeWidth="6" opacity="0.25" strokeLinecap="round" />
                <path className="wave-flow" d="M0 20 Q15 -2 30 20 T60 20 T90 20 T120 20" stroke={`url(#wg-${mode})`} strokeWidth="3" strokeLinecap="round" />
              </svg>
              <Avatar p={b} ring={grad} />
            </div>

            <div className="relative mt-1 text-center leading-none">
              <div
                className="bg-clip-text font-display text-[80px] font-bold tracking-tighter text-transparent"
                style={{ backgroundImage: grad }}
              >
                {pairing.score}%
              </div>
              <div className="-mt-1 font-display text-sm font-bold tracking-[0.3em]">{twin ? "DEV TWIN" : "OPPOSITE"}</div>
            </div>

            <div className="relative mt-3 space-y-1.5 text-[11px] font-semibold">
              <Pill>📍 {a.location} × {b.location}</Pill>
              <Pill>
                🎂 {r(a.account_age_years)} yrs · {a.zodiac_sign} vs {r(b.account_age_years)} yrs · {b.zodiac_sign}
              </Pill>
              <Pill>🦉 {a.coding_chronotype} vs {b.coding_chronotype} <span className="text-white/40">(UTC)</span></Pill>
              <div className="rounded-xl bg-white/[0.07] px-2.5 py-1.5">
                <div className="flex items-center justify-between">
                  <span>💻 Stack overlap</span>
                  <span style={{ color: c1 }}>{r(overlap)}%</span>
                </div>
                <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-white/10">
                  <div style={{ width: `${overlap}%`, background: grad }} />
                </div>
                <div className="mt-1 flex justify-between gap-2 text-[9px] font-bold text-white/70">
                  <Chips p={a} />
                  <Chips p={b} right />
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.07] px-2.5 py-1.5 italic leading-snug">💬 “{pairing.icebreaker}”</div>
            </div>

            <div className="relative mt-2 flex flex-wrap gap-1">
              {pairing.shared_traits.slice(0, 4).map((t) => (
                <span key={t} className="rounded-full border border-white/20 px-2 py-0.5 text-[9px] font-bold">
                  • {t}
                </span>
              ))}
            </div>

            <div className="relative mt-auto flex items-end justify-between pt-2">
              <Sticker text={a.vibe_badge} rot={-4} color={c1} />
              <span className="text-[9px] font-bold uppercase tracking-widest text-white/40">gittwin · find yours</span>
              <Sticker text={b.vibe_badge} rot={4} color="#C4B5FD" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

function Pill({ children }: { children: React.ReactNode }) {
  return <div className="truncate rounded-xl bg-white/[0.07] px-2.5 py-1.5">{children}</div>;
}

function Chips({ p, right }: { p: DevProfile; right?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-wrap gap-0.5 ${right ? "justify-end" : ""}`}>
      {p.top_languages.slice(0, 3).map((l) => (
        <span key={l.lang} className="rounded bg-white/10 px-1 py-px">{l.lang}</span>
      ))}
    </div>
  );
}

export default TwinCard;
