"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { COPY } from "@/lib/copy";
import { analyzeGithub, hasIntent } from "@/lib/supabase";
import { getMock } from "@/lib/mock";
import type { AnalyzeResponse } from "@/lib/types";
import TopBar, { Logo } from "@/components/TopBar";
import HeroDiagram, { CommitLog } from "@/components/HeroDiagram";
import Riso from "@/components/Riso";
import RoomFeed, { useRoom } from "@/components/RoomFeed";
import TwinStory from "@/components/TwinStory";

const RANDOM = ["torvalds","gaearon","sindresorhus","antirez","levelsio","yyx990803","shadcn","rauchg","karpathy","leerob","t3dotgg","kentcdodds","wesbos","cassidoo","addyosmani","tj","mitchellh","geohot","ThePrimeagen","jessfraz","kelseyhightower","swyxio","charliermarsh","Jarred-Sumner","pacocoursey","emilkowalski","Nutlope","hwchase17","simonw","steven-tey","dhh","mrdoob","sebmarkbage","tiangolo","ry","Rich-Harris"];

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
  if (m.includes("asked not to be") || m.includes("doesn't look like") || m.includes("looks off") || m.includes("someone else")) return msg;
  return "Something went wrong. Please try again.";
}
const BUSY = "__busy__";

