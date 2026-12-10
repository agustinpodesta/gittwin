"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { DevProfile, Pairing, PairKind, RepoPick } from "@/lib/types";
import { CATEGORY_EMOJI, CATEGORY_LABEL } from "@/lib/types";
import { COPY } from "@/lib/copy";

const W = 405;
const H = 720;

const THEME: Record<PairKind, { c1: string; label: string }> = {
  room: { c1: "#1DB954", label: COPY.roomLabel },
  famous: { c1: "#FACC15", label: COPY.famousLabel },
  compare: { c1: "#22D3EE", label: COPY.compareLabel },
  nemesis: { c1: "#F43F5E", label: COPY.nemesisLabel },
};
const C2 = "#8B5CF6";
const LANG_COLORS = ["#8B5CF6", "#22D3EE", "#FACC15"];

function compact(n: number) {
  if (n < 1000) return String(n);
  const v = n / 1000;
  return `${v >= 100 || Number.isInteger(Math.round(v * 10) / 10) ? Math.round(v) : (Math.round(v * 10) / 10).toFixed(1)}k`;
}

function Avatar({ p, ring }: { p: DevProfile; ring: string }) {
  return (
    <div className="flex w-[96px] flex-col items-center">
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
      <div className="mt-1 w-full truncate text-center text-[11px] font-bold leading-[14px]">@{p.username}</div>
    </div>
  );
}

function Sticker({ text, rot, color }: { text: string; rot: number; color: string }) {
  return (
    <span
      className="inline-block max-w-[180px] truncate rounded-md border-2 border-black px-2 py-0.5 text-[10px] font-black uppercase leading-[14px] tracking-wide text-black shadow-[2px_2px_0_#000]"
      style={{ background: color, transform: `rotate(${rot}deg)` }}
    >
      ★ {text}
    </span>
  );
}

function metaLines(p: DevProfile) {
  const lines: string[] = [];
  if (p.location) lines.push(`📍 ${p.location}`);
  if (p.company) lines.push(`🏢 ${p.company}`);
  const year = new Date(p.github_created_at).getUTCFullYear();
  if (!Number.isNaN(year)) lines.push(`📅 Joined ${year} · ${Math.round(p.account_age_years)} yrs`);
  lines.push(`👥 ${compact(p.public_repos_count)} repo${p.public_repos_count === 1 ? "" : "s"} · ${compact(p.followers)} follower${p.followers === 1 ? "" : "s"}`);
  return lines;
}

function Meta({ p }: { p: DevProfile }) {
  return (
    <div className="min-w-0 flex-1 space-y-px">
      {metaLines(p).map((l) => (
        <div key={l} className="truncate text-[9.5px] font-medium leading-[12px] text-white/75">
          {l}
        </div>
      ))}
    </div>
  );
}

function LangBar({ p }: { p: DevProfile }) {
  return (
    <div>
      <div className="flex h-[5px] w-full overflow-hidden rounded-full bg-white/10">
        {p.top_languages.map((l, i) => (
          <div key={l.lang} style={{ width: `${l.pct}%`, background: LANG_COLORS[i % LANG_COLORS.length] }} />
        ))}
      </div>
      <div className="mt-[2px] truncate text-[9px] leading-[11px] text-white/60">
        <span className="font-bold text-white/80">@{p.username}</span>{" "}
        {p.top_languages.map((l) => `${l.lang} ${Math.round(l.pct)}`).join(" · ")}
      </div>
    </div>
  );
}

function Cell({ pick, match }: { pick: RepoPick; match: boolean }) {
  return (
    <div className="min-w-0 flex-1 rounded-lg bg-black/40 px-2 py-[3px]">
      <div className="truncate text-[10px] font-bold leading-[13px]">
        {CATEGORY_EMOJI[pick.category]} {CATEGORY_LABEL[pick.category]}
      </div>
      <div className={`truncate font-mono text-[10px] leading-[13px] ${match ? "text-white" : "text-white/60"}`}>{pick.name}</div>
    </div>
  );
}

