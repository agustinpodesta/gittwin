"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Link2, RotateCcw, Share, Star, Users, X } from "lucide-react";
import { COPY } from "@/lib/copy";
import { kmApart, locate } from "@/lib/geo";
import { isWellKnown, type AnalyzeResponse, type Gift, type Pairing, type Side } from "@/lib/types";
import { sendPicture, snapshot } from "@/lib/share";
import { publishMatch, reachOf } from "@/lib/supabase";
import Cover from "./Cover";
import Globe, { type GlobeView } from "./Globe";
import JoinCard from "./JoinCard";
import JoinInvite from "./JoinInvite";
import { Logo } from "./TopBar";
import Riso from "./Riso";

// The reveal, one idea per slide:
// the world spins → who they are → what connected you → one thing from their library → your score
// → what you can do next. You turn every page yourself. Any slide with a share button becomes a 9:16 picture.
const SPIN_MS = 3000; // the search always gets its moment, even when the answer is instant
const S = COPY.story;
const tail = (full: string) => full.split("/").pop()!;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const mainPairing = (d: AnalyzeResponse): Pairing => d.compare ?? d.twin;

type Slide = "search" | "who" | "why" | "library" | "score" | "end";
type Props = { username: string; data: AnalyzeResponse | null; demo: boolean; startAtEnd?: boolean; onDone: () => void; onCancel: () => void };

