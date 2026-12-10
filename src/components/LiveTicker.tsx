"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { COPY } from "@/lib/copy";
import type { MatchRow } from "@/lib/types";

export default function LiveTicker({ onPick }: { onPick: (username: string) => void }) {
  const [rows, setRows] = useState<MatchRow[]>([]);

  useEffect(() => {
    let alive = true;
    supabase
      .from("matches")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(15)
      .then(({ data }) => {
        if (alive && data) setRows((prev) => dedupe([...prev, ...(data as MatchRow[])]).slice(0, 15));
      });
    const channel = supabase
      .channel("room")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "matches" }, (payload) => {
        setRows((prev) => dedupe([payload.new as MatchRow, ...prev]).slice(0, 15));
      })
      .subscribe();
    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const items = rows.map((r) => (
    <button
      key={r.id}
      onClick={() => onPick(r.user_a)}
      className="mx-5 inline-block whitespace-nowrap text-xs text-white/80 hover:text-lime"
    >
      <span className="font-semibold text-white">{r.user_a}</span> matched {Math.round(r.similarity_score)}% with{" "}
      <span className="font-semibold text-white">{r.user_b}</span>
    </button>
  ));

  return (
    <div className="flex h-9 w-full items-center overflow-hidden border-b border-white/10 bg-black/60">
      <div className="z-10 flex h-full shrink-0 items-center gap-1.5 bg-bg px-3 text-[10px] font-bold tracking-widest text-lime">
        <span className="animate-pulse">●</span> {COPY.tickerLabel}
      </div>
      <div className="min-w-0 flex-1 overflow-hidden">
        {rows.length === 0 ? (
          <span className="px-4 text-xs text-white/50">{COPY.tickerEmpty}</span>
        ) : (
          <div className="marquee-track flex">
            <div className="flex">{items}</div>
            <div className="flex" aria-hidden>{items}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function dedupe(list: MatchRow[]) {
  const seen = new Set<string>();
  return list.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}
