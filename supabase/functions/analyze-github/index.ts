// analyze-github: GitHub username -> developer DNA -> pgvector twin + nemesis.
// Deterministic, no LLM: fast and reliable during live voting.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const CACHE_MS = 6 * 60 * 60 * 1000;
const USERNAME_RE = /^[a-z0-9](?:[a-z0-9-]{0,38})$/;

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

type LangPct = { lang: string; pct: number };
type Profile = {
  username: string; display_name: string | null; avatar_url: string | null; bio: string | null;
  location: string; github_created_at: string; account_age_years: number; zodiac_sign: string;
  top_languages: LangPct[]; coding_chronotype: string; peak_hour: number;
  public_repos_count: number; total_stars: number; vibe_badge: string; roast_line: string;
  is_seed: boolean; updated_at: string; fork_ratio?: number;
};
type Repo = { fork: boolean; language: string | null; stargazers_count: number; pushed_at: string | null };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// ---------- helpers ----------
function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
const pick = <T>(arr: T[], seed: string) => arr[hash(seed) % arr.length];
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

function fmtTime(hour: number, minute = 0) {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

function zodiac(d: Date) {
  const m = d.getUTCMonth() + 1, day = d.getUTCDate();
  const signs: [number, number, string][] = [
    [1, 20, "♑ Capricorn"], [2, 19, "♒ Aquarius"], [3, 20, "♓ Pisces"], [4, 20, "♈ Aries"],
    [5, 21, "♉ Taurus"], [6, 21, "♊ Gemini"], [7, 22, "♋ Cancer"], [8, 23, "♌ Leo"],
    [9, 23, "♍ Virgo"], [10, 23, "♎ Libra"], [11, 22, "♏ Scorpio"], [12, 22, "♐ Sagittarius"],
  ];
  const [, cutoff, sign] = signs[m - 1];
  return day < cutoff ? sign : signs[m % 12][2];
}

function chronotype(repos: Repo[]) {
  const pushes = repos.map((r) => r.pushed_at).filter(Boolean).map((p) => new Date(p!));
  if (!pushes.length) return { label: "12:00 PM Mystery Committer", peak: 12 };
  const hist = new Array(24).fill(0);
  pushes.forEach((d) => hist[d.getUTCHours()]++);
  // circular smoothing so one stray push doesn't define you
  let peak = 0, best = -1;
  for (let h = 0; h < 24; h++) {
    const v = hist[(h + 23) % 24] + 2 * hist[h] + hist[(h + 1) % 24];
    if (v > best) { best = v; peak = h; }
  }
  const inPeak = pushes.filter((d) => d.getUTCHours() === peak);
  const minute = inPeak.length ? Math.round(inPeak.reduce((s, d) => s + d.getUTCMinutes(), 0) / inPeak.length) % 60 : 0;
  const weekend = pushes.filter((d) => [0, 6].includes(d.getUTCDay())).length / pushes.length;
  const name = weekend >= 0.45 && pushes.length >= 5 ? "Weekend Warrior"
    : peak <= 3 ? "Nocturnal Owl"
    : peak <= 6 ? "Dawn Deployer"
    : peak <= 10 ? "Espresso Committer"
    : peak <= 16 ? "9-to-5 Grinder"
    : peak <= 20 ? "Golden Hour Hacker"
    : "Midnight Shipper";
  return { label: `${fmtTime(peak, minute)} ${name}`, peak };
}

// 10 language buckets + 6 behavioural dims = 16
const BUCKETS: Record<string, number> = {
  JavaScript: 0, TypeScript: 1, Python: 2, "Jupyter Notebook": 2, Rust: 3, Go: 4,
  C: 5, "C++": 5, Zig: 5, Assembly: 5, Java: 6, Kotlin: 6, Scala: 6, Swift: 6,
  HTML: 7, CSS: 7, Vue: 7, Svelte: 7, Astro: 7, MDX: 7, SCSS: 7,
  Ruby: 8, PHP: 8, Shell: 8, Lua: 8, Perl: 8, "Vim Script": 8, "Vim script": 8, Elixir: 8,
};

function embed(langCounts: Map<string, number>, peak: number, repos: number, stars: number, ageYears: number, forkRatio: number) {
  const v = new Array(16).fill(0);
  const total = [...langCounts.values()].reduce((a, b) => a + b, 0) || 1;
  for (const [lang, n] of langCounts) v[BUCKETS[lang] ?? 9] += (n / total) * 1.6;
  const angle = (2 * Math.PI * peak) / 24;
  v[10] = Math.sin(angle) * 0.7;
  v[11] = Math.cos(angle) * 0.7;
  // centred to [-1, 1] so "opposite" developers get genuinely negative cosine
  v[12] = clamp(Math.log10(repos + 1) / Math.log10(500)) * 2 - 1;
  v[13] = clamp(Math.log10(stars + 1) / 5.5) * 2 - 1;
  v[14] = clamp(ageYears / 18) * 2 - 1;
  v[15] = clamp(forkRatio) * 2 - 1;
  const norm = Math.hypot(...v) || 1;
  return v.map((x) => +(x / norm).toFixed(5));
}

function vibeBadge(p: { stars: number; forkRatio: number; repos: number; top?: LangPct }) {
  if (p.stars >= 50000) return "Open-Source Titan";
  if (p.repos >= 8 && p.forkRatio > 0.5) return "Fork Collector";
  if (p.repos < 5) return "Stealth Mode Builder";
  if (p.top && p.top.pct >= 55) {
    const byLang: Record<string, string> = {
      TypeScript: "TypeScript Purist", JavaScript: "JavaScript Maximalist", Rust: "Rustacean Zealot",
      Python: "Pythonista", Go: "Gopher in Chief", C: "Bare-Metal Monk", "C++": "Bare-Metal Monk",
      Ruby: "Ruby Romantic", Swift: "Swift Artisan", "Jupyter Notebook": "Notebook Scientist",
    };
    if (byLang[p.top.lang]) return byLang[p.top.lang];
  }
  if (p.repos >= 100) return "Serial Side-Project Starter";
  if (p.stars >= 2000) return "Star Magnet";
  return "Polyglot Tinkerer";
}

function roast(p: { username: string; repos: number; stars: number; forkRatio: number; top?: string; chrono: string }) {
  const lines = [
    `${p.repos} public repos and still says "this one's the real one".`,
    `Codes at ${p.chrono.split(" ").slice(0, 2).join(" ")} UTC. Sleep is a deprecated API.`,
    p.top ? `Thinks in ${p.top}, dreams in ${p.top}, argues about ${p.top} online.` : `Language: undecided. Vibes: immaculate.`,
    p.forkRatio > 0.4 ? `Forks repos like browser tabs: never closes any.` : `Writes their own code instead of forking. Respect.`,
    p.stars > 1000 ? `${p.stars.toLocaleString("en-US")} stars. The README is carrying.` : `Stars are a social construct anyway.`,
  ];
  return pick(lines, p.username);
}

// ---------- GitHub -> profile ----------
async function fetchProfile(username: string, isSeed: boolean) {
  const token = Deno.env.get("GITHUB_TOKEN");
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "gittwin" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const [uRes, rRes] = await Promise.all([
    fetch(`https://api.github.com/users/${username}`, { headers }),
    fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers }),
  ]);
  if (uRes.status === 404) throw new HttpError(404, "GitHub user not found");
  if (uRes.status === 403 || uRes.status === 429 || rRes.status === 403 || rRes.status === 429)
    throw new HttpError(429, "GitHub rate limit hit, try again in a minute");
  if (!uRes.ok || !rRes.ok) throw new HttpError(502, "GitHub API error");
  const u = await uRes.json();
  const repos: Repo[] = await rRes.json();

  const own = repos.filter((r) => !r.fork);
  const forkRatio = repos.length ? (repos.length - own.length) / repos.length : 0;
  const langCounts = new Map<string, number>();
  for (const r of own) if (r.language) langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
  const langTotal = [...langCounts.values()].reduce((a, b) => a + b, 0);
  const top_languages: LangPct[] = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([lang, n]) => ({ lang, pct: Math.round((n / langTotal) * 100) }));
  const stars = own.reduce((s, r) => s + (r.stargazers_count ?? 0), 0);
  const created = new Date(u.created_at);
  const age = +((Date.now() - created.getTime()) / (365.25 * 864e5)).toFixed(1);
  const chrono = chronotype(repos);
  const repoCount = u.public_repos ?? repos.length;

  const profile = {
    username,
    display_name: u.name ?? u.login,
    avatar_url: u.avatar_url,
    bio: u.bio,
    location: (u.location ?? "").trim() || "Somewhere in the Cloud",
    github_created_at: u.created_at,
    account_age_years: age,
    zodiac_sign: zodiac(created),
    top_languages,
    coding_chronotype: chrono.label,
    peak_hour: chrono.peak,
    public_repos_count: repoCount,
    total_stars: stars,
    vibe_badge: vibeBadge({ stars, forkRatio, repos: repoCount, top: top_languages[0] }),
    roast_line: roast({ username, repos: repoCount, stars, forkRatio, top: top_languages[0]?.lang, chrono: chrono.label }),
    embedding: JSON.stringify(embed(langCounts, chrono.peak, repoCount, stars, age, forkRatio)),
    is_seed: isSeed,
    updated_at: new Date().toISOString(),
  };
  return profile;
}

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// ---------- pairing copy ----------
function overlap(a: LangPct[], b: LangPct[]) {
  const norm = (l: LangPct[]) => {
    const t = l.reduce((s, x) => s + x.pct, 0) || 1;
    return new Map(l.map((x) => [x.lang, x.pct / t]));
  };
  const A = norm(a), B = norm(b);
  let s = 0;
  for (const [k, v] of A) s += Math.min(v, B.get(k) ?? 0);
  return Math.round(s * 100);
}
const hourGap = (a: number, b: number) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b));
const year = (iso: string) => new Date(iso).getUTCFullYear();
const shortChrono = (c: string) => c.split(" ").slice(2).join(" ");

