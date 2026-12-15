"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { COPY } from "@/lib/copy";
import type { FeedRow } from "@/lib/types";

const SHOW = 6;

/** Latest feed rows + total count, kept live with Supabase Realtime (inserts and name reveals). */
export function useRoom() {
  const [rows, setRows] = useState<FeedRow[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("feed")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(SHOW * 4)
      .then(({ data }) => {
        if (alive && data) setRows((prev) => dedupe([...prev, ...(data as FeedRow[])]).slice(0, SHOW));
      });
    supabase
      .from("feed")
      .select("id", { count: "exact", head: true })
      .then(({ count: c }) => {
        if (alive && typeof c === "number") setCount((prev) => Math.max(prev ?? 0, c));
      });
    const channel = supabase
      .channel("feed")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "feed" }, (payload) => {
        const row = payload.new as FeedRow;
        setRows((prev) => dedupe([row, ...prev]).slice(0, SHOW));
        setCount((c) => (c ?? 0) + 1);
        setFresh(row.id);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "feed" }, (payload) => {
        const row = payload.new as FeedRow;
        setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)));
      })
      .subscribe();
    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { rows, count, fresh };
}

export default function RoomFeed({
  rows,
  count,
  fresh,
  onPick,
}: {
  rows: FeedRow[];
  count: number | null;
  fresh: string | null;
  onPick: (u: string) => void;
}) {
  return (
    <section className="rise w-full" style={{ animationDelay: "300ms" }}>
      <div className="flex items-baseline justify-between border-b border-text pb-1.5 font-mono text-[11px] text-muted">
        <span>$ git log --live</span>
        <span className="flex items-center gap-1.5">
          <span className="live-dot h-2 w-2 bg-pink" />
          {count === null ? COPY.tickerLabel : COPY.roomCount(count)}
        </span>
      </div>
      <h2 className="mt-4 text-[28px] font-extrabold leading-none tracking-[-0.04em]" style={{ fontStretch: "80%" }}>
        {COPY.roomTitle}
      </h2>

      {rows.length === 0 ? (
        <p className="mt-4 border-b border-dashed border-rule py-4 font-mono text-sm text-muted">{COPY.tickerEmpty}</p>
      ) : (
        <ul className="mt-3 font-mono text-[13px]">
          {rows.map((r, i) => {
            const target = r.a_name ?? r.b_name;
            const other = r.b_name ? `@${r.b_name}` : r.kind === "compare" ? COPY.aFriend : COPY.aDev;
            const hot = r.score >= 85;
            return (
              <li key={r.id} className={r.id === fresh ? "register" : "rise"} style={r.id === fresh ? undefined : { animationDelay: `${380 + i * 60}ms` }}>
                <button
                  onClick={() => target && onPick(target)}
                  disabled={!target}
                  className="press flex w-full items-center gap-3 border-b border-dashed border-rule py-2.5 text-left enabled:hover:bg-blue-tint/50 disabled:cursor-default"
                >
                  <span className="w-[7ch] shrink-0 text-faint">{r.match_id.slice(0, 7)}</span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className={r.a_name ? "font-bold text-blue" : "text-text"}>{r.a_name ? `@${r.a_name}` : COPY.someone.toLowerCase()}</span>
                    <span className="text-faint"> ⇄ </span>
                    <span className={r.b_name ? "font-bold text-pink" : "text-muted"}>{other}</span>
                  </span>
                  <span className={`shrink-0 px-1.5 font-bold ${hot ? "bg-pink text-text" : "text-text"}`}>{r.score}%</span>
                  <span className="hidden w-[5ch] shrink-0 text-right text-faint sm:inline">{ago(r.created_at)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

// Anonymous rows are always distinct; named rows collapse to one per pair, newest first.
function dedupe(list: FeedRow[]) {
  const seen = new Set<string>();
  return list.filter((r) => {
    const k = r.a_name ? [r.a_name, r.b_name ?? r.kind].map((u) => u.toLowerCase()).sort().join("|") : r.id;
    return seen.has(k) ? false : (seen.add(k), true);
  });
}
