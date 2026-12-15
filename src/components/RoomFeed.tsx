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
      <div className="mb-3 flex items-end justify-between">
        <div>
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
            {count === null ? COPY.tickerLabel : COPY.roomCount(count)}
          </div>
          <h2 className="mt-0.5 text-xl font-extrabold tracking-[-0.03em]">{COPY.roomTitle}</h2>
        </div>
        <span className="flex items-center gap-1.5 text-[11px] text-muted">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" /> realtime
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 px-4 py-6 text-center text-sm text-muted">{COPY.tickerEmpty}</div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r, i) => {
            const target = r.a_name ?? r.b_name;
            const other = r.b_name ? `@${r.b_name}` : r.kind === "compare" ? COPY.aFriend : COPY.aDev;
            return (
              <li key={r.id} className={r.id === fresh ? "sheet-up" : "rise"} style={r.id === fresh ? undefined : { animationDelay: `${380 + i * 60}ms` }}>
                <button
                  onClick={() => target && onPick(target)}
                  disabled={!target}
                  className="press group flex w-full items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5 text-left shadow-soft enabled:hover:border-line-2 disabled:cursor-default"
                >
                  <Pair a={r.a_name} b={r.b_name} />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    <b className="font-semibold">{r.a_name ? `@${r.a_name}` : COPY.someone}</b>
                    <span className="text-muted"> matched </span>
                    {r.b_name ? <b className="font-semibold">{other}</b> : <span className="text-muted">{other}</span>}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-xs font-semibold ${
                      r.score >= 85 ? "bg-accent-soft text-accent-ink" : "bg-surface-2 text-muted"
                    }`}
                  >
                    {r.score}%
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Pair({ a, b }: { a: string | null; b: string | null }) {
  return (
    <span className="flex shrink-0 -space-x-2">
      {[a, b].map((u, i) =>
        u ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={`https://github.com/${u}.png?size=64`}
            alt=""
            width={28}
            height={28}
            loading="lazy"
            className="h-7 w-7 rounded-full border-2 border-surface bg-surface-2 object-cover"
          />
        ) : (
          <span
            key={i}
            className="block h-7 w-7 rounded-full border-2 border-surface"
            style={{ background: i === 0 ? "var(--accent-soft)" : "var(--warm-soft)" }}
          />
        ),
      )}
    </span>
  );
}

// Anonymous rows are always distinct; named rows collapse to one per pair, newest first.
function dedupe(list: FeedRow[]) {
  const seen = new Set<string>();
  return list.filter((r) => {
    const k = r.a_name ? [r.a_name, r.b_name ?? r.kind].map((u) => u.toLowerCase()).sort().join("|") : r.id;
    return seen.has(k) ? false : (seen.add(k), true);
  });
}