export default function TwinStory({ username, data, demo, startAtEnd = false, onDone, onCancel }: Props) {
  const [at, setSlide] = useState<number | null>(startAtEnd ? null : 0); // null = the last slide, once we know it
  const [dir, setDir] = useState<1 | -1>(1);
  const [spun, setSpun] = useState(startAtEnd);
  const [pick, setPick] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const touchY = useRef<number | null>(null);
  const wheelAt = useRef(0);
  const pairing = data ? mainPairing(data) : null;
  const found = spun && !!data;
  const slides = useMemo<Slide[]>(
    () => pairing
      ? ["search", "who", ...(pairing.reasons.length ? ["why" as const] : []), ...(pairing.gifts.length ? ["library" as const] : []), "score", "end"]
      : ["search", "who", "why", "library", "score", "end"],
    [pairing],
  );
  const slide = at ?? (data ? slides.length - 1 : 0);
  const name = slides[slide];
  const me = useMemo(() => locate(data?.profile.location), [data]);
  const twin = useMemo(() => locate(pairing?.profile.location), [pairing]);
  const view: GlobeView = name === "search" ? (found ? "found" : "search") : name === "who" ? "low" : "gone";

  useEffect(() => {
    const t = setTimeout(() => setSpun(true), SPIN_MS);
    return () => clearTimeout(t);
  }, []);
  // Only for people who haven't joined. Asked for separately so it never slows the match down.
  const [reach, setReach] = useState(demo ? 3 : 0);
  const invite = !!data && !data.profile.joined;
  const who = data?.profile.username;
  useEffect(() => {
    if (demo || !invite || !who) return;
    let alive = true;
    void reachOf(who).then((n) => { if (alive) setReach(n); }).catch(() => {});
    return () => { alive = false; };
  }, [demo, invite, who]);
  const go = useCallback((d: 1 | -1) => {
    if (!found) return;
    setDir(d);
    setSlide(Math.min(slides.length - 1, Math.max(1, slide + d)));
  }, [found, slide, slides.length]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    root.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  // A swipe only turns the page when the slide itself has nothing left to scroll.
  const atEdge = (d: 1 | -1) => {
    const el = scroller.current;
    return !el || (d === 1 ? el.scrollTop + el.clientHeight >= el.scrollHeight - 4 : el.scrollTop <= 4);
  };
  const swipe = (dy: number) => {
    const d = dy > 0 ? 1 : -1;
    if (atEdge(d)) go(d);
  };
  // Skip goes to the last slide; from there the same button closes the story.
  const leave = () => (!data ? onCancel() : name === "end" ? onDone() : (setDir(1), setSpun(true), setSlide(slides.length - 1)));

  function onKey(e: React.KeyboardEvent) {
    const onControl = (e.target as HTMLElement).closest("a,button");
    if (e.key === "Escape") leave();
    else if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) || (!onControl && (e.key === " " || e.key === "Enter"))) { e.preventDefault(); go(1); }
    else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(-1); }
    else if (e.key === "Tab" && root.current) {
      // keep focus inside the story
      const f = [...root.current.querySelectorAll<HTMLElement>("a[href],button")];
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0]?.focus(); }
    }
  }

  const gift = pairing?.gifts[pick % (pairing.gifts.length || 1)];
  return (
    <div
      ref={root} role="dialog" aria-modal="true" aria-label={S.aria} tabIndex={-1} onKeyDown={onKey}
      onTouchStart={(e) => { touchY.current = e.touches[0].clientY; }}
      onTouchEnd={(e) => {
        const dy = touchY.current === null ? 0 : touchY.current - e.changedTouches[0].clientY;
        touchY.current = null;
        if (Math.abs(dy) > 60) swipe(dy);
      }}
      onWheel={(e) => {
        const now = Date.now();
        if (Math.abs(e.deltaY) < 24 || now - wheelAt.current < 1100) return;
        if (!atEdge(e.deltaY > 0 ? 1 : -1)) return;
        wheelAt.current = now;
        swipe(e.deltaY);
      }}
      className="story fixed inset-0 z-50 flex flex-col overflow-hidden outline-none"
    >
      <Globe view={view} me={me} twin={twin} />
      {pairing && name === "why" && <Backdrop pairing={pairing} />}

      <header className="relative z-10 mx-auto grid h-14 w-full max-w-[480px] shrink-0 grid-cols-[72px_1fr_72px] items-center px-5">
        <span>
          {found && slide > 1 && (
            <button type="button" onClick={() => go(-1)} aria-label={S.back} className="press -ml-2 p-2 text-text"><ArrowUp size={20} /></button>
          )}
        </span>
        <span className="flex justify-center"><Logo size={28} /></span>
        <button type="button" onClick={leave} className="press -mr-2 flex items-center justify-end gap-1 p-2 font-mono text-xs text-muted hover:text-text">
          {!data ? S.cancel : name === "end" ? S.close : S.skip} <X size={14} />
        </button>
      </header>
      <div aria-hidden className="absolute right-2 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5">
        {slides.map((s, i) => <span key={s} className={`w-1.5 transition-all duration-300 ${i === slide ? "h-6 bg-pink" : "h-1.5 bg-text/30"}`} />)}
      </div>

      <div ref={scroller} className="relative z-10 mx-auto flex min-h-0 w-full max-w-[480px] flex-1 flex-col no-bar overflow-y-auto overflow-x-hidden overscroll-contain px-6" aria-live="polite">
        <div key={name} className={`flex flex-1 flex-col ${dir === 1 ? "slide-next" : "slide-back"}`}>
          {name === "search" && <Search username={username} pairing={pairing} found={found} km={me && twin ? kmApart(me, twin) : null} />}
          {pairing && name === "who" && <Who pairing={pairing} />}
          {pairing && name === "why" && <Why pairing={pairing} myAvatar={avatarOf(data!.profile)} />}
          {pairing && gift && name === "library" && <Library key={gift.url} pairing={pairing} gift={gift} more={pairing.gifts.length > 1} onMore={() => setPick(pick + 1)} />}
          {pairing && name === "score" && <Score pairing={pairing} opposite={data!.nemesis.profile.username} guess={isGuess(data!)}>{invite && <JoinInvite reach={reach} demo={demo} />}</Score>}
          {data && name === "end" && <End data={data} demo={demo} onAgain={onDone} />}
        </div>
      </div>

      {name !== "end" && (
        <footer className="relative z-10 mx-auto flex h-[88px] w-full max-w-[480px] shrink-0 items-start gap-3 px-6 pt-2">
          {found && pairing && (slide === 0 ? (
            <button type="button" onClick={() => go(1)} className="ink-btn rise flex w-full items-center justify-center gap-2 px-4 py-3.5 text-base font-bold" style={{ animationDelay: "2000ms" }}>
              {pairing.kind === "compare" ? S.meetFriend : S.meet} <ArrowDown size={18} />
            </button>
          ) : (
            <>
              <button type="button" onClick={() => go(1)} className="press flex shrink-0 items-center justify-center gap-1.5 border-2 border-text bg-paper px-4 py-3 text-base font-bold hover:bg-blue-tint">
                {S.next} <ArrowDown size={18} />
              </button>
              {name === "library" && gift ? (
                <a href={gift.url} target="_blank" rel="noopener" className="ink-btn flex flex-1 items-center justify-center gap-2 px-3 py-3.5 text-base font-bold">
                  <Star size={18} /> {S.star}
                </a>
              ) : (
                <ShareButton key={name} file={`gittwin-${username}-${name}.png`}>
                  {pairing && name === "who" && <><Globe view="low" me={me} twin={twin} frozen /><Frame><Who pairing={pairing} /></Frame></>}
                  {pairing && name === "why" && <><Backdrop pairing={pairing} /><Frame><Why pairing={pairing} myAvatar={avatarOf(data!.profile)} /></Frame></>}
                  {pairing && name === "score" && <Frame><Score pairing={pairing} guess={isGuess(data!)} frozen /></Frame>}
                </ShareButton>
              )}
            </>
          ))}
        </footer>
      )}
    </div>
  );
}