function Home() {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [story, setStory] = useState<null | "live" | "end">(null);
  const [retryIn, setRetryIn] = useState(0);
  const lastRun = useRef<{ raw: string; vs: string | null } | null>(null);
  const started = useRef<string | null>(null);
  const runId = useRef(0);
  const room = useRoom();
  const [picks, setPicks] = useState<string[]>([]);
  useEffect(() => {
    setPicks([...RANDOM].sort(() => Math.random() - 0.5).slice(0, 4));
  }, []);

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
      setLoading(true);
      setStory(hasIntent() ? "end" : "live"); // back from GitHub sign-in: straight to the join card
      const id = ++runId.current;
      window.scrollTo({ top: 0, behavior: "smooth" });
      try {
        const res = opts.mock ? getMock(friend || null) : await analyzeGithub(u, friend || undefined);
        if (id !== runId.current) return; // cancelled, or a newer search took over
        setResult(res);
        if (!opts.mock) {
          const q = `/?u=${encodeURIComponent(res.profile.username)}${friend ? `&vs=${encodeURIComponent(friend)}` : ""}`;
          started.current = `${res.profile.username}|${friend}`.toLowerCase(); // our own redirect must not search again
          router.replace(q, { scroll: false });
        }
      } catch (e) {
        if (id !== runId.current) return;
        setStory(null);
        const f = friendly(e instanceof Error ? e.message : String(e));
        setError(f);
        if (f === BUSY) setRetryIn(20);
      } finally {
        if (id === runId.current) setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const key = isMock ? `mock|${vs ?? ""}` : uParam ? `${uParam}|${vs ?? ""}`.toLowerCase() : null;
    if (key && started.current !== key) {
      started.current = key;
      void run(isMock ? getMock().profile.username : uParam!, { mock: isMock, vs });
    }
  }, [isMock, uParam, vs, run]);

  function cancel() {
    runId.current++;
    setLoading(false);
    setStory(null);
  }

  function reset() {
    setStory(null);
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
    <>
      {story && <TwinStory username={value} data={result} demo={isMock} startAtEnd={story === "end"} onDone={reset} onCancel={cancel} />}
      <div inert={!!story} className="flex min-h-dvh flex-col">
      <TopBar onHome={reset} count={room.count} />
      <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col px-5 pb-16 pt-8 sm:pt-12">
          <>
            {inviteMode ? (
              <div className="rise">
                <div className="flex items-center gap-3 font-mono text-xs text-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://github.com/${vs}.png?size=96`} alt="" width={40} height={40} className="pop h-10 w-10 border-2 border-text bg-surface-2 object-cover" />
                  <span>an invite from @{vs}</span>
                </div>
                <h1 className="mt-5 text-[clamp(38px,8vw,64px)] font-extrabold leading-[0.92] tracking-[-0.045em]" style={{ fontStretch: "82%" }}>
                  How alike do you and <Riso animate>@{vs}</Riso> code?
                </h1>
                <p className="mt-4 max-w-[520px] text-[17px] leading-relaxed text-muted">Type your GitHub username. You&apos;ll get one score and a card you can both share.</p>
              </div>
            ) : (
              <div className="rise">
                <p className="font-mono text-xs text-muted">Spotify Audio Twin, for your GitHub</p>
                <h1 className="mt-3 text-[clamp(52px,12vw,104px)] font-extrabold leading-[0.86] tracking-[-0.05em]" style={{ fontStretch: "75%" }}>
                  {COPY.headlineLead}{" "}
                  <Riso animate dx={5} dy={3}>
                    {COPY.headlineAccent}
                  </Riso>
                </h1>
                <p className="mt-6 max-w-[540px] text-[18px] leading-relaxed text-muted">
                  Spotify won&apos;t tell you who your Audio Twin is. GitTwin finds the developer who builds{" "}
                  <span className="bg-pink-tint px-0.5 text-text">exactly like you</span>, and shows you who they are.
                </p>
              </div>
            )}

            <form
              className="rise mt-8 flex w-full items-stretch gap-3"
              style={{ animationDelay: "80ms" }}
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label className="flex min-w-0 flex-1 items-center border-2 border-text bg-paper px-3 focus-within:border-blue">
                <span className="hidden font-mono text-sm text-faint sm:inline">github.com/</span>
                <input
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={COPY.inputPlaceholder}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label={COPY.inputPlaceholder}
                  className="min-w-0 flex-1 bg-transparent py-3 font-mono text-base outline-none placeholder:text-faint"
                />
              </label>
              <button type="submit" disabled={loading || !clean(value)} className="ink-btn shrink-0 px-4 text-[15px] font-bold sm:px-6">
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
              <p className="rise mt-3 font-mono text-xs text-muted" style={{ animationDelay: "140ms" }}>
                or try{" "}
                {picks.map((u, i) => (
                  <span key={u}>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => pick(u)}
                      className="press text-text underline decoration-pink decoration-2 underline-offset-4 hover:text-blue disabled:opacity-50"
                    >
                      @{u}
                    </button>
                    {i < picks.length - 1 ? ", " : ""}
                  </span>
                ))}
              </p>
            )}

            {error === BUSY ? (
              <div role="alert" className="rise mt-6 border-2 border-text p-4">
                <div className="font-bold">{COPY.busyTitle}</div>
                <p className="mt-1 text-sm text-muted">{COPY.busyBody}</p>
                <button
                  type="button"
                  disabled={retryIn > 0 || loading}
                  onClick={() => lastRun.current && run(lastRun.current.raw, { vs: lastRun.current.vs })}
                  className="ink-btn mt-3 px-4 py-2 text-sm font-bold"
                >
                  {COPY.busyRetry(retryIn)}
                </button>
              </div>
            ) : error ? (
              <p role="alert" className="rise mt-6 border-l-4 border-pink bg-pink-tint px-4 py-3 text-sm font-medium text-text">
                {error}
                {error.includes("asked not to be") && (
                  <span className="mt-1 block">
                    {COPY.comeBack} <Link href="/privacy#join" className="font-bold underline decoration-pink decoration-2 underline-offset-2">{COPY.comeBackLink}</Link>
                  </span>
                )}
              </p>
            ) : null}

            {!loading && (
              <div className="mt-14 flex flex-col gap-14">
                {!inviteMode && <HeroDiagram />}
                {!inviteMode && <CommitLog />}
                <RoomFeed rows={room.rows} count={room.count} fresh={room.fresh} onPick={pick} />
              </div>
            )}
          </>
      </main>
      <footer className="mx-auto w-full max-w-[680px] px-5 pb-8 font-mono text-[11px] text-faint">
        <div className="border-t border-text pt-4">
          <div className="flex items-center gap-2 text-muted">
            <Logo size={18} />
            <span>{COPY.footer}</span>
          </div>
          <div className="mt-1">{COPY.notGithub}</div>
          <div className="mt-1">{COPY.footerStack} · <Link href="/privacy" className="text-text underline underline-offset-2">{COPY.privacyLink}</Link></div>
        </div>
      </footer>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  );
}
