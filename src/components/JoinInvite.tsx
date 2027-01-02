"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { COPY } from "@/lib/copy";
import { joinAvailable, signInWithGithub } from "@/lib/supabase";

const J = COPY.join;

// The short invitation under the score, while people are most curious. Signing in brings them back
// to the full card on the last slide, which finishes the join. Never part of the shared picture.
export default function JoinInvite({ reach, demo }: { reach: number; demo: boolean }) {
  const [show, setShow] = useState(demo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (demo) return;
    let alive = true;
    void joinAvailable().then((ok) => { if (alive) setShow(ok); });
    return () => { alive = false; };
  }, [demo]);

  async function join() {
    if (demo) return;
    setBusy(true);
    setError(false);
    try {
      await signInWithGithub("join");
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  if (!show) return null;
  return (
    <section className="rise mb-4 mt-8 border-2 border-text bg-paper p-4 text-left" style={{ boxShadow: "5px 5px 0 0 var(--pink)", animationDelay: "2200ms" }}>
      <h3 className="text-[20px] font-extrabold leading-[1.1] tracking-[-0.03em]">{reach > 0 ? J.reach(reach) : J.noReach}</h3>
      <p className="mt-1 text-[15px] text-muted">{reach > 0 ? J.reachBody : J.noReachBody}</p>
      <button type="button" disabled={busy} onClick={join} className="press mt-3 w-full border-2 border-text bg-blue-tint px-4 py-2.5 text-[15px] font-bold hover:bg-pink-tint">{busy ? J.wait : J.cta}</button>
      <p className="mt-2.5 text-xs leading-relaxed text-muted">
        {J.shortTerms} <Link href="/privacy" className="font-bold text-text underline decoration-pink decoration-2 underline-offset-2">{J.termsLink}</Link>
      </p>
      {error && <p role="alert" className="mt-2 text-sm font-semibold">{J.error}</p>}
    </section>
  );
}
