"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import confetti from "canvas-confetti";
import { COPY } from "@/lib/copy";
import { analyzeGithub } from "@/lib/supabase";
import { getMock } from "@/lib/mock";
import type { AnalyzeResponse } from "@/lib/types";
import LiveTicker from "@/components/LiveTicker";
import ResultView from "@/components/ResultView";

const RANDOM = ["torvalds","gaearon","sindresorhus","antirez","levelsio","yyx990803","shadcn","rauchg","karpathy","leerob","t3dotgg","kentcdodds","wesbos","cassidoo","addyosmani","tj","mitchellh","geohot","ThePrimeagen","jessfraz","kelseyhightower","swyx","charliermarsh","Jarred-Sumner","pacocoursey","emilkowalski","Nutlope","hwchase17","simonw","steven-tey","dhh","mrdoob","sebmarkbage","tiangolo","ry","Rich-Harris"];

function clean(raw: string) {
  return raw
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^github\.com\//i, "")
    .replace(/^@/, "")
    .split(/[/?#\s]/)[0];
}

function friendly(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("not found")) return COPY.notFound;
  if (m.includes("rate")) return COPY.rateLimited;
  return "Something went wrong. Please try again.";
}

function Home() {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [line, setLine] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const started = useRef<string | null>(null);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setLine((l) => (l + 1) % COPY.loading.length), 1200);
    return () => clearInterval(t);
  }, [loading]);

  const vs = params.get("vs");
  const uParam = params.get("u");
  const isMock = params.get("mock") === "1";
  const inviteMode = !!vs && !uParam && !isMock && !result;

  const run = useCallback(
    async (raw: string, opts: { mock?: boolean; vs?: string | null } = {}) => {
      const u = clean(raw);
      if (!u) return;
      const friend = opts.vs ? clean(opts.vs) : "";
      if (friend && u.toLowerCase() === friend.toLowerCase()) {
        setError("That's the person who invited you 😄 — type your own username.");
        return;
      }
      setValue(u);
      setError(null);
      setResult(null);
      setLine(0);
      setLoading(true);
      try {
        const res = opts.mock ? getMock(friend || null) : await analyzeGithub(u, friend || undefined);
        setResult(res);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const first = res.compare ?? res.room_twin ?? res.famous_twin;
          if (first.same_outlier) {
            const colors = ["#FDE047", "#F472B6", "#8B5CF6", "#1DB954"];
            confetti({ particleCount: 220, spread: 110, origin: { y: 0.4 }, colors });
            setTimeout(() => confetti({ particleCount: 120, angle: 60, spread: 70, origin: { x: 0, y: 0.6 }, colors }), 250);
            setTimeout(() => confetti({ particleCount: 120, angle: 120, spread: 70, origin: { x: 1, y: 0.6 }, colors }), 250);
          } else {
            confetti({ particleCount: 120, spread: 80, origin: { y: 0.4 }, colors: ["#1DB954", "#8B5CF6", "#F43F5E"] });
          }
        }
        if (!opts.mock) {
          const q = `/?u=${encodeURIComponent(res.profile.username)}${friend ? `&vs=${encodeURIComponent(friend)}` : ""}`;
          router.replace(q, { scroll: false });
        }
      } catch (e) {
        setError(friendly(e instanceof Error ? e.message : String(e)));
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const key = isMock ? `mock|${vs ?? ""}` : uParam ? `${uParam}|${vs ?? ""}` : null;
    if (key && started.current !== key) {
      started.current = key;
      void run(isMock ? getMock().profile.username : uParam!, { mock: isMock, vs });
    }
  }, [isMock, uParam, vs, run]);

  function reset() {
    started.current = null;
    setResult(null);
    setError(null);
    setValue("");
    router.replace(vs && !uParam ? `/?vs=${encodeURIComponent(vs)}` : "/", { scroll: false });
  }

  function pick(u: string) {
    started.current = `${u}|`;
    void run(u);
  }

  function submit() {
    const u = clean(value);
    started.current = `${u}|${inviteMode ? vs : ""}`;
    void run(value, { vs: inviteMode ? vs : null });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <LiveTicker onPick={pick} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-4 py-10 sm:py-16">
        {result ? (
          <ResultView key={`${result.profile.username}|${result.compare?.profile.username ?? ""}`} data={result} onReset={reset} />
        ) : (
          <>
            {inviteMode ? (
              <div className="flex flex-col items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://github.com/${vs}.png?size=96`}
                  alt={vs!}
                  width={96}
                  height={96}
                  className="h-24 w-24 rounded-3xl border-2 border-lime bg-zinc-800 object-cover shadow-[0_0_30px_rgba(29,185,84,0.4)]"
                />
                <h1 className="mt-5 max-w-xl bg-gradient-to-r from-lime via-purple to-coral bg-clip-text text-center font-display text-3xl font-bold leading-[1.05] tracking-tighter text-transparent sm:text-5xl">
                  {COPY.inviteBanner(vs!)}
                </h1>
              </div>
            ) : (
              <>
                <h1 className="bg-gradient-to-r from-lime via-purple to-coral bg-clip-text text-center font-display text-5xl font-bold leading-[0.95] tracking-tighter text-transparent sm:text-7xl">
                  {COPY.headline}
                </h1>
                <p className="mt-5 max-w-xl text-center text-base text-white/70 sm:text-lg">{COPY.subhead}</p>
              </>
            )}

            <ol className="mt-6 grid w-full max-w-xl gap-1.5 text-xs text-white/60 sm:grid-cols-3 sm:gap-3">
              {COPY.howItWorks.map((s, i) => (
                <li key={s} className="flex items-start gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold text-white">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>

            <form
              className="mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={COPY.inputPlaceholder}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label={COPY.inputPlaceholder}
                className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/5 px-5 py-3.5 text-base outline-none placeholder:text-white/40 focus:border-lime"
              />
              <button
                type="submit"
                disabled={loading || !clean(value)}
                className="rounded-full bg-lime px-6 py-3.5 font-display text-base font-bold text-black transition hover:brightness-110 disabled:opacity-50"
              >
                {inviteMode ? COPY.inviteSubmit(vs!) : COPY.ctaPrimary}
              </button>
            </form>
            {!inviteMode && (
            <button
              type="button"
              disabled={loading}
              onClick={() => pick(RANDOM[Math.floor(Math.random() * RANDOM.length)])}
              className="mt-3 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:bg-white/10 disabled:opacity-50"
            >
              {COPY.ctaRandom}
            </button>
            )}

            {loading && (
              <p role="status" className="mt-8 animate-pulse text-center font-display text-lg text-lime">
                {COPY.loading[line]}
              </p>
            )}
            {error && (
              <p role="alert" className="mt-8 max-w-md rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-center text-sm text-coral">
                {error}
              </p>
            )}
          </>
        )}
      </main>
      <footer className="px-4 py-6 text-center text-[11px] text-white/40">{COPY.footer}</footer>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  );
}
