"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import type { AnalyzeResponse, DevProfile, RepoPick } from "@/lib/types";
import { CATEGORY_EMOJI, CATEGORY_LABEL } from "@/lib/types";
import { COPY } from "@/lib/copy";

type Mode = "twin" | "nemesis";

const r = (n: number) => Math.round(n);

function Avatar({ p, ring }: { p: DevProfile; ring: string }) {
  return (
    <div className="flex w-[84px] flex-col items-center">
      <div className="rounded-2xl p-[3px]" style={{ background: ring }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          crossOrigin="anonymous"
          src={p.avatar_url ?? `https://github.com/${p.username}.png`}
          alt={p.username}
          width={64}
          height={64}
          className="block h-16 w-16 rounded-[13px] bg-zinc-800 object-cover"
        />
      </div>
      <div className="mt-1 w-full truncate text-center text-[11px] font-bold">@{p.username}</div>
    </div>
  );
}

function Sticker({ text, rot, color }: { text: string; rot: number; color: string }) {
  return (
    <span
      className="inline-block max-w-[176px] truncate rounded-md border-2 border-black px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-black shadow-[2px_2px_0_#000]"
      style={{ background: color, transform: `rotate(${rot}deg)` }}
    >
      ★ {text}
    </span>
  );
}

function Cell({ pick, match }: { pick: RepoPick; match: boolean }) {
  return (
    <div className="min-w-0 flex-1 rounded-lg bg-black/40 px-2 py-1">
      <div className="truncate text-[10px] font-bold leading-tight">
        {CATEGORY_EMOJI[pick.category]} {CATEGORY_LABEL[pick.category]}
      </div>
      <div className={`truncate font-mono text-[10px] leading-tight ${match ? "text-white" : "text-white/60"}`}>{pick.name}</div>
    </div>
  );
}

function Row({
  label, mine, theirs, match, hot, grad, c1,
}: { label: string; mine: RepoPick; theirs: RepoPick; match: boolean; hot?: boolean; grad: string; c1: string }) {
  const inner = (
    <div className={`rounded-xl bg-[#111114] px-2 py-1.5 ${match ? "" : "border border-white/10"}`}>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[9px] font-black tracking-[0.2em] text-white/60">{label}</span>
        {match && (
          <span
            className={`rounded-full font-black text-black ${hot ? "px-2.5 py-0.5 text-[11px] animate-pulse" : "px-2 py-px text-[9px]"}`}
            style={{ background: hot ? "#FDE047" : c1, boxShadow: hot ? "0 0 14px #FDE047" : undefined }}
          >
            MATCH ✓
          </span>
        )}
      </div>
      <div className="flex gap-1.5">
        <Cell pick={mine} match={match} />
        <Cell pick={theirs} match={match} />
      </div>
    </div>
  );
  if (!match) return inner;
  return (
    <div
      className="rounded-[14px] p-[2px]"
      style={{ background: hot ? "linear-gradient(135deg,#FDE047,#F472B6,#8B5CF6)" : grad, boxShadow: hot ? "0 0 22px rgba(253,224,71,0.45)" : `0 0 12px ${c1}66` }}
    >
      {inner}
    </div>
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
    <div ref={wrap} className="relative mx-auto w-full max-w-[400px] overflow-hidden" style={{ aspectRatio: "5 / 8" }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: 400, height: 640, transform: `scale(${scale})` }}>
        <div
          ref={ref}
          className="kinetic-border relative h-[640px] w-[400px] rounded-[28px] p-[4px]"
          style={{ backgroundImage: `linear-gradient(90deg, ${c1}, ${c2}, ${c1}, ${c2})` }}
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden [&>*]:shrink-0 rounded-[24px] bg-[#09090B] p-4 font-body">
            <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full opacity-40 blur-3xl" style={{ background: c1 }} />
            <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full opacity-40 blur-3xl" style={{ background: c2 }} />

            <div className="relative flex items-center justify-between">
              <span className="font-display text-sm font-bold tracking-tight">Git<span style={{ color: c1 }}>Twin</span></span>
              <span className="rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-widest text-black" style={{ background: grad }}>
                {twin ? COPY.twinLabel : COPY.nemesisLabel}
              </span>
            </div>

            <div className="relative mt-2 flex items-start justify-between">
              <Avatar p={a} ring={grad} />
              <svg viewBox="0 0 120 40" className="mt-3 h-8 w-[120px]" fill="none" aria-hidden>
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
                className="bg-clip-text font-display text-[64px] font-bold leading-[1] tracking-tighter text-transparent"
                style={{ backgroundImage: grad }}
              >
                {pairing.score}%
              </div>
              <div className="font-display text-xs font-bold tracking-[0.3em]">{twin ? "DEV TWIN" : "OPPOSITE"}</div>
            </div>

            <div className="relative mt-2 line-clamp-2 shrink-0 pb-0.5 text-center font-display text-[15px] font-bold leading-[1.3]">
              {pairing.headline}
            </div>

            <div className="relative mt-2.5 space-y-2">
              <Row label={COPY.coreLabel} mine={a.core_repo} theirs={b.core_repo} match={pairing.same_core} grad={grad} c1={c1} />
              <Row label={COPY.outlierLabel} mine={a.outlier_repo} theirs={b.outlier_repo} match={pairing.same_outlier} hot grad={grad} c1={c1} />
            </div>

            <div className="relative mt-2.5 space-y-1 text-[10px] font-semibold">
              <Pill>📍 {a.location} × {b.location}</Pill>
              <Pill>
                🎂 {r(a.account_age_years)}y · {a.zodiac_sign} vs {r(b.account_age_years)}y · {b.zodiac_sign}
              </Pill>
              <Pill>🦉 {a.coding_chronotype} vs {b.coding_chronotype} <span className="text-white/40">(UTC)</span></Pill>
            </div>

            <div className="relative mt-1.5 line-clamp-2 rounded-xl bg-white/[0.07] px-2.5 py-1 text-[10px] italic leading-snug">💬 “{pairing.icebreaker}”</div>

            <div className="relative mt-auto flex items-end justify-between gap-2 pt-2">
              <Sticker text={a.vibe_persona} rot={-4} color={c1} />
              <Sticker text={b.vibe_persona} rot={4} color="#C4B5FD" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

function Pill({ children }: { children: React.ReactNode }) {
  return <div className="truncate rounded-lg bg-white/[0.07] px-2.5 py-1">{children}</div>;
}

export default TwinCard;