const avatarOf = (p: { avatar_url: string | null; username: string }) => p.avatar_url ?? `https://github.com/${p.username}.png`;

// Same slide, fixed 9:16 frame, with our name where the buttons were.
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="h-7 shrink-0" />
      <div className="flex min-h-0 flex-1 flex-col px-6">{children}</div>
      <div className="flex h-[76px] shrink-0 items-start justify-center pt-2"><span className="flex h-[50px] items-center gap-2 border-2 border-text bg-paper pl-3 pr-4 text-[22px] font-extrabold tracking-[-0.04em]"><Logo size={34} /> GitTwin</span></div>
    </div>
  );
}

function ShareButton({ file, children }: { file: string; children: React.ReactNode }) {
  const [state, setState] = useState<"idle" | "making" | "ready" | "failed">("idle");
  const frame = useRef<HTMLDivElement>(null);
  const picture = useRef<Blob | null>(null);
  const [canShare] = useState(() => window.matchMedia("(pointer: coarse)").matches && !!navigator.canShare);

  useEffect(() => {
    if (state !== "making") return;
    let alive = true;
    void (async () => {
      try {
        picture.current = await snapshot(frame.current!);
        if (!alive) return;
        const r = await sendPicture(picture.current, file);
        if (alive) setState(r === "again" ? "ready" : "idle");
      } catch {
        if (alive) setState("failed");
      }
    })();
    return () => { alive = false; };
  }, [state, file]);

  async function tap() {
    if (!picture.current) return setState("making");
    setState((await sendPicture(picture.current, file)) === "again" ? "ready" : "idle");
  }
  return (
    <>
      <button type="button" onClick={tap} disabled={state === "making"} className="ink-btn flex flex-1 items-center justify-center gap-2 px-3 py-3.5 text-base font-bold">
        {state === "making" ? S.making : state === "failed" ? S.shareFailed : state === "ready" ? S.ready : <><Share size={18} /> {canShare ? S.share : S.save}</>}
      </button>
      {state === "making" && (
        <div aria-hidden className="pointer-events-none fixed left-0 top-0 -z-50 opacity-0">
          <div ref={frame} className="shot relative h-[720px] w-[405px] overflow-hidden">{children}</div>
        </div>
      )}
    </>
  );
}

const H = "text-[clamp(30px,min(10cqw,6.6cqh),52px)] font-extrabold leading-[0.95] tracking-[-0.045em]";
const NARROW = { fontStretch: "80%" } as const;

