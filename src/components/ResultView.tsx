"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, Link2, RotateCcw, Check, UserPlus, Users, ExternalLink } from "lucide-react";
import { COPY } from "@/lib/copy";
import { uploadCard } from "@/lib/supabase";
import type { AnalyzeResponse, PairKind } from "@/lib/types";
import TwinCard from "./TwinCard";

const TAB_ACTIVE: Record<PairKind, string> = {
  room: "bg-lime text-black",
  famous: "bg-[#FACC15] text-black",
  compare: "bg-[#22D3EE] text-black",
  nemesis: "bg-coral text-black",
};

export default function ResultView({ data, onReset }: { data: AnalyzeResponse; onReset: () => void }) {
  const [mode, setMode] = useState<PairKind>(data.compare ? "compare" : data.room_twin ? "room" : "famous");
  const [copied, setCopied] = useState<null | "link" | "invite">(null);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const me = data.profile;
  const user = me.username;

  const tabs: { kind: PairKind; label: string }[] = [];
  if (data.room_twin) tabs.push({ kind: "room", label: COPY.tabRoom });
  tabs.push({ kind: "famous", label: COPY.tabFamous });
  if (data.compare) tabs.push({ kind: "compare", label: COPY.tabCompare(data.compare.profile.username) });
  tabs.push({ kind: "nemesis", label: COPY.tabNemesis });

  const pairing =
    (mode === "room" ? data.room_twin : mode === "compare" ? data.compare : mode === "nemesis" ? data.nemesis : data.famous_twin) ??
    data.famous_twin;
  const kind = pairing.kind;
  const explainer = {
    room: COPY.roomExplainer,
    famous: COPY.famousExplainer,
    compare: COPY.compareExplainer,
    nemesis: COPY.nemesisExplainer,
  }[kind];
  const isTwin = kind === "room" || kind === "famous";

  async function download() {
    if (!cardRef.current || busy) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 1080 / 405, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `gittwin-${user}-${kind}.png`;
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

  async function copy(text: string, which: "link" | "invite") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* ignore */
    }
  }

  const invite = () => copy(`${location.origin}/?vs=${user}`, "invite");
  const copyLink = () =>
    copy(`${location.origin}/?u=${user}${data.compare ? `&vs=${data.compare.profile.username}` : ""}`, "link");

  return (
    <div className="pop-in mx-auto flex w-full max-w-[420px] flex-col items-center gap-4">
      {!data.room_twin && (
        <p className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-center text-xs text-white/70">{COPY.roomEmpty}</p>
      )}
      <div className="flex w-full gap-1 rounded-full bg-white/10 p-1">
        {tabs.map((t) => (
          <button
            key={t.kind}
            onClick={() => setMode(t.kind)}
            className={`min-w-0 flex-1 truncate rounded-full px-2 py-2 text-xs font-bold transition sm:text-sm ${
              kind === t.kind ? TAB_ACTIVE[t.kind] : "text-white/70 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-center text-sm text-white/70">{explainer}</p>
      <TwinCard ref={cardRef} me={me} pairing={pairing} rarity={data.rarity} />

      {isTwin && (
        <p className="text-center text-sm font-semibold text-lime">{COPY.rarity(data.rarity.shared_outlier, data.rarity.pool_size)}</p>
      )}
      {isTwin && pairing.shared_traits.length > 0 && (
        <div className="flex w-full flex-wrap justify-center gap-1.5">
          {pairing.shared_traits.map((t) => (
            <span key={t} className="rounded-full border border-white/20 px-2.5 py-1 text-xs font-bold">
              • {t}
            </span>
          ))}
        </div>
      )}
      {pairing.gift && (
        <a
          href={pairing.gift.url}
          target="_blank"
          rel="noopener"
          className="block w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 transition hover:bg-white/10"
        >
          <div className="text-[10px] font-black uppercase tracking-widest text-white/50">{COPY.giftLabelFor(pairing.kind, pairing.profile.username)}</div>
          <div className="mt-1 flex items-center gap-1.5 truncate font-mono text-sm font-bold text-lime">
            {pairing.gift.owner}/{pairing.gift.repo} <ExternalLink size={12} className="shrink-0" />
          </div>
          {pairing.gift.description && <p className="mt-1 text-xs text-white/70">{pairing.gift.description}</p>}
          <p className="mt-1 text-[11px] text-white/50">
            ★ {pairing.gift.stars.toLocaleString()}
            {pairing.gift.language ? ` · ${pairing.gift.language}` : ""} · {pairing.gift.reason}
          </p>
        </a>
      )}

      <button
        onClick={invite}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-lime px-4 py-3.5 font-display text-base font-bold text-black shadow-[0_0_24px_rgba(29,185,84,0.35)] transition hover:brightness-110"
      >
        {copied === "invite" ? <Check size={18} /> : <Users size={18} />} {copied === "invite" ? COPY.inviteCopied : COPY.inviteCta}
      </button>
      {kind !== "nemesis" && (
        <a
          href={`https://github.com/${pairing.profile.username}`}
          target="_blank"
          rel="noopener"
          className="flex w-full items-center justify-center gap-2 rounded-full border border-lime/50 bg-lime/10 px-4 py-3 text-sm font-bold text-lime hover:bg-lime/20"
        >
          <UserPlus size={16} /> Follow @{pairing.profile.username}
        </a>
      )}
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <button onClick={download} disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-black disabled:opacity-60">
          <Download size={16} /> {COPY.downloadStory}
        </button>
        <button onClick={copyLink} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-white/25 px-4 py-3 text-sm font-bold">
          {copied === "link" ? <Check size={16} /> : <Link2 size={16} />} {copied === "link" ? COPY.copied : COPY.copyLink}
        </button>
      </div>
      <button onClick={onReset} className="flex items-center gap-2 text-sm font-semibold text-white/60 hover:text-white">
        <RotateCcw size={14} /> {COPY.again}
      </button>
    </div>
  );
}