function twinTraits(a: Profile, b: Profile, stack: number) {
  const t: string[] = [];
  const shared = a.top_languages.map((l) => l.lang).filter((l) => b.top_languages.some((x) => x.lang === l));
  if (shared[0]) t.push(`Both ship ${shared[0]}`);
  if (stack >= 20) t.push(`${stack}% stack overlap`);
  if (hourGap(a.peak_hour, b.peak_hour) <= 2) t.push(`Both peak around ${fmtTime(b.peak_hour)} UTC`);
  if (year(a.github_created_at) === year(b.github_created_at)) t.push(`Both joined GitHub in ${year(a.github_created_at)}`);
  if (a.vibe_badge === b.vibe_badge) t.push(`Both certified ${a.vibe_badge}`);
  if (shortChrono(a.coding_chronotype) === shortChrono(b.coding_chronotype)) t.push(`Fellow ${shortChrono(a.coding_chronotype)}s`);
  if (t.length < 3) t.push(`${a.public_repos_count} vs ${b.public_repos_count} public repos`);
  if (t.length < 3) t.push(`Joined ${year(a.github_created_at)} vs ${year(b.github_created_at)}`);
  return [...new Set(t)].slice(0, 4);
}

function nemesisTraits(a: Profile, b: Profile, stack: number) {
  const la = a.top_languages[0]?.lang ?? "Mystery", lb = b.top_languages[0]?.lang ?? "Mystery";
  const t = [
    la !== lb ? `${la} vs ${lb}` : `Same ${la}, opposite everything else`,
    `Peaks at ${fmtTime(a.peak_hour)} vs ${fmtTime(b.peak_hour)} UTC`,
    `${a.total_stars.toLocaleString("en-US")} vs ${b.total_stars.toLocaleString("en-US")} stars`,
    `Only ${stack}% stack overlap`,
  ];
  return t;
}