function Search({ username, pairing, found, km }: { username: string; pairing: Pairing | null; found: boolean; km: number | null }) {
  const [line, setLine] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setLine((l) => Math.min(l + 1, COPY.loading.length - 1)), 1100);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-auto pb-[6cqh] text-center">
      {found && pairing ? (
        <div className="rise" style={{ animationDelay: "1500ms" }}>
          <h2 className={H} style={NARROW}>{pairing.kind === "compare" ? S.foundFriend : S.found}</h2>
          <p className="mt-3 min-h-[3em] text-[17px] text-muted">
            {km === null ? (pairing.profile.location ? S.foundIn(pairing.profile.location) : S.foundSomewhere) : km < 60 ? S.foundNear : S.foundKm(km)}
          </p>
        </div>
      ) : (
        <>
          <h2 className={H} style={NARROW}>{S.searching}</h2>
          <p key={line} className="cursor rise mt-3 min-h-[3.9em] font-mono text-[13px] text-muted">{line === 0 ? S.reading(username) : COPY.loading[line]}</p>
        </>
      )}
    </div>
  );
}

// Facts first, face last: the photo flips over once you have a picture of them in your head.
function Who({ pairing }: { pairing: Pairing }) {
  const p = pairing.profile;
  const friend = pairing.kind === "compare";
  const facts = [
    p.rhythm_tz === "local" ? { k: S.fact.codes, v: S.partOfDay(p.peak_hour) } : null,
    { k: S.fact.since, v: new Date(p.github_created_at).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }) },
    p.top_languages[0] ? { k: S.fact.lang, v: p.top_languages[0].lang } : null,
    { k: S.fact.projects, v: p.public_repos_count.toLocaleString("en-US") },
  ].filter((f) => f !== null);
  return (
    <div className="pt-[2cqh] text-center">
      {/* centred with flex: auto margins get lost when the slide becomes a picture */}
      <div className="flex justify-center"><div className="flip relative h-[104px] w-[104px]">
        <span className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-pink" />
        <span className="flip-front absolute inset-0 flex items-center justify-center border-2 border-text bg-paper"><Logo size={76} /></span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarOf(p)} alt="" width={104} height={104} className="flip-back absolute inset-0 h-full w-full border-2 border-text bg-surface-2 object-cover" />
      </div></div>
      <p className="mt-5 text-[17px] text-muted">{friend ? S.whoFriend(p.username) : p.location ? S.whoIn : S.whoNowhere}</p>
      {p.location && <h2 className="mt-1 line-clamp-2 break-words text-[clamp(32px,9cqw,46px)] font-extrabold leading-[1] tracking-[-0.045em]" style={NARROW}>{p.location}</h2>}
      <dl className="mx-auto mt-6 grid max-w-[360px] grid-cols-2 gap-x-4 gap-y-5">
        {facts.map((f, i) => (
          <div key={f.k} className="rise" style={{ animationDelay: `${900 + i * 380}ms` }}>
            <dt className="text-sm text-muted">{f.k}</dt>
            <dd className="mt-0.5 text-[20px] font-extrabold leading-tight tracking-[-0.03em]">{f.v}</dd>
          </div>
        ))}
      </dl>
      {!friend && <div className="rise mt-7" style={{ animationDelay: "2700ms" }}>
        <a href={`https://github.com/${p.username}`} target="_blank" rel="noopener" className="inline-block max-w-full break-words border-2 border-text bg-paper px-3 py-1.5 text-[24px] font-extrabold leading-tight tracking-[-0.04em] hover:bg-pink-tint" style={NARROW}>
          {S.itsThem(p.username)}
        </a>
        {(p.joined || isWellKnown(p)) && <p className="mx-auto mt-2 w-fit bg-paper px-2 font-mono text-xs font-bold">{p.joined ? COPY.joinedBadge : COPY.wellKnown}</p>}
      </div>}
    </div>
  );
}

// The thing that connected you, printed huge behind the slide (Spotify plays the song here).
function Backdrop({ pairing }: { pairing: Pairing }) {
  const r = pairing.reasons[0];
  const mine = r.mine?.repo ? tail(r.mine.repo) : r.short;
  const theirs = r.theirs?.repo ? tail(r.theirs.repo) : r.short;
  return (
    <div aria-hidden className="backdrop pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -inset-x-10 -top-10 -rotate-6">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="drift whitespace-nowrap text-[clamp(72px,17cqh,150px)] font-extrabold leading-[0.88] tracking-[-0.06em]"
            style={{ fontStretch: "75%", color: i % 2 ? "var(--pink)" : "var(--blue)", opacity: i % 2 ? 0.26 : 0.15, animationDirection: i % 2 ? "alternate-reverse" : "alternate" }}>
            {Array(8).fill(i % 2 ? theirs : mine).join(" ")}
          </div>
        ))}
      </div>
    </div>
  );
}

