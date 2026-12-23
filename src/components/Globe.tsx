"use client";

import { useEffect, useRef } from "react";
import { LAND } from "@/lib/land";
import type { Point } from "@/lib/geo";

// A world printed in two inks that stays with you through the story, like one camera move:
// "search" it spins → "found" it turns to you both and draws the line → "low" it zooms into your twin's
// part of the world and sinks to the bottom of the slide → "gone". Places we can't recognise get no pin.
const RAD = Math.PI / 180;
const BLUE = "#2f4ad0";
const PINK = "#ff4fa3";
const SPIN = 95; // degrees per second while searching
const MOVE_MS = { search: 0, found: 1900, low: 1300, gone: 800 } as const;
export type GlobeView = keyof typeof MOVE_MS;
type Cam = { lon: number; tilt: number; r: number; y: number; reg: number };

const vec = ([lat, lon]: Point) => {
  const c = Math.cos(lat * RAD);
  return [c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)] as const;
};
const DOTS = Array.from({ length: LAND.length / 2 }, (_, i) => vec([LAND[i * 2], LAND[i * 2 + 1]]));

export default function Globe({ view, me, twin, frozen = false }: { view: GlobeView; me: Point | null; twin: Point | null; frozen?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cam = useRef<Cam>({ lon: 20, tilt: 14, r: 0, y: 0, reg: 0 });
  const lineFrom = useRef<number | null>(null);

  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    const still = frozen || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = cam.current;
    const t0 = performance.now();
    const from = { ...c };
    let raf = 0, last = t0;

    // where the camera wants to be, for the current screen size
    const goal = (w: number, h: number): Cam => {
      const r = Math.min(w * 0.39, h * 0.25, 200);
      const base = { lon: from.lon, tilt: from.tilt, r, y: h * 0.4, reg: 1 };
      if (view === "search") return { ...base, reg: 0 };
      if (view === "found") {
        let to: Point = twin ?? me ?? [15, from.lon + 90];
        if (me && twin) {
          // halfway between you, so both ends of the line show when they can
          const a = vec(me), b = vec(twin);
          const m = [a[0] * 0.8 + b[0], a[1] * 0.8 + b[1], a[2] * 0.8 + b[2]];
          const l = Math.hypot(...m);
          if (l > 0.35) to = [Math.asin(m[1] / l) / RAD, Math.atan2(m[0], m[2]) / RAD];
        }
        const ahead = (((to[1] - from.lon - 40) % 360) + 360) % 360 + 40; // always keeps turning the same way
        return { ...base, lon: from.lon + ahead, tilt: Math.max(-35, Math.min(45, to[0] * 0.8)) };
      }
      const big = Math.min(w * 0.92, h * 0.6, 560);
      const turn = twin ? ((((twin[1] - from.lon + 180) % 360) + 360) % 360) - 180 : 30;
      const top = Math.max(h - 170 - big * 0.38, Math.min(484, h - 140)); // never climbs over the facts on short phones
      // the twin's city sits near the top edge of the dome, above the button
      const low = { lon: from.lon + turn, tilt: twin ? twin[0] - 40 : from.tilt, r: big, y: top + big, reg: 1 };
      return view === "low" ? low : { ...from, y: h + from.r * 1.3 };
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = cv.clientWidth, h = cv.clientHeight, dpr = frozen ? 8 / 3 : Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      const to = goal(w, h);
      const ms = MOVE_MS[view];
      const p = still || !ms ? 1 : Math.min(1, (now - t0) / ms);
      if (view === "search") {
        Object.assign(c, { r: to.r, y: to.y, reg: 0 });
        if (!still) c.lon += SPIN * dt;
      } else {
        if (!from.r) Object.assign(from, { r: to.r, y: to.y });
        const e = view === "found" ? 1 - (1 - p) ** 3 : p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
        for (const k of ["lon", "tilt", "r", "y", "reg"] as const) c[k] = from[k] + (to[k] - from[k]) * e;
      }
      if (view !== "search" && lineFrom.current === null && p > 0.75) lineFrom.current = now;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const R = c.r, X = w / 2, Y = c.y;
      const cl = Math.cos(c.lon * RAD), sl = Math.sin(c.lon * RAD), ct = Math.cos(c.tilt * RAD), st = Math.sin(c.tilt * RAD);
      const project = (v: readonly number[], k = 1) => {
        const x = v[0] * cl - v[2] * sl, z0 = v[0] * sl + v[2] * cl;
        return { x: X + x * R * k, y: Y - (v[1] * ct - z0 * st) * R * k, z: v[1] * st + z0 * ct };
      };
      g.globalCompositeOperation = "multiply";
      g.fillStyle = "#dfe3f7";
      g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
      // while it spins the pink plate is out of register; it clicks into place on arrival
      const off = Math.min(R, 260) * (0.018 + 0.05 * (1 - c.reg));
      for (const [ink, dx, dy] of [[BLUE, 0, 0], [PINK, off, off * 0.6]] as const) {
        g.fillStyle = ink;
        g.beginPath();
        for (const d of DOTS) {
          const q = project(d);
          if (q.z <= 0.02 || q.y > h + 10) continue;
          const r = R * (0.006 + 0.0095 * q.z) * (ink === PINK ? 0.8 : 1);
          g.moveTo(q.x + dx + r, q.y + dy);
          g.arc(q.x + dx, q.y + dy, r, 0, 7);
        }
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
      g.strokeStyle = "#1b2140"; g.lineWidth = 2;
      g.beginPath(); g.arc(X, Y, R, 0, 7); g.stroke();

      const drawn = lineFrom.current === null ? 0 : still ? 1 : Math.min(1, (now - lineFrom.current) / 900);
      const pin = (pt: Point, color: string, r: number) => {
        const q = project(vec(pt));
        if (q.z < 0) return;
        g.fillStyle = "#f3f1ea"; g.strokeStyle = "#1b2140"; g.lineWidth = 2;
        g.beginPath(); g.arc(q.x, q.y, r + 4, 0, 7); g.fill(); g.stroke();
        g.fillStyle = color; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill();
      };
      if (drawn > 0) {
        if (me && twin) {
          const a = vec(me), b = vec(twin);
          const ang = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
          if (ang > 0.02) {
            g.strokeStyle = "#1b2140"; g.lineWidth = 3; g.lineCap = "round"; g.lineJoin = "round";
            g.beginPath();
            let pen = false;
            for (let i = 0; i <= 48 * drawn; i++) {
              const s = i / 48, ka = Math.sin((1 - s) * ang) / Math.sin(ang), kb = Math.sin(s * ang) / Math.sin(ang);
              const q = project([a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb], 1 + 0.16 * Math.sin(Math.PI * s) * Math.min(1, ang));
              if (q.z < 0) { pen = false; continue; }
              if (pen) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y);
              pen = true;
            }
            g.stroke();
          }
        }
        if (me) pin(me, BLUE, 5);
        if (twin && drawn > 0.95) pin(twin, PINK, view === "low" ? 9 : 7);
      }
      if (still ? now - t0 < 100 : view === "search" || p < 1 || drawn < 1) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); });
    ro.observe(cv);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [view, me, twin, frozen]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