function icebreaker(kind: "twin" | "nemesis", a: Profile, b: Profile) {
  const la = a.top_languages[0]?.lang ?? "code", lb = b.top_languages[0]?.lang ?? "code";
  const seed = `${kind}:${a.username}:${b.username}`;
  if (kind === "twin") return pick([
    `You and @${b.username} both treat ${la} like a personality trait.`,
    `If you've ever pushed at ${fmtTime(a.peak_hour)} UTC, @${b.username} was probably pushing too.`,
    `Same stack, same hours. @${b.username} might be your alt account.`,
    `You and @${b.username} would approve each other's PRs without reading them.`,
  ], seed);
  return pick([
    `@${b.username} writes ${lb} while you write ${la}. Never let them review your PRs.`,
    `When you're shipping, @${b.username} is asleep. And the other way round.`,
    `You two could pair-program for 8 hours and agree on nothing but the coffee.`,
    `@${b.username} is the merge conflict you were warned about.`,
  ], seed);
}

function cosine(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s; // vectors are already unit length
}

// ---------- handler ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const username = String(body.username ?? "").trim().replace(/^@/, "").toLowerCase();
    const seedMode = body.seed_mode === true;
    if (!USERNAME_RE.test(username)) return json({ error: "That doesn't look like a GitHub username" }, 400);

    // 1. cache
    const { data: cached } = await db.from("dev_profiles").select("*").eq("username", username).maybeSingle();
    let embedding: number[];
    if (cached && Date.now() - new Date(cached.updated_at).getTime() < CACHE_MS) {
      embedding = typeof cached.embedding === "string" ? JSON.parse(cached.embedding) : cached.embedding;
    } else {
      // 2. fetch + compute + upsert (keep is_seed once true)
      const fresh = await fetchProfile(username, seedMode || cached?.is_seed === true);
      const { error } = await db.from("dev_profiles").upsert(fresh);
      if (error) throw error;
      embedding = JSON.parse(fresh.embedding);
    }

    const { data: profile } = await db.from("dev_profiles").select("*").eq("username", username).single();
    delete profile.embedding;

    // 3. pgvector twin + nemesis
    const { data: pair, error: rpcErr } = await db.rpc("find_dev_twins", { target_username: username });
    if (rpcErr) throw rpcErr;
    if (!pair?.twin) return json({ error: "The pool is empty, seed it first" }, 503);

    const { data: vecs } = await db.from("dev_profiles").select("username, embedding")
      .in("username", [pair.twin.username, pair.nemesis.username]);
    const vecOf = (u: string) => {
      const e = vecs?.find((v) => v.username === u)?.embedding;
      return typeof e === "string" ? JSON.parse(e) : e;
    };
    const sTwin = cosine(embedding, vecOf(pair.twin.username));
    const sNem = cosine(embedding, vecOf(pair.nemesis.username));
    const twinScore = Math.round(55 + 44 * clamp((sTwin - 0.2) / 0.8));
    const nemScore = Math.round(55 + 44 * clamp((1 - sNem) / 1.4));

    const build = (kind: "twin" | "nemesis", other: Profile, score: number) => {
      const stack = overlap(profile.top_languages, other.top_languages);
      return {
        profile: other,
        score,
        stack_overlap: stack,
        shared_traits: kind === "twin" ? twinTraits(profile, other, stack) : nemesisTraits(profile, other, stack),
        icebreaker: icebreaker(kind, profile, other),
      };
    };
    const twin = build("twin", pair.twin, twinScore);
    const nemesis = build("nemesis", pair.nemesis, nemScore);

    // 4. log the match for the live ticker
    let match_id: string | null = null;
    if (!seedMode) {
      const { data: m } = await db.from("matches").insert({
        user_a: username, user_b: twin.profile.username,
        similarity_score: twinScore, shared_traits: twin.shared_traits,
      }).select("id").single();
      match_id = m?.id ?? null;
    }

    return json({ profile, twin, nemesis, match_id });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "Something broke on our side" }, 500);
  }
});