function Quote({ side, who, avatar, ink, tint, delay }: { side: NonNullable<Side>; who: string; avatar: string; ink: string; tint: string; delay: number }) {
  const at = side.word ? side.quote.toLowerCase().indexOf(side.word.toLowerCase()) : -1;
  const from = side.repo ? tail(side.repo) : S.source[side.source as keyof typeof S.source] ?? "";
  return (
    <figure className="rise border-2 border-text bg-paper p-4" style={{ animationDelay: `${delay}ms`, boxShadow: `5px 5px 0 0 ${ink}` }}>
      <figcaption className="flex items-center gap-2 font-mono text-[12px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatar} alt="" width={24} height={24} className="h-6 w-6 border border-text bg-surface-2 object-cover" />
        <span className="shrink-0 font-bold">{who}</span>
        <span className="ml-auto truncate text-muted">{from}</span>
      </figcaption>
      <div className="mt-3 flex items-center gap-3.5">
      {side.repo && <span className="w-[84px] shrink-0"><Cover name={tail(side.repo)} image={side.image} ink={ink === "var(--blue)" ? "blue" : "pink"} size={256} /></span>}
      <blockquote className="min-w-0 break-words text-[17px] font-semibold leading-snug">
        “{at < 0 ? side.quote : (
          <>
            {side.quote.slice(0, at)}
            <mark className="px-0.5 text-text" style={{ background: tint }}>{side.quote.slice(at, at + side.word!.length)}</mark>
            {side.quote.slice(at + side.word!.length)}
          </>
        )}”
      </blockquote>
      </div>
    </figure>
  );
}

function Why({ pairing, myAvatar }: { pairing: Pairing; myAvatar: string }) {
  const [top, ...rest] = pairing.reasons;
  const p = pairing.profile;
  const mine = top.mine, theirs = top.theirs;
  return (
    <div className="my-auto pb-7 pt-4">
      <h2 className={`${H} text-center`} style={NARROW}><span className="box-decoration-clone bg-paper px-2">{top.title}</span></h2>
      <div className="mt-7 flex flex-col gap-5">
        {mine && <Quote side={mine} who={S.you} avatar={myAvatar} ink="var(--blue)" tint="var(--blue-tint)" delay={700} />}
        {theirs && <Quote side={theirs} who={`@${p.username}`} avatar={avatarOf(p)} ink="var(--pink)" tint="var(--pink-tint)" delay={1300} />}
      </div>
      {rest.length > 0 && (
        <p className="rise mt-7 text-center text-[17px] leading-relaxed" style={{ animationDelay: "2000ms" }}>
          <span className="box-decoration-clone bg-paper px-1.5 py-0.5">{S.also(rest.slice(0, 2).map((r) => r.title))}</span>
        </p>
      )}
    </div>
  );
}

function Library({ pairing, gift, more, onMore }: { pairing: Pairing; gift: Gift; more: boolean; onMore: () => void }) {
  const at = `@${pairing.profile.username}`;
  return (
    <div className="my-auto py-4 text-center">
      <h2 className={H} style={NARROW}>{pairing.kind === "compare" ? S.libraryFriend(at) : S.library}</h2>
      <div className="pop mx-auto mt-6 w-[min(66cqw,30cqh,290px)]" style={{ animationDelay: "300ms" }}><div style={{ boxShadow: "6px 6px 0 0 var(--ink)" }}><Cover name={gift.repo} image={gift.image} ink="blue" size={640} label /></div></div>
      <div className="rise mt-6" style={{ animationDelay: "700ms" }}>
        <p className="font-mono text-[12px] text-muted">{gift.source === "built" ? S.madeBy(at) : S.starredBy(at, gift.owner)}</p>
        {gift.description && <p className="mx-auto mt-2 line-clamp-3 max-w-[380px] text-[18px] font-bold leading-snug">{gift.description}</p>}
        <p className="mt-2 text-[15px] text-muted">{gift.reason} {S.mightLike}</p>
        {more && <button type="button" onClick={onMore} className="press mt-2 p-2 text-sm font-bold underline decoration-pink decoration-2 underline-offset-4 hover:text-blue">{S.another}</button>}
      </div>
    </div>
  );
}

