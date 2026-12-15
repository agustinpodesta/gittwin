"use client";

import { useRef, useState } from "react";
import { Download, Link2, RotateCcw, Check, UserPlus, Users, ExternalLink } from "lucide-react";
import { COPY } from "@/lib/copy";
import { publishMatch, uploadCard } from "@/lib/supabase";
import type { AnalyzeResponse, PairKind } from "@/lib/types";
import TwinCard from "./TwinCard";

// One quiet color per mode, used only as a dot and on the story card.
const DOT: Record<PairKind, string> = {
  room: "#10b981",
  famous: "#f59e0b",
  compare: "#0ea5e9",
  nemesis: "#e11d48",
};
const SECONDARY = "border border-line bg-surface px-4 py-3 text-sm font-semibold shadow-soft hover:border-line-2";

export default function ResultView({ data, onReset }: { data: AnalyzeResponse; onReset: () => void }) {
  const [mode, setMode] = useState<PairKind>(data.compare ? "compare" : data.room_twin ? "room" : "famous");
  const [copied, setCopied] = useState<null | "link" | "invite">(null);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const me = data.profile;
  const user = me.username;

  const tabs: { kind: PairKind; label: string; short: string }[] = [];
  if (data.room_twin) tabs.push({ kind: "room", label: COPY.tabRoom, short: "Room" });
  tabs.push({ kind: "famous", label: COPY.tabFamous, short: "Famous" });
  if (data.compare) tabs.push({ kind: "compare", label: COPY.tabCompare(data.compare.profile.username), short: "Friend" });
  tabs.push({ kind: "nemesis", label: COPY.tabNemesis, short: "Nemesis" });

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
    publishMatch(data.match_id);
    try {
      const { toPng } = await import("html-to-image");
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
    publishMatch(data.match_id);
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
    <div className="mx-auto flex w-full max-w-[420px] flex-col items-stretch gap-4">
      <div className="rise flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={me.avatar_url ?? `https://github.com/${user}.png`} alt="" width={44} height={44} className="pop h-11 w-11 rounded-full border-2 border-surface bg-surface-2 shadow-soft" />
        <div className="min-w-0">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">Your GitHub twins</div>
          <div className="truncate text-lg font-extrabold tracking-[-0.03em]">
            @{user} <span className="font-serif text-base font-medium text-accent">{me.vibe_persona}</span>
          </div>
        </div>
      </div>

      {!data.room_twin && (
        <p className="rounded-2xl border border-dashed border-line-2 px-3 py-2.5 text-center text-xs text-muted">{COPY.roomEmpty}</p>
      )}
      <div role="tablist" className="rise flex w-full gap-1 rounded-2xl bg-surface-2 p-1" style={{ animationDelay: "60ms" }}>
        {tabs.map((t) => (
          <button
            key={t.kind}
            role="tab"
            aria-selected={kind === t.kind}
            onClick={() => setMode(t.kind)}
            className={`press min-w-0 flex-1 truncate rounded-xl px-2 py-2 text-xs font-semibold sm:text-sm ${
              kind === t.kind ? "bg-surface text-text shadow-soft" : "text-muted hover:text-text"
            }`}
          >
            <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: DOT[t.kind], opacity: kind === t.kind ? 1 : 0.5 }} />
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>
      <p className="text-center text-sm text-muted">{explainer}</p>
      <div key={kind} className="sheet-up">
        <TwinCard ref={cardRef} me={me} pairing={pairing} rarity={data.rarity} />
      </div>

      {isTwin && (
        <p className="text-center text-sm font-semibold text-accent-ink">{COPY.rarity(data.rarity.shared_outlier, data.rarity.pool_size)}</p>
      )}
      {isTwin && pairing.shared_traits.length > 0 && (
        <div className="flex w-full flex-wrap justify-center gap-1.5">
          {pairing.shared_traits.map((t) => (
            <span key={t} className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold shadow-soft">
              {t}
            </span>
          ))}
        </div>
      )}
      {pairing.gift && (
        <a
          href={pairing.gift.url}
          target="_blank"
          rel="noopener"
          className="press block w-full rounded-2xl border border-line bg-surface px-4 py-3 shadow-soft hover:border-line-2"
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">{COPY.giftLabelFor(pairing.kind, pairing.profile.username)}</div>
          <div className="mt-1 flex items-center gap-1.5 truncate font-mono text-sm font-semibold text-accent-ink">
            {pairing.gift.owner}/{pairing.gift.repo} <ExternalLink size={12} className="shrink-0" />
          </div>
          {pairing.gift.description && <p className="mt-1 text-sm text-muted">{pairing.gift.description}</p>}
          <p className="mt-1 text-xs text-faint">
            ★ {pairing.gift.stars.toLocaleString()}
            {pairing.gift.language ? ` · ${pairing.gift.language}` : ""} · {pairing.gift.reason}
          </p>
        </a>
      )}

      <button
        onClick={invite}
        className="press flex w-full items-center justify-center gap-2 rounded-2xl bg-btn px-4 py-3.5 text-base font-semibold text-btn-ink shadow-lift"
      >
        {copied === "invite" ? <Check size={18} /> : <Users size={18} />} {copied === "invite" ? COPY.inviteCopied : COPY.inviteCta}
      </button>
      <div className="grid w-full grid-cols-2 gap-2">
        <button onClick={download} disabled={busy} className={`press flex items-center justify-center gap-2 rounded-2xl ${SECONDARY} disabled:opacity-60`}>
          <Download size={16} /> {busy ? "Saving…" : "Save story"}
        </button>
        <button onClick={copyLink} className={`press flex items-center justify-center gap-2 rounded-2xl ${SECONDARY}`}>
          {copied === "link" ? <Check size={16} /> : <Link2 size={16} />} {copied === "link" ? COPY.copied : "Copy link"}
        </button>
      </div>
      <p className="-mt-1 text-center text-[11px] leading-snug text-faint">{COPY.shareNote}</p>
      {kind !== "nemesis" && (
        <a
          href={`https://github.com/${pairing.profile.username}`}
          target="_blank"
          rel="noopener"
          className={`press flex w-full items-center justify-center gap-2 rounded-2xl ${SECONDARY}`}
        >
          <UserPlus size={16} /> Follow @{pairing.profile.username}
        </a>
      )}
      <button onClick={onReset} className="press mx-auto mt-1 flex items-center gap-2 text-sm font-semibold text-muted hover:text-text">
        <RotateCcw size={14} /> {COPY.again}
      </button>
    </div>
  );
}
