"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, Link2, RotateCcw, Check, UserPlus } from "lucide-react";
import { COPY } from "@/lib/copy";
import { uploadCard } from "@/lib/supabase";
import type { AnalyzeResponse } from "@/lib/types";
import TwinCard from "./TwinCard";

export default function ResultView({ data, onReset }: { data: AnalyzeResponse; onReset: () => void }) {
  const [mode, setMode] = useState<"twin" | "nemesis">("twin");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const user = data.profile.username;
  const pairing = mode === "twin" ? data.twin : data.nemesis;

  async function download() {
    if (!cardRef.current || busy) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `gittwin-${user}-${mode}.png`;
      a.click();
      fetch(dataUrl)
        .then((r) => r.blob())
        .then((blob) => uploadCard(blob, user, data.match_id))
        .catch(() => {});
    } catch {
      /* ignore */
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/?u=${user}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  const tab = (m: "twin" | "nemesis", label: string) => (
    <button
      onClick={() => setMode(m)}
      className={`flex-1 rounded-full px-3 py-2 text-sm font-bold transition ${
        mode === m ? (m === "twin" ? "bg-lime text-black" : "bg-coral text-black") : "text-white/70 hover:text-white"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="pop-in mx-auto flex w-full max-w-[420px] flex-col items-center gap-4">
      <div className="flex w-full gap-1 rounded-full bg-white/10 p-1">
        {tab("twin", COPY.tabTwin)}
        {tab("nemesis", COPY.tabNemesis)}
      </div>
      <p className="text-center text-sm text-white/70">{mode === "twin" ? COPY.twinExplainer : COPY.nemesisExplainer}</p>
      <TwinCard ref={cardRef} data={data} mode={mode} />
      {mode === "twin" && (
        <p className="text-center text-sm font-semibold text-lime">{COPY.rarity(data.rarity.shared_outlier, data.rarity.pool_size)}</p>
      )}
      {mode === "twin" && (
        <div className="w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3">
          <div className="text-[10px] font-black uppercase tracking-widest text-white/50">{COPY.twinPickLabel}</div>
          <a
            href={`https://github.com/${data.twin_pick.username}/${data.twin_pick.repo}`}
            target="_blank"
            rel="noopener"
            className="mt-1 block truncate font-mono text-sm font-bold text-lime hover:underline"
          >
            {data.twin_pick.username}/{data.twin_pick.repo}
          </a>
          <p className="mt-1 text-xs text-white/70">{data.twin_pick.reason}</p>
        </div>
      )}
      {pairing.shared_traits.length > 0 && (
        <div className="flex w-full flex-wrap justify-center gap-1.5">
          {pairing.shared_traits.map((t) => (
            <span key={t} className="rounded-full border border-white/20 px-2.5 py-1 text-xs font-bold">
              • {t}
            </span>
          ))}
        </div>
      )}
      {mode === "twin" && (
        <a
          href={`https://github.com/${pairing.profile.username}`}
          target="_blank"
          rel="noopener"
          className="flex w-full items-center justify-center gap-2 rounded-full border border-lime/50 bg-lime/10 px-4 py-3 text-sm font-bold text-lime hover:bg-lime/20"
        >
          <UserPlus size={16} /> {COPY.follow}
        </a>
      )}
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <button onClick={download} disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-black disabled:opacity-60">
          <Download size={16} /> {COPY.download}
        </button>
        <button onClick={copyLink} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-white/25 px-4 py-3 text-sm font-bold">
          {copied ? <Check size={16} /> : <Link2 size={16} />} {copied ? COPY.copied : COPY.copyLink}
        </button>
      </div>
      <button onClick={onReset} className="flex items-center gap-2 text-sm font-semibold text-white/60 hover:text-white">
        <RotateCcw size={14} /> {COPY.again}
      </button>
    </div>
  );
}