const isGuess = (d: AnalyzeResponse) => d.profile.interests !== undefined && !d.profile.interests?.length;

function Score({ pairing, opposite, guess, frozen = false, children }: { pairing: Pairing; opposite?: string; guess: boolean; frozen?: boolean; children?: React.ReactNode }) {
  const [n, setN] = useState(() => (frozen || reduced() ? pairing.score : 0));
  useEffect(() => {
    if (frozen || reduced()) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - t0) / 1300);
      setN(Math.round(pairing.score * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(step);
      else if (!guess) void import("canvas-confetti").then((m) => m.default({ particleCount: 140, spread: 85, origin: { y: 0.45 }, colors: ["#2f4ad0", "#ff4fa3", "#1b2140", "#ffc627"], zIndex: 60 }));
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pairing.score, frozen, guess]);
  return (
    <div className="my-auto text-center">
      <p className="text-[17px] text-muted">{S.score(pairing.profile.username)}</p>
      <div className="mt-3 text-[clamp(120px,38cqw,190px)] font-extrabold leading-[0.85] tracking-[-0.06em] tabular-nums" style={{ fontStretch: "75%" }}>
        <span className="sr-only">{pairing.score}%</span>
        <span aria-hidden><Riso dx={8} dy={5}>{n}%</Riso></span>
      </div>
      <p className="mx-auto mt-7 max-w-[380px] text-[20px] font-bold leading-snug">{pairing.headline}</p>
      <p className="mx-auto mt-3 max-w-[340px] text-[15px] text-muted">{guess ? S.guess : S.scale}</p>
      {opposite && (
        <p className="rise mt-6 text-[15px] text-muted" style={{ animationDelay: "1800ms" }}>
          {S.opposite} <a href={`https://github.com/${opposite}`} target="_blank" rel="noopener" className="font-bold text-text underline decoration-pink decoration-2 underline-offset-4">@{opposite}</a>
        </p>
      )}
      {children}
    </div>
  );
}

// No recap: only what you can do next.
function End({ data, demo, onAgain }: { data: AnalyzeResponse; demo: boolean; onAgain: () => void }) {
  const [copied, setCopied] = useState<null | "link" | "invite">(null);
  const user = data.profile.username;
  async function copy(path: string, which: "link" | "invite") {
    try {
      await navigator.clipboard.writeText(`${location.origin}/${path}`);
    } catch {
      return;
    }
    publishMatch(data.match_id);
    setCopied(which);
    setTimeout(() => setCopied(null), 1800);
  }
  return (
    <div className="my-auto flex flex-col gap-4 pb-8 pt-2">
      <h2 className={`${H} mb-2 text-center`} style={NARROW}>{S.endTitle}</h2>
      <button type="button" onClick={() => copy(`?vs=${user}`, "invite")} className="ink-btn flex w-full items-center justify-center gap-2 px-4 py-3.5 text-base font-bold">
        {copied === "invite" ? <Check size={18} /> : <Users size={18} />} {copied === "invite" ? COPY.inviteCopied : COPY.inviteCta}
      </button>
      <button type="button" onClick={() => copy(`?u=${user}${data.compare ? `&vs=${data.compare.profile.username}` : ""}`, "link")} className="press flex w-full items-center justify-center gap-2 border-2 border-text bg-paper px-4 py-3 text-base font-bold hover:bg-blue-tint">
        {copied === "link" ? <Check size={18} /> : <Link2 size={18} />} {copied === "link" ? COPY.copied : COPY.copyLink}
      </button>
      <p className="text-center text-xs text-muted">{COPY.shareNote}</p>
      <JoinCard place="result" demo={demo} />
      <button type="button" onClick={onAgain} className="press mx-auto flex items-center gap-2 p-2 text-sm font-semibold text-muted hover:text-text">
        <RotateCcw size={14} /> {COPY.again}
      </button>
    </div>
  );
}