function Row({
  icon, label, mine, theirs, line, match, hot, grad, c1,
}: {
  icon: string; label: string; mine: RepoPick; theirs: RepoPick; line: string;
  match: boolean; hot?: boolean; grad: string; c1: string;
}) {
  const inner = (
    <div className={`rounded-xl bg-[#111114] px-2 py-1.5 ${match ? "" : "border border-white/10"}`}>
      <div className="mb-1 flex h-[14px] items-center justify-between">
        <span className="text-[9px] font-black tracking-[0.2em] text-white/60">{icon} {label}</span>
        {match && (
          <span
            className={`rounded-full font-black leading-none text-black ${hot ? "animate-pulse px-2.5 py-[3px] text-[11px]" : "px-2 py-[2px] text-[9px]"}`}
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
      <div className="mt-1 line-clamp-2 text-[9.5px] italic leading-[12px] text-white/70">{line}</div>
    </div>
  );
  if (!match) return inner;
  return (
    <div
      className="rounded-[14px] p-[2px]"
      style={{
        background: hot ? "linear-gradient(135deg,#FDE047,#F472B6,#8B5CF6)" : grad,
        boxShadow: hot ? "0 0 22px rgba(253,224,71,0.45)" : `0 0 12px ${c1}66`,
      }}
    >
      {inner}
    </div>
  );
}

type Props = { me: DevProfile; pairing: Pairing; rarity?: { shared_outlier: number; pool_size: number } };

const TwinCard = forwardRef<HTMLDivElement, Props>(function TwinCard({ me, pairing }, ref) {
  const them = pairing.profile;
  const kind = pairing.kind;
  const { c1, label } = THEME[kind];
  const grad = `linear-gradient(135deg, ${c1}, ${C2})`;
  const gid = useId().replace(/:/g, "");
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const word = kind === "nemesis" ? "OPPOSITE" : kind === "compare" ? "MATCH" : "DEV TWIN";
  const sharedCat = me.core_repo.category;
  const chips =
    pairing.shared_subcategories.length > 0
      ? pairing.shared_subcategories
      : me.subcategories[0] && them.subcategories[0]
        ? [`${me.subcategories[0]} vs ${them.subcategories[0]}`]
        : [];

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[405px] overflow-hidden" style={{ aspectRatio: "9 / 16" }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${scale})` }}>
        <div
          ref={ref}
          className="kinetic-border relative rounded-[28px] p-[4px]"
          style={{ width: W, height: H, backgroundImage: `linear-gradient(90deg, ${c1}, ${C2}, ${c1}, ${C2})` }}
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[24px] bg-[#09090B] p-3 font-body [&>*]:shrink-0">
            <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full opacity-40 blur-3xl" style={{ background: c1 }} />
            <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full opacity-40 blur-3xl" style={{ background: C2 }} />

            {/* 1. header ~20px */}
            <div className="relative flex h-5 items-center justify-between">
              <span className="font-display text-sm font-bold tracking-tight">Git<span style={{ color: c1 }}>Twin</span></span>
              <span className="rounded-full px-2.5 py-0.5 text-[10px] font-black leading-[14px] tracking-widest text-black" style={{ background: grad }}>
                {label}
              </span>
            </div>

            {/* 2. avatars ~90px */}
            <div className="relative mt-1.5 flex items-start justify-between px-2">
              <Avatar p={me} ring={grad} />
              <svg viewBox="0 0 120 40" className="mt-4 h-8 w-[120px]" fill="none" aria-hidden>
                <defs>
                  <linearGradient id={`wg-${gid}`} x1="0" x2="1">
                    <stop offset="0" stopColor={c1} />
                    <stop offset="1" stopColor={C2} />
                  </linearGradient>
                </defs>
                <path d="M0 20 Q15 -2 30 20 T60 20 T90 20 T120 20" stroke={`url(#wg-${gid})`} strokeWidth="6" opacity="0.25" strokeLinecap="round" />
                <path className="wave-flow" d="M0 20 Q15 -2 30 20 T60 20 T90 20 T120 20" stroke={`url(#wg-${gid})`} strokeWidth="3" strokeLinecap="round" />
              </svg>
              <Avatar p={them} ring={grad} />
            </div>

            {/* 3. score + archetype ~76px */}
            <div className="relative mt-0.5 text-center">
              <div className="bg-clip-text font-display text-[60px] font-bold leading-[60px] tracking-tighter text-transparent" style={{ backgroundImage: grad }}>
                {pairing.score}%
              </div>
              <div className="mt-0.5 truncate font-display text-[10px] font-bold uppercase leading-[13px] tracking-[0.22em]">
                {word} · {pairing.archetype}
              </div>
            </div>

            {/* 4. headline ~40px */}
            <div className="relative mt-1.5 line-clamp-2 h-[36px] text-center font-display text-[14px] font-bold leading-[18px]">
              {pairing.headline}
            </div>

            {/* 5. metadata ~54px */}
            <div className="relative mt-1.5 flex gap-3 rounded-lg bg-white/[0.05] px-2 py-1">
              <Meta p={me} />
              <Meta p={them} />
            </div>

            {/* 6. shared domain ~34px */}
            <div className="relative mt-1.5 flex min-h-[22px] flex-wrap items-center gap-1 text-[10px] font-bold leading-[14px]">
              {pairing.same_core && <span className="mr-0.5">📂 {CATEGORY_EMOJI[sharedCat]} {CATEGORY_LABEL[sharedCat]}</span>}
              {!pairing.same_core && <span className="mr-0.5">📂</span>}
              {chips.slice(0, 3).map((c) => (
                <span key={c} className="max-w-[150px] truncate rounded-full bg-white/10 px-2 py-px text-[9px] font-semibold text-white/80">{c}</span>
              ))}
            </div>

            {/* 7. languages ~34px */}
            <div className="relative mt-1.5 space-y-1">
              <LangBar p={me} />
              <LangBar p={them} />
            </div>

            {/* 8-9. rows ~88px each */}
            <div className="relative mt-2 space-y-1.5">
              <Row icon="🎯" label={COPY.coreLabel} mine={me.core_repo} theirs={them.core_repo} line={pairing.core_line} match={pairing.same_core} grad={grad} c1={c1} />
              <Row icon="🃏" label={COPY.outlierLabel} mine={me.outlier_repo} theirs={them.outlier_repo} line={pairing.outlier_line} match={pairing.same_outlier} hot grad={grad} c1={c1} />
            </div>

            {/* 10. gift or contrasts ~52px */}
            {pairing.gift ? (
              <div className="relative mt-2 rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-1.5">
                <div className="text-[9px] font-black leading-[12px] tracking-[0.15em] text-white/60">{COPY.giftLabelFor(pairing.kind, pairing.profile.username)}</div>
                <div className="truncate font-mono text-[11px] font-bold leading-[14px]" style={{ color: c1 }}>
                  {pairing.gift.owner}/{pairing.gift.repo}
                </div>
                <div className="truncate text-[9.5px] leading-[12px] text-white/70">
                  ★ {compact(pairing.gift.stars)}
                  {pairing.gift.language ? ` · ${pairing.gift.language}` : ""} · {pairing.gift.reason}
                </div>
              </div>
            ) : (
              pairing.shared_traits.length > 0 && (
                <div className="relative mt-2 flex max-h-[44px] flex-wrap gap-1 overflow-hidden">
                  {pairing.shared_traits.slice(0, 4).map((t) => (
                    <span key={t} className="max-w-full truncate rounded-full border border-white/20 bg-white/[0.06] px-2 py-0.5 text-[9.5px] font-semibold leading-[13px]">
                      {t}
                    </span>
                  ))}
                </div>
              )
            )}

            {/* 11. rhythm ~18px */}
            <div className="relative mt-2 truncate text-[10px] font-semibold leading-[14px]">
              🦉 {pairing.rhythm_line}
              {me.rhythm_tz === "utc" && <span className="text-white/40"> (UTC)</span>}
            </div>

            {/* 12. stickers ~30px */}
            <div className="relative mt-auto flex items-end justify-between gap-2 pt-1">
              <Sticker text={me.vibe_persona} rot={-4} color={c1} />
              <Sticker text={them.vibe_persona} rot={4} color="#C4B5FD" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default TwinCard;
