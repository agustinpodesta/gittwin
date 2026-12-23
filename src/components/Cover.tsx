"use client";

import { useState } from "react";

const small = (src: string, w: 256 | 640) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=60`;

// A project's own picture, reprinted in one of our two inks. No picture (or it won't load): a drawn cover.
export default function Cover({ name, image, ink, size, label = false }: { name: string; image?: string | null; ink: "blue" | "pink"; size: 256 | 640; label?: boolean }) {
  const [broken, setBroken] = useState(false);
  const [long, setLong] = useState(false);
  if (!image || broken) return <Sleeve name={name} label={label} />;
  return (
    <span className="relative isolate block aspect-square w-full overflow-hidden border-2 border-text" style={{ background: ink === "blue" ? "var(--blue)" : "var(--pink)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={small(image, size)} alt={`Picture from ${name}`} decoding="async"
        onLoad={(e) => { const r = e.currentTarget.naturalWidth / e.currentTarget.naturalHeight; setLong(r > 2.4 || r < 0.42); }}
        onError={() => setBroken(true)}
        className={`absolute inset-0 h-full w-full ${long ? "bg-white object-contain p-[6%]" : "object-cover"}`}
        style={{ filter: "grayscale(1) contrast(1.15)", mixBlendMode: "screen" }}
      />
    </span>
  );
}

// Every repo gets its own two-ink "record sleeve", drawn from its name (same repo, same sleeve).
function Sleeve({ name, label }: { name: string; label: boolean }) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
  const shape = (ink: string, i: number) => {
    const kind = Math.floor(rnd() * 3), x = 70 + rnd() * 160, y = 60 + rnd() * 120, r = 60 + rnd() * 50, turn = Math.floor(rnd() * 4) * 45;
    const common = { fill: ink, style: { mixBlendMode: "multiply" as const } };
    if (kind === 0) return <circle key={i} cx={x} cy={y} r={r} {...common} />;
    if (kind === 1) return <rect key={i} x={x - r * 0.85} y={y - r * 0.85} width={r * 1.7} height={r * 1.7} transform={`rotate(${turn} ${x} ${y})`} {...common} />;
    return <g key={i} transform={`rotate(${turn} ${x} ${y})`} {...common}>{[0, 1, 2, 3, 4].map((k) => <rect key={k} x={x - r} y={y - r + k * r * 0.42} width={r * 2} height={r * 0.24} />)}</g>;
  };
  const inks = ["#2f4ad0", "#ff4fa3", rnd() > 0.5 ? "#2f4ad0" : "#ff4fa3"];
  const size = Math.max(20, Math.min(54, 470 / Math.max(8, name.length)));
  return (
    <svg viewBox="0 0 300 300" role="img" aria-label={name} className="block w-full border-2 border-text bg-paper">
      {inks.map(shape)}
      {label && <>
        <rect x="0" y="238" width="300" height="62" fill="#f3f1ea" />
        <line x1="0" x2="300" y1="238" y2="238" stroke="#1b2140" strokeWidth="2" />
        <text x="14" y={269 + size * 0.33} fontSize={size} fontWeight="800" letterSpacing="-0.04em" fill="#1b2140" style={{ fontStretch: "75%" }}>{name.length > 24 ? `${name.slice(0, 23)}…` : name}</text>
      </>}
    </svg>
  );
}
