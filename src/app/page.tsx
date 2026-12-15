"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { COPY } from "@/lib/copy";
import { analyzeGithub } from "@/lib/supabase";
import { getMock } from "@/lib/mock";
import type { AnalyzeResponse } from "@/lib/types";
import TopBar, { Logo } from "@/components/TopBar";
import HeroDiagram from "@/components/HeroDiagram";
import RoomFeed, { useRoom } from "@/components/RoomFeed";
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
  if (m.includes("busy") || m.includes("rate") || m.includes("non-2xx") || m.includes("fetch") || m.includes("failed to send")) return BUSY;
  if (m.includes("doesn't look like") || m.includes("looks off") || m.includes("someone else")) return msg;
  return "Something went wrong. Please try again.";
}
const BUSY = "__busy__";

function Home() {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [line, setLine] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [retryIn, setRetryIn] = useState(0);
  const lastRun = useRef<{ raw: string; vs: string | null } | null>(null);
  const started = useRef<string | null>(null);
  const room = useRoom();
  const [picks, setPicks] = useState<string[]>([]);
  useEffect(() => {
    setPicks([...RANDOM].sort(() => Math.random() - 0.5).slice(0, 4));
  }, []);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setLine((l) => (l + 1) % COPY.loading.length), 1200);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => {
    if (retryIn <= 0) return;
    const t = setTimeout(() => setRetryIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [retryIn]);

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
      lastRun.current = { raw: u, vs: friend || null };
      setError(null);
      setResult(null);
      setLine(0);
      setLoading(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      try {
        const res = opts.mock ? getMock(friend || null) : await analyzeGithub(u, friend || undefined);
        setResult(res);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const confetti = (await import("canvas-confetti")).default;
          const first = res.compare ?? res.room_twin ?? res.famous_twin;
          if (first.same_outlier) {
            const colors = ["#10b981", "#f59e0b", "#121418", "#fb923c"];
            confetti({ particleCount: 220, spread: 110, origin: { y: 0.4 }, colors });
            setTimeout(() => confetti({ particleCount: 120, angle: 60, spread: 70, origin: { x: 0, y: 0.6 }, colors }), 250);
            setTimeout(() => confetti({ particleCount: 120, angle: 120, spread: 70, origin: { x: 1, y: 0.6 }, colors }), 250);
          } else {
            confetti({ particleCount: 120, spread: 80, origin: { y: 0.4 }, colors: ["#10b981", "#f59e0b", "#121418"] });
          }
        }
        if (!opts.mock) {
          const q = `/?u=${encodeURIComponent(res.profile.username)}${friend ? `&vs=${encodeURIComponent(friend)}` : ""}`;
          router.replace(q, { scroll: false });
        }
      } catch (e) {
        const f = friendly(e instanceof Error ? e.message : String(e));
        setError(f);
        if (f === BUSY) setRetryIn(20);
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
    <div className="flex min-h-dvh flex-col">
      <TopBar onHome={reset} />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-5 pb-16 pt-10 sm:pt-14">
        {result ? (
          <ResultView key={`${result.profile.username}|${result.compare?.profile.username ?? ""}`} data={result} onReset={reset} />
        ) : (
          <>
            {inviteMode ? (
              <div className="rise">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://github.com/${vs}.png?size=128`}
                  alt={vs!}
                  width={72}
                  height={72}
                  className="pop h-[72px] w-[72px] rounded-full border-4 border-surface bg-surface-2 object-cover shadow-lift"
                />
                <h1 className="mt-5 text-[clamp(34px,7vw,52px)] font-extrabold leading-[0.98] tracking-[-0.045em]">
                  <span className="font-serif font-medium text-accent">@{vs}</span> wants to know how alike you two code.
                </h1>
                <p className="mt-4 text-[17px] leading-relaxed text-muted">Type your GitHub username. You&apos;ll see your score side by side.</p>
              </div>
            ) : (
              <div className="rise">
                <h1 className="text-[clamp(44px,9vw,68px)] font-extrabold leading-[0.95] tracking-[-0.05em]">
                  {COPY.headlineLead} <span className="font-serif font-medium tracking-[-0.02em] text-accent">{COPY.headlineAccent}</span>
                </h1>
                <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-muted">
                  Spotify won&apos;t tell you who your Audio Twin is. GitTwin finds the developer who builds{" "}
                  <b className="font-semibold text-text">exactly like you</b>, and shows you who they are.
                </p>
              </div>
            )}

            <form
              className="rise mt-7 flex w-full items-center gap-2 rounded-2xl border border-line bg-surface p-1.5 pl-4 shadow-soft transition focus-within:border-accent focus-within:shadow-lift"
              style={{ animationDelay: "80ms" }}
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <span className="hidden font-mono text-sm text-faint sm:inline">github.com/</span>
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={COPY.inputPlaceholder}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label={COPY.inputPlaceholder}
                className="min-w-0 flex-1 bg-transparent py-2.5 font-mono text-base outline-none placeholder:text-faint sm:-ml-1.5"
              />
              <button
                type="submit"
                disabled={loading || !clean(value)}
                className="press shrink-0 rounded-xl bg-btn px-4 py-2.5 text-sm font-semibold text-btn-ink disabled:opacity-40 sm:px-5"
              >
                {loading ? (
                  "Matching…"
                ) : inviteMode ? (
                  <>
                    <span className="sm:hidden">Compare</span>
                    <span className="hidden sm:inline">{COPY.inviteSubmit(vs!)}</span>
                  </>
                ) : (
                  COPY.ctaPrimary
                )}
              </button>
            </form>

            {!inviteMode && picks.length > 0 && (
              <div className="rise mt-3 flex flex-wrap items-center gap-1.5" style={{ animationDelay: "140ms" }}>
                <span className="mr-1 text-xs text-faint">{COPY.ctaRandom}:</span>
                {picks.map((u) => (
                  <button
                    key={u}
                    type="button"
                    disabled={loading}
                    onClick={() => pick(u)}
                    className="press flex items-center gap-1.5 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 text-xs font-semibold hover:border-line-2 disabled:opacity-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://github.com/${u}.png?size=40`} alt="" width={20} height={20} className="h-5 w-5 rounded-full bg-surface-2" />
                    {u}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div role="status" className="rise mt-6 rounded-2xl border border-line bg-surface p-4 shadow-soft">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://github.com/${clean(value)}.png?size=80`} alt="" width={40} height={40} className="h-10 w-10 rounded-full bg-surface-2" />
                  <div className="min-w-0 flex-1">
                    <div key={line} className="rise truncate text-sm font-semibold">{COPY.loading[line]}</div>
                    <div className="skel mt-2 h-2 w-2/3 rounded-full" />
                  </div>
                </div>
              </div>
            )}
            {error === BUSY ? (
              <div role="alert" className="rise mt-6 rounded-2xl border border-line bg-surface p-4 shadow-soft">
                <div className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-warm" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{COPY.busyTitle}</div>
                    <p className="mt-1 text-sm text-muted">{COPY.busyBody}</p>
                    <button
                      type="button"
                      disabled={retryIn > 0 || loading}
                      onClick={() => lastRun.current && run(lastRun.current.raw, { vs: lastRun.current.vs })}
                      className="press mt-3 rounded-xl bg-btn px-4 py-2 text-sm font-semibold text-btn-ink disabled:opacity-40"
                    >
                      {COPY.busyRetry(retryIn)}
                    </button>
                  </div>
                </div>
              </div>
            ) : error ? (
              <p role="alert" className="rise mt-6 rounded-2xl border border-warm/30 bg-warm-soft px-4 py-3 text-sm font-medium text-warm">
                {error}
              </p>
            ) : null}

            {!loading && (
              <div className="mt-10 flex flex-col gap-10">
                {!inviteMode && <HeroDiagram />}
                <RoomFeed rows={room.rows} count={room.count} fresh={room.fresh} onPick={pick} />
              </div>
            )}
          </>
        )}
      </main>
      <footer className="mx-auto w-full max-w-[640px] px-5 pb-8 text-xs text-faint">
        <div className="flex items-center gap-2 border-t border-line pt-5">
          <Logo size={16} />
          <span>{COPY.footer}</span>
        </div>
        <div className="mt-1 pl-6 font-mono text-[11px]">{COPY.footerStack}</div>
      </footer>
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
