"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { COPY } from "@/lib/copy";
import { clearSignInError, joinAvailable, membership, signInWithGithub, supabase, takeIntent, type Member } from "@/lib/supabase";

const J = COPY.join;
type State = "hidden" | "out" | "in" | "joined" | "left";

// Joining is a separate, explicit choice: searching never adds anyone to the pool.
// place "privacy" also works for people who never joined and want to be removed.
export default function JoinCard({ place, demo = false }: { place: "result" | "privacy"; demo?: boolean }) {
  const [state, setState] = useState<State>("hidden");
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = useCallback(async (action: "join" | "leave" | "me"): Promise<Member | null> => {
    setBusy(true);
    setError(null);
    try {
      const m = await membership(action);
      setWho(m.username);
      if (action === "leave") await supabase.auth.signOut({ scope: "local" });
      setState(action === "leave" ? "left" : m.joined ? "joined" : "in");
      return m;
    } catch {
      setError(J.error);
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      if (demo) return setState("out");
      if (!(await joinAvailable()) || !alive) return;
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      const intent = takeIntent();
      if (!data.session) {
        // Came back from GitHub without being signed in: say so instead of showing the button again.
        if (intent) setError(J.signInError);
        clearSignInError();
        return setState("out");
      }
      setState("in");
      if (intent === "leave") {
        await act("me");
        if (alive) setConfirming(true);
      } else await act(intent === "join" ? "join" : "me");
    })();
    return () => { alive = false; };
  }, [act, demo]);

  async function start(action: "join" | "leave") {
    if (demo) return setState("joined");
    if (state === "in" && action === "join") return void act("join");
    setBusy(true);
    setError(null);
    try {
      await signInWithGithub(action);
    } catch {
      setError(J.error);
      setBusy(false);
    }
  }

  if (state === "hidden") return place === "privacy" ? <p className="mt-3">{J.unavailable}</p> : null;
  const name = who || "you";
  return (
    <section aria-live="polite" className="w-full border-2 border-text bg-paper p-4" style={{ boxShadow: "5px 5px 0 0 var(--pink)" }}>
      {state === "left" ? (
        <p className="font-bold">{J.left(name)}</p>
      ) : state === "joined" ? (
        <>
          <h3 className="flex items-center gap-2 text-[20px] font-extrabold leading-tight tracking-[-0.03em]"><Check size={20} className="shrink-0 text-blue" /> {J.joinedTitle}</h3>
          <p className="mt-1.5 text-sm text-muted">{J.joinedBody(name)}</p>
        </>
      ) : (
        <>
          <h3 className="text-[22px] font-extrabold leading-[1.05] tracking-[-0.035em]" style={{ fontStretch: "85%" }}>{J.title}</h3>
          <p className="mt-2 text-sm text-muted">{J.body}</p>
          <button type="button" disabled={busy} onClick={() => start("join")} className="ink-btn mt-4 w-full px-4 py-3 text-[15px] font-bold">
            {busy ? J.wait : state === "in" && who ? J.joinAs(who) : J.cta}
          </button>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {J.terms} <Link href="/privacy" className="font-bold text-text underline decoration-pink decoration-2 underline-offset-2">{J.termsLink}</Link>
          </p>
        </>
      )}
      {(state === "joined" || (place === "privacy" && state !== "left")) && !demo && (
        <div className="mt-4 border-t border-rule pt-3 text-sm">
          {confirming ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span>{J.sure(name)}</span>
              <button type="button" disabled={busy} onClick={() => act("leave")} className="press border-2 border-text px-3 py-1.5 font-bold hover:bg-pink-tint">{busy ? J.wait : J.yesRemove}</button>
              <button type="button" onClick={() => setConfirming(false)} className="press font-semibold text-muted hover:text-text">{J.keep}</button>
            </div>
          ) : (
            <button type="button" disabled={busy} onClick={() => (state === "out" ? start("leave") : setConfirming(true))} className="press font-semibold text-muted underline underline-offset-4 hover:text-text">
              {state === "out" ? J.removeSignIn : J.remove}
            </button>
          )}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-semibold">{error}</p>}
    </section>
  );
}
