"use client";

import { useRef, useState } from "react";
import { Download, Link2, RotateCcw, Check, UserPlus, Users, ExternalLink, Play } from "lucide-react";
import { COPY } from "@/lib/copy";
import { publishMatch, uploadCard } from "@/lib/supabase";
import type { AnalyzeResponse, PairKind } from "@/lib/types";
import TwinCard from "./TwinCard";

// One quiet color per mode, used only as a dot and on the story card.
const DOT: Record<PairKind, string> = {
  room: "#ff4fa3",
  famous: "#ffc627",
  compare: "#00a3a3",
  nemesis: "#ff5a36",
};
const SECONDARY = "border-2 border-text px-4 py-3 text-sm font-bold hover:bg-blue-tint/50";

export default function ResultView({ data, onReset, onReplay }: { data: AnalyzeResponse; onReset: () => void; onReplay: () => void }) {
  const [mode, setMode] = useState<PairKind>(data.compare ? "compare" : data.room_twin ? "room" : "famous");
  const [copied, setCopied] = useState<null | "link" | "invite">(null);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const me = data.profile;
  const user = me.username;

  const tabs: { kind: PairKind; label: string; short: string }[] = [];
  if (data.room_twin) tabs.push({ kind: "room", label: COPY.tabRoom, short: "Community" });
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
        <img src={me.avatar_url ?? `https://github.com/${user}.png`} alt="" width={44} height={44} className="pop h-11 w-11 border-2 border-text bg-surface-2" />
        <div className="min-w-0">
          <div className="font-mono text-[11px] text-muted">$ gittwin @{user}</div>
          <div className="truncate text-[22px] font-extrabold leading-tight tracking-[-0.04em]" style={{ fontStretch: "80%" }}>
            {me.vibe_persona}
          </div>
        </div>
        <button onClick={onReplay} className="press ml-auto flex shrink-0 items-center gap-1.5 border-2 border-text px-2.5 py-1.5 text-xs font-bold hover:bg-blue-tint/50">
          <Play size={12} /> {COPY.replay}
        </button>
      </div>

      {!data.room_twin && (
        <p className="border-l-4 border-pink bg-pink-tint px-3 py-2.5 text-xs text-text">{COPY.roomEmpty}</p>
      )}
      <div role="tablist" className="rise flex w-full border-b-2 border-text" style={{ animationDelay: "60ms" }}>
        {tabs.map((t) => (
          <button
            key={t.kind}
            role="tab"
            aria-selected={kind === t.kind}
            onClick={() => setMode(t.kind)}
            className={`press -mb-[2px] min-w-0 flex-1 truncate border-b-4 px-1 pb-2 pt-1 text-[13px] font-bold sm:text-sm ${
              kind === t.kind ? "text-text" : "border-transparent text-faint hover:text-text"
            }`}
            style={kind === t.kind ? { borderColor: DOT[t.kind] } : undefined}
          >
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">{explainer}</p>
      <div key={kind} className="sheet-up">
        <TwinCard ref={cardRef} me={me} pairing={pairing} rarity={data.rarity} />
      </div>

      {isTwin && (
        <p className="font-mono text-[13px] font-bold text-blue">{COPY.rarity(data.rarity.shared_outlier, data.rarity.pool_size)}</p>
      )}
      {isTwin && pairing.shared_traits.length > 0 && (
        <div className="flex w-full flex-wrap gap-1.5">
          {pairing.shared_traits.map((t) => (
            <span key={t} className="border border-text px-2 py-0.5 font-mono text-[11px]">
              {t}
            </span>
          ))}
        </div>
      )}
      {pairing.reasons.length > 0 && (
        <section className="w-full border-2 border-text px-4 py-2">
          <h3 className="border-b border-rule pb-2 text-[17px] font-extrabold tracking-[-0.03em]">{COPY.whyTitle}</h3>
          <ul>
            {pairing.reasons.map((r) => (
              <li key={r.title} className="border-b border-rule py-2.5 last:border-0">
                <div className="text-sm font-bold">{r.title}</div>
                {r.type !== "library" && [r.mine, r.theirs].map((s, i) => s && (
                  <p key={i} className="mt-1 border-l-4 pl-2 text-[13px] leading-snug text-muted" style={{ borderColor: i ? "var(--pink)" : "var(--blue)" }}>
                    “{s.quote}” <span className="font-mono text-[11px] text-faint">{i ? `@${pairing.profile.username}` : "you"}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
      {pairing.gifts.map((gift) => (
        <a
          key={gift.url}
          href={gift.url}
          target="_blank"
          rel="noopener"
          className="press block w-full border-2 border-dashed border-text px-4 py-3 hover:bg-blue-tint/50"
        >
          <div className="font-mono text-[11px] text-muted">{COPY.giftLabelFor(gift.source, pairing.profile.username)}</div>
          <div className="mt-1 flex items-center gap-1.5 truncate font-mono text-sm font-bold text-blue">
            {gift.owner}/{gift.repo} <ExternalLink size={12} className="shrink-0" />
          </div>
          {gift.description && <p className="mt-1 text-sm text-muted">{gift.description}</p>}
          <p className="mt-1 text-xs text-faint">
            ★ {gift.stars.toLocaleString()}
            {gift.language ? ` · ${gift.language}` : ""} · {gift.reason}
          </p>
        </a>
      ))}

      <button
        onClick={invite}
        className="ink-btn flex w-full items-center justify-center gap-2 px-4 py-3.5 text-base font-bold"
      >
        {copied === "invite" ? <Check size={18} /> : <Users size={18} />} {copied === "invite" ? COPY.inviteCopied : COPY.inviteCta}
      </button>
      <div className="grid w-full grid-cols-2 gap-2">
        <button onClick={download} disabled={busy} className={`press flex items-center justify-center gap-2 ${SECONDARY} disabled:opacity-60`}>
          <Download size={16} /> {busy ? "Saving…" : "Save story"}
        </button>
        <button onClick={copyLink} className={`press flex items-center justify-center gap-2 ${SECONDARY}`}>
          {copied === "link" ? <Check size={16} /> : <Link2 size={16} />} {copied === "link" ? COPY.copied : "Copy link"}
        </button>
      </div>
      <p className="-mt-1 font-mono text-[11px] leading-snug text-faint">{COPY.shareNote}</p>
      {kind !== "nemesis" && (
        <a
          href={`https://github.com/${pairing.profile.username}`}
          target="_blank"
          rel="noopener"
          className={`press flex w-full items-center justify-center gap-2 ${SECONDARY}`}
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
