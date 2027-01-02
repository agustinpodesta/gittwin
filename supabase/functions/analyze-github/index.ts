// analyze-github: GitHub username -> developer DNA -> pgvector twin + nemesis.
// Spotify's Audio Twin feels personal because it matches your top taste AND your outlier.
// We do the same: core repo (where your commits go) + outlier repo (your odd side project),
// 12 domain scores in pgvector, and a re-rank that rewards a shared outlier.
// What people CARE about (interests.ts) weighs most: bio, READMEs, descriptions and dependencies,
// each interest backed by a quote. Rules-based on purpose: no AI keys, no rate limits, same answer every time during a live vote.
import { repoImages } from "./images.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { clip, concreteness, type Counts, type Evidence, type Interest, interestMatch, isCommonLib, languageFit, type Project, rarity, readPerson, type RepoDoc, THEME, themesOf, tidy } from "./interests.ts";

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

// ---------- taxonomy (order = embedding dimension order) ----------
type Sub = { label: string; kw: string[]; langs?: string[] };
const TAXONOMY: { key: string; label: string; persona: string; subs: Sub[] }[] = [
  { key: "frontend_ui", label: "Frontend & UI", persona: "Pixel Pusher", subs: [
    { label: "React/Next.js", kw: ["react", "nextjs", "next.js", "jsx", "remix", "gatsby", "preact"], langs: ["TypeScript", "JavaScript"] },
    { label: "Design Systems", kw: ["design-system", "design system", "ui", "components", "component", "shadcn", "storybook", "icons"] },
    { label: "Animations/3D", kw: ["animation", "animations", "motion", "framer", "gsap", "transition", "scroll"] },
    { label: "CSS/Tailwind", kw: ["css", "tailwind", "tailwindcss", "sass", "scss", "styled", "theme"], langs: ["CSS", "HTML", "SCSS", "Vue", "Svelte", "Astro"] },
  ] },
  { key: "backend_api", label: "Backend & APIs", persona: "API Plumber", subs: [
    { label: "Node/Express", kw: ["express", "node", "nodejs", "nestjs", "fastify", "koa", "hono", "deno", "bun"] },
    { label: "Python FastAPI", kw: ["fastapi", "flask", "django", "starlette", "pydantic"] },
    { label: "Go/Rust Services", kw: ["grpc", "microservice", "microservices", "server", "service", "axum", "actix", "gin"], langs: ["Go", "Rust"] },
    { label: "GraphQL/REST", kw: ["graphql", "rest", "api", "openapi", "trpc", "webhook", "backend"], langs: ["Ruby", "PHP", "Elixir"] },
  ] },
  { key: "ai_agents", label: "AI Agents", persona: "AI Tinkerer", subs: [
    { label: "LLM Wrappers", kw: ["gpt", "openai", "llm", "llms", "chatgpt", "claude", "anthropic", "gemini", "prompt", "prompts", "chatbot", "ai"] },
    { label: "RAG/pgvector", kw: ["rag", "embedding", "embeddings", "vector", "pgvector", "retrieval", "semantic"] },
    { label: "Autonomous Agents", kw: ["agent", "agents", "autonomous", "langchain", "langgraph", "mcp", "autogpt", "copilot"] },
    { label: "Fine-Tuning/Eval", kw: ["fine-tuning", "finetune", "finetuning", "lora", "eval", "evals", "llama", "transformer", "transformers", "gpt-2", "nanogpt", "neural", "autograd", "pytorch", "deep-learning", "machine-learning", "language model", "training", "inference"] },
  ] },
  { key: "devtools_cli", label: "Devtools & CLIs", persona: "Toolsmith", subs: [
    { label: "CLI Utilities", kw: ["cli", "command-line", "terminal", "tui", "shell", "dotfiles", "zsh", "bash"], langs: ["Shell"] },
    { label: "VS Code/IDE Plugins", kw: ["vscode", "vs code", "neovim", "nvim", "vim", "plugin", "extension", "emacs", "jetbrains", "editor"], langs: ["Vim Script", "Vim script", "Lua", "Emacs Lisp"] },
    { label: "Build Tools", kw: ["bundler", "build tool", "build system", "webpack", "vite", "esbuild", "rollup", "monorepo", "turbo", "package manager"] },
    { label: "Linters", kw: ["lint", "linter", "formatter", "prettier", "eslint", "ruff", "typecheck"] },
  ] },
  { key: "systems_infra", label: "Systems & Infra", persona: "Bare-Metal Monk", subs: [
    { label: "Docker/K8s", kw: ["docker", "kubernetes", "k8s", "helm", "terraform", "devops", "container", "containers", "cloud", "nix"] },
    { label: "Compilers/OS", kw: ["compiler", "kernel", "os", "interpreter", "vm", "emulator", "parser", "runtime", "linux", "programming language"], langs: ["C", "C++", "Zig", "Assembly"] },
    { label: "Networking", kw: ["network", "networking", "http", "tcp", "proxy", "dns", "protocol", "websocket", "ssh", "vpn"] },
    { label: "Database Internals", kw: ["database", "db", "sql", "redis", "postgres", "sqlite", "kv", "key-value", "storage"] },
  ] },
  { key: "data_ml", label: "Data & ML", persona: "Data Wrangler", subs: [
    { label: "Language Learning", kw: ["korean", "japanese", "chinese", "spanish", "hangul", "kanji", "dictionary", "dictionaries", "vocabulary", "flashcards", "lessons", "linguistics", "folktales", "subtitles", "subtitle", "translation", "translate", "duolingo"] },
    { label: "Data Pipelines", kw: ["pipeline", "etl", "airflow", "spark", "data", "scraper", "scraping", "crawler"] },
    { label: "Computer Vision", kw: ["vision", "image", "images", "opencv", "yolo", "detection", "segmentation", "camera", "ocr"] },
    { label: "Quant/Finance", kw: ["trading", "finance", "stock", "stocks", "quant", "backtest", "portfolio", "market"] },
    { label: "Analytics", kw: ["analytics", "dashboard", "visualization", "chart", "charts", "pandas", "notebook", "jupyter", "stats"], langs: ["Python", "Jupyter Notebook", "R"] },
  ] },
  { key: "mobile_apps", label: "Mobile Apps", persona: "App Crafter", subs: [
    { label: "iOS/Swift", kw: ["ios", "swift", "swiftui", "iphone", "ipad", "xcode", "macos"], langs: ["Swift", "Objective-C"] },
    { label: "Android/Kotlin", kw: ["android", "kotlin", "jetpack", "compose"], langs: ["Kotlin", "Java"] },
    { label: "React Native/Flutter", kw: ["react-native", "react native", "expo", "flutter", "dart", "mobile"], langs: ["Dart"] },
  ] },
  { key: "game_dev", label: "Game Dev", persona: "Game Maker", subs: [
    { label: "WebGL/Three.js", kw: ["webgl", "three.js", "threejs", "three", "babylon", "3d", "webgpu"] },
    { label: "Unity/Godot", kw: ["unity", "godot", "unreal", "game", "games", "gamedev", "game-engine"], langs: ["C#", "GDScript"] },
    { label: "Multiplayer Engines", kw: ["multiplayer", "netcode", "mmo", "realtime game"] },
    { label: "Shaders", kw: ["shader", "shaders", "glsl", "hlsl", "raymarching", "raytracer", "raytracing"], langs: ["GLSL", "HLSL"] },
  ] },
  { key: "creative_coding", label: "Creative Coding", persona: "Creative Coder", subs: [
    { label: "Audio/WebAudio", kw: ["audio", "music", "synth", "synthesizer", "midi", "sound", "webaudio", "spotify", "beat"] },
    { label: "Generative Art", kw: ["generative", "art", "p5", "p5.js", "processing", "creative", "fractal", "pixel", "ascii", "canvas"] },
    { label: "Hardware/IoT", kw: ["arduino", "raspberry", "iot", "esp32", "hardware", "firmware", "keyboard", "robot", "drone", "embedded"] },
    { label: "Bots", kw: ["bot", "bots", "discord", "telegram", "slack", "twitter"] },
    { label: "Science & Simulation", kw: ["physics", "simulation", "simulator", "simulations", "gravity", "orbit", "orbits", "astronomy", "planets", "climate", "weather", "pollution", "earthquake", "earthquakes", "disaster", "disasters", "globe", "earth", "particles", "chemistry", "biology", "three-body", "n-body", "air quality", "scientific"] },
    { label: "Camera & Gesture", kw: ["camera", "photo", "photos", "webcam", "gesture", "gestures", "mediapipe", "hand tracking", "overlay", "nfc"] },
  ] },
  { key: "security_crypto", label: "Security & Crypto", persona: "Lockpicker", subs: [
    { label: "Auth/Cryptography", kw: ["auth", "oauth", "jwt", "crypto", "encryption", "password", "cryptography", "passkey", "sso"] },
    { label: "Pentesting", kw: ["security", "pentest", "exploit", "ctf", "vuln", "vulnerability", "fuzz", "fuzzing", "malware", "reverse"] },
    { label: "Smart Contracts/Web3", kw: ["solidity", "ethereum", "web3", "blockchain", "nft", "defi", "wallet", "solana", "bitcoin"], langs: ["Solidity"] },
  ] },
  { key: "open_source_maintainer", label: "Open-Source Maintainer", persona: "Maintainer", subs: [
    { label: "Libraries/SDKs", kw: ["library", "sdk", "npm", "framework"] },
    { label: "Boilerplates", kw: ["boilerplate", "starter", "template", "scaffold"] },
    { label: "Awesome-Lists", kw: ["awesome", "curated", "cheatsheet", "awesome-list"] },
  ] },
  { key: "hackathon_sprinter", label: "Hackathon Sprinter", persona: "Hackathon Sprinter", subs: [
    { label: "Weekend MVPs", kw: ["hackathon", "mvp", "weekend", "saas", "side-project", "indie"] },
    { label: "Experimental Prototypes", kw: ["experiment", "experiments", "playground", "demo", "poc", "toy", "sandbox", "prototype"] },
    { label: "Fork Tinkerer", kw: [] },
  ] },
];
const KEYS = TAXONOMY.map((t) => t.key);
const LABEL = Object.fromEntries(TAXONOMY.map((t) => [t.key, t.label]));
const PERSONA = Object.fromEntries(TAXONOMY.map((t) => [t.key, t.persona]));

// ---------- types ----------
type LangPct = { lang: string; pct: number };
type RepoPick = { name: string; reason: string; category: string; blurb: string };
type Classification = {
  primary_category: string; subcategories: string[]; core_repo: RepoPick; outlier_repo: RepoPick;
  domain_scores: number[]; vibe_persona: string; roast_line: string;
};
type Repo = {
  name: string; description: string | null; fork: boolean; language: string | null;
  stargazers_count: number; pushed_at: string | null; topics?: string[];
};
type CompactRepo = { name: string; description: string; language: string | null; topics: string[]; stars: number; fork: boolean; pushed_at: string; commits: number };
// deno-lint-ignore no-explicit-any
type Profile = any;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// ---------- small helpers ----------
function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
const pick = <T>(arr: T[], seed: string) => arr[hash(seed) % arr.length];
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(x) ? x : 0));
function fmtTime(hour: number, minute = 0) {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
const year = (iso: string) => new Date(iso).getUTCFullYear();
const hourGap = (a: number, b: number) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b));

// ---------- coding rhythm + commit signal ----------
// One commit search gives us two authentic signals:
//  1. LOCAL coding hours (the search API keeps "+09:00" offsets), so a Seoul dev at 11 AM isn't a "2 AM owl"
//  2. WHERE your commits actually go, org repos included (shadcn -> shadcn-ui/ui). Spotify's top song is
//     your most-played track, so your core repo is your most-committed repo, not your most-starred one.
type Sample = { hour: number; dow: number };
const fmtHour = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;

function rhythm(samples: Sample[], tz: "local" | "utc") {
  if (samples.length < 3) return { peak: 12, window: "all hours", chrono: "Mystery Committer", adj: "Mystery", tz };
  const hist = new Array(24).fill(0);
  samples.forEach((s) => hist[s.hour]++);
  let start = 0, best = -1;
  for (let h = 0; h < 24; h++) {
    const v = hist[h] + hist[(h + 1) % 24] + hist[(h + 2) % 24];
    if (v > best) { best = v; start = h; }
  }
  const peak = (start + 1) % 24;
  const weekend = samples.filter((s) => s.dow === 0 || s.dow === 6).length / samples.length;
  const [chrono, adj] = weekend >= 0.45 && samples.length >= 8 ? ["Weekend Warrior", "Weekend"]
    : peak <= 3 ? ["Nocturnal Owl", "Midnight"]
    : peak <= 6 ? ["Dawn Deployer", "Dawn"]
    : peak <= 10 ? ["Espresso Committer", "Espresso"]
    : peak <= 16 ? ["9-to-5 Grinder", "9-to-5"]
    : peak <= 20 ? ["Golden Hour Hacker", "Golden Hour"]
    : ["Midnight Shipper", "Midnight"];
  return { peak, window: `${fmtHour(start)} – ${fmtHour((start + 3) % 24)}`, chrono, adj, tz };
}

type CommitData = { samples: Sample[] | null; perRepo: Map<string, number>; total: number };
async function commitData(username: string, headers: Record<string, string>): Promise<CommitData> {
  const empty = { samples: null, perRepo: new Map<string, number>(), total: 0 };
  try {
    const res = await gh(`https://api.github.com/search/commits?q=author:${username}&sort=author-date&order=desc&per_page=100`);
    if (!res.ok) return empty;
    const data = await res.json();
    const samples: Sample[] = [];
    const perRepo = new Map<string, number>();
    let explicit = 0;
    for (const it of data.items ?? []) {
      const full = String(it.repository?.full_name ?? "");
      if (full) perRepo.set(full, (perRepo.get(full) ?? 0) + 1);
      const d: string = it.commit?.author?.date ?? "";
      const m = d.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):\d{2}:\d{2}(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/);
      if (!m) continue;
      if (m[3] !== "Z" && m[3] !== "+00:00") explicit++;
      samples.push({ hour: Number(m[2]), dow: new Date(`${m[1]}T12:00:00Z`).getUTCDay() });
    }
    const total = [...perRepo.values()].reduce((a, b) => a + b, 0);
    // only call it "local" when real offsets are present
    return { samples: samples.length >= 5 && explicit / samples.length >= 0.5 ? samples : null, perRepo, total };
  } catch {
    return empty;
  }
}

// Top 25: the 15 most-starred own repos (what defines you) + 10 most recently pushed (what you're into now).
function compactRepos(repos: Repo[]): CompactRepo[] {
  const own = repos.filter((r) => !r.fork).sort((a, b) => b.stargazers_count - a.stargazers_count);
  const chosen = own.slice(0, 15);
  const recent = [...repos].sort((a, b) => (b.pushed_at ?? "").localeCompare(a.pushed_at ?? ""));
  for (const r of recent) {
    if (chosen.length >= 25) break;
    if (!chosen.includes(r)) chosen.push(r);
  }
  return chosen.map((r) => toCompact(r));
}
function toCompact(r: Repo & { full_name?: string }, displayName?: string): CompactRepo {
  return {
    name: displayName ?? r.name,
    description: (r.description ?? "").slice(0, 140),
    language: r.language,
    topics: (r.topics ?? []).slice(0, 8),
    stars: r.stargazers_count ?? 0,
    fork: r.fork,
    pushed_at: (r.pushed_at ?? "").slice(0, 10),
    commits: 0,
  };
}

// ---------- rules-based classifier (no AI keys, no rate limits) ----------
// Evidence weights: GitHub topics are curated by the author (x2), description (x1), repo name tokens (x1),
// primary language as a soft prior (+0.75).
const tokenize = (s: string) =>
  s.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean)
    .flatMap((t) => (t.endsWith("s") && t.length > 3 ? [t, t.slice(0, -1)] : [t]));

function classifyRepo(r: CompactRepo): { cat: string; sub: string; hits: number } {
  if (r.fork) return { cat: "hackathon_sprinter", sub: "Fork Tinkerer", hits: 1 };
  const desc = r.description.toLowerCase();
  const descTok = new Set(tokenize(r.description));
  const nameTok = new Set(tokenize(r.name.split("/").pop()!.replace(/[-_.]/g, " ")));
  const topics = r.topics.map((t) => t.toLowerCase());
  const topicTok = new Set(topics.flatMap((t) => [t, ...tokenize(t.replace(/-/g, " "))]));
  let best = { cat: "", sub: "", hits: 0 };
  for (const t of TAXONOMY) for (const s of t.subs) {
    let hits = 0;
    for (const kw of s.kw) {
      const phrase = kw.includes(" ");
      if (phrase ? topics.some((x) => x.replace(/-/g, " ") === kw) : topicTok.has(kw)) hits += 2;
      if (phrase ? desc.includes(kw) : descTok.has(kw)) hits += 1;
      if (!phrase && nameTok.has(kw)) hits += 1;
    }
    if (r.language && s.langs?.includes(r.language)) hits += 0.75;
    if (hits > best.hits) best = { cat: t.key, sub: s.label, hits };
  }
  if (!best.hits) return { cat: "hackathon_sprinter", sub: "Experimental Prototypes", hits: 0 };
  return best;
}

const snippet = (d: string, words = 9) => {
  const clean = d.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
  // keep the first clause when it says enough ("A pocket three-body simulator: place three stars…")
  const first = clean.split(/\s*[:—–|]\s*|\.\s/)[0].replace(/\.$/, "").trim();
  const text = first.split(" ").length >= 3 ? first : clean.replace(/\.$/, "");
  const parts = text.split(" ");
  return parts.length <= words ? text : parts.slice(0, words).join(" ") + "…";
};
const endDot = (d: string) => (d.endsWith("…") ? d : d + ".");
const daysAgo = (iso: string) => (iso ? (Date.now() - new Date(iso).getTime()) / 864e5 : 9999);

function classify(repos: CompactRepo[], ctx: { username: string; adj: string; totalStars: number; commitTotal: number }): Classification {
  const scores = new Array(12).fill(0);
  const subW = new Map<string, number>();
  const tagged = repos.map((r) => {
    const c = classifyRepo(r);
    const recency = daysAgo(r.pushed_at) < 365 ? 1.25 : daysAgo(r.pushed_at) > 3 * 365 ? 0.8 : 1;
    const commitShare = ctx.commitTotal ? r.commits / ctx.commitTotal : 0;
    const w = (r.fork ? 0.25 : 1) * (1 + Math.log10(r.stars + 1)) * recency + commitShare * 8;
    const evidence = c.hits >= 1 ? 1 : 0.5; // weak guesses count half
    scores[KEYS.indexOf(c.cat)] += w * evidence;
    subW.set(c.sub, (subW.get(c.sub) ?? 0) + w * evidence);
    return { ...r, ...c, w };
  });
  // behaviour, not domain: these only ever add on top
  const own = tagged.filter((r) => !r.fork);
  const popular = own.filter((r) => r.stars >= 100).length;
  if (ctx.totalStars >= 1000 || popular >= 3) scores[10] += Math.max(...scores) * 0.55;
  const scrappy = own.filter((r) => r.stars < 5 && daysAgo(r.pushed_at) < 730).length;
  if (own.length >= 10 && scrappy / own.length > 0.6) scores[11] += Math.max(...scores) * 0.5;

  const max = Math.max(...scores) || 1;
  const domain_scores = scores.map((s) => +(s / max).toFixed(3));
  const primary = KEYS[domain_scores.indexOf(1)] ?? "hackathon_sprinter";
  const subcategories = [...subW.entries()].filter(([s]) => s !== "Fork Tinkerer").sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s]) => s);

  const isReadme = (r: { name: string }) => r.name.split("/").pop()!.toLowerCase() === ctx.username;
  const pool = (own.length ? own : tagged).filter((r) => !isReadme(r));
  // CORE: where your commits go (most-played), else your most-starred repo
  const core = [...pool].sort((a, b) =>
    (b.commits * 3 + Math.log10(b.stars + 1)) - (a.commits * 3 + Math.log10(a.stars + 1)))[0];
  // OUTLIER: a real project (described or starred) from the category you invest in least
  const JUNK = /codesandbox|create-react-app|bootstrapped with|created with|boilerplate|template|sandbox|playground|dotfiles|github\.io|^test|test repo|hello.?world|my first|learning|tutorial|homework|course/i;
  const tail = (n: string) => n.split("/").pop()!.toLowerCase();
  const realish = pool.filter((r) => core && tail(r.name) !== tail(core.name) && (r.description || r.stars >= 3) && !JUNK.test(`${r.name} ${r.description}`));
  const others = realish.filter((r) => r.cat !== primary && r.cat !== core?.cat && r.hits >= 1)
    .sort((a, b) => domain_scores[KEYS.indexOf(a.cat)] - domain_scores[KEYS.indexOf(b.cat)] || b.stars - a.stars);
  const anyOther = pool.filter((r) => core && tail(r.name) !== tail(core.name));
  const outlier = others[0] ?? [...realish].sort((a, b) => a.pushed_at.localeCompare(b.pushed_at))[0]
    ?? [...anyOther].sort((a, b) => b.stars - a.stars)[0];

  const coreWhy = core && core.commits >= 5 && ctx.commitTotal
    ? `${core.commits} of your last ${ctx.commitTotal} commits went here.`
    : "The repo the rest of the profile orbits around.";
  const core_repo = core
    ? { name: core.name, blurb: snippet(core.description || ""), category: core.cat,
      reason: `${core.description ? endDot(snippet(core.description)) + " " : ""}${coreWhy}` }
    : { name: "(no public repos)", blurb: "", reason: "A blank canvas. Or a very private person.", category: primary };
  const outlier_repo = outlier && tail(outlier.name) !== tail(core?.name ?? "")
    ? { name: outlier.name, blurb: snippet(outlier.description || ""), category: outlier.cat,
      reason: outlier.cat !== primary
        ? `${outlier.description ? endDot(snippet(outlier.description)) + " " : ""}Nothing else on the profile looks like it.`
        : `A relic from ${outlier.pushed_at.slice(0, 4)} that refuses to be archived.` }
    : { name: "(no side quests)", blurb: "", category: core_repo.category, reason: "All core, no detours. Respect." };

  return {
    primary_category: primary,
    subcategories: subcategories.length ? subcategories : [TAXONOMY[KEYS.indexOf(primary)].subs[0].label],
    core_repo, outlier_repo, domain_scores,
    vibe_persona: `${ctx.adj} ${PERSONA[primary]}`,
    roast_line: pick([
      `Builds ${LABEL[core_repo.category]} by day and ${LABEL[outlier_repo.category]} by night, and calls that a focus.`,
      `${repos.length} repos, one personality: ${core_repo.name}. Plus ${outlier_repo.name}, which we won't ask about.`,
      `Ships ${core_repo.name} like a professional, ships ${outlier_repo.name} like nobody's watching.`,
    ], ctx.username),
  };
}

// ---------- GitHub -> profile row ----------
// A pasted token often carries quotes, brackets or a newline: clean it.
const TOKEN = (Deno.env.get("GITHUB_TOKEN") ?? "").trim().replace(/^[<"']+|[>"']+$/g, "");
let tokenRejected = false;
function ghHeaders(): Record<string, string> {
  const h: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "gittwin" };
  if (TOKEN && !tokenRejected) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}
// Every GitHub call goes through here. If GitHub rejects the token (401), log it loudly and
// keep serving without it, so a bad secret can never take the app down mid-vote.
async function gh(url: string): Promise<Response> {
  const headers = ghHeaders();
  const res = await fetch(url, { headers });
  if (res.status === 401 && headers.Authorization) {
    if (!tokenRejected) console.error("GITHUB_TOKEN rejected by GitHub (401). Falling back to unauthenticated requests.");
    tokenRejected = true;
    const { Authorization: _drop, ...anon } = headers;
    return fetch(url, { headers: anon });
  }
  return res;
}

// ---------- deep reading: bio, profile README, and up to ~10 projects in one GraphQL call ----------
// (separate quota from REST; costs 1 point). Without a working token we fall back to raw README files.
const REPO_FIELDS = `nameWithOwner description isFork stargazerCount
  repositoryTopics(first:8){nodes{topic{name}}}
  r1:object(expression:"HEAD:README.md"){...on Blob{text}} r2:object(expression:"HEAD:readme.md"){...on Blob{text}} r3:object(expression:"HEAD:README.rst"){...on Blob{text}}
  pkg:object(expression:"HEAD:package.json"){...on Blob{text}} req:object(expression:"HEAD:requirements.txt"){...on Blob{text}}
  tree:object(expression:"HEAD:"){...on Tree{entries{name}}}`;
const own = (n: number, field: string) => `repositories(first:${n},isFork:false,privacy:PUBLIC,ownerAffiliations:OWNER,orderBy:{field:${field},direction:DESC}){nodes{...R}}`;
const DEEP_QUERY = `query($l:String!){user(login:$l){
  pinnedItems(first:6,types:REPOSITORY){nodes{...R}} recent:${own(4, "PUSHED_AT")} popular:${own(4, "STARGAZERS")}
  me:repository(name:$l){readme:object(expression:"HEAD:README.md"){...on Blob{text}}}
}} fragment R on Repository{${REPO_FIELDS}}`;

async function deepRead(username: string): Promise<{ docs: RepoDoc[]; profileReadme: string } | null> {
  if (!TOKEN || tokenRejected) return null;
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST", headers: { ...ghHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ query: DEEP_QUERY, variables: { l: username } }), signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) { console.error("deep read", username, res.status); return null; }
    const u = (await res.json()).data?.user; // a missing profile README comes back as a partial error: fine
    if (!u) return null;
    const docs = new Map<string, RepoDoc>();
    for (const r of [...(u.pinnedItems?.nodes ?? []), ...(u.recent?.nodes ?? []), ...(u.popular?.nodes ?? [])]) {
      if (!r?.nameWithOwner || r.isFork || docs.has(r.nameWithOwner) || r.nameWithOwner.toLowerCase() === `${username}/${username}`) continue;
      docs.set(r.nameWithOwner, {
        full: r.nameWithOwner, about: r.description ?? "", stars: r.stargazerCount ?? 0, deep: true,
        // deno-lint-ignore no-explicit-any
        topics: (r.repositoryTopics?.nodes ?? []).map((n: any) => n.topic.name),
        readme: r.r1?.text ?? r.r2?.text ?? r.r3?.text ?? "", pkg: r.pkg?.text ?? "", req: r.req?.text ?? "",
        // deno-lint-ignore no-explicit-any
        files: (r.tree?.entries ?? []).map((e: any) => e.name),
      });
    }
    return { docs: [...docs.values()], profileReadme: u.me?.readme?.text ?? "" };
  } catch (e) {
    console.error("deep read", username, String(e));
    return null;
  }
}
async function rawRead(full: string, c: CompactRepo): Promise<RepoDoc> {
  const get = async (f: string) => {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/${full}/HEAD/${f}`, { signal: AbortSignal.timeout(4000) });
      return r.ok ? await r.text() : "";
    } catch { return ""; }
  };
  const [readme, pkg] = await Promise.all([get("README.md"), get("package.json")]);
  return { full, about: c.description, topics: c.topics, readme, pkg, req: "", files: [], stars: c.stars, deep: true };
}

async function buildProfile(username: string, isSeed: boolean) {
  const headers = ghHeaders();
  const [uRes, rRes, commits, deep] = await Promise.all([
    gh(`https://api.github.com/users/${username}`),
    gh(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`),
    commitData(username, headers),
    deepRead(username),
  ]);
  if (uRes.status === 404) throw new HttpError(404, `GitHub user @${username} not found`);
  if ([403, 429].includes(uRes.status) || [403, 429].includes(rRes.status))
    throw new HttpError(429, "busy: GitHub rate limit hit, try again in a minute");
  if (!uRes.ok || !rRes.ok) throw new HttpError(uRes.status >= 500 || rRes.status >= 500 ? 503 : 502, `busy: GitHub API error (${uRes.status}/${rRes.status})`);
  const u = await uRes.json();
  const repos: Repo[] = await rRes.json();

  const own = repos.filter((r) => !r.fork);
  const langCounts = new Map<string, number>();
  for (const r of own) if (r.language) langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
  const langTotal = [...langCounts.values()].reduce((a, b) => a + b, 0);
  const top_languages: LangPct[] = [...langCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([lang, n]) => ({ lang, pct: Math.round((n / langTotal) * 100) }));
  const stars = own.reduce((s, r) => s + (r.stargazers_count ?? 0), 0);
  const created = new Date(u.created_at);
  const rh = commits.samples
    ? rhythm(commits.samples, "local")
    : rhythm(repos.filter((r) => r.pushed_at).map((r) => {
      const d = new Date(r.pushed_at!);
      return { hour: d.getUTCHours(), dow: d.getUTCDay() };
    }), "utc");

  // own repos + commit counts; then pull in up to 2 org/other repos you actually commit to
  const compact = compactRepos(repos);
  const byName = new Map(compact.map((c) => [`${username}/${c.name}`.toLowerCase(), c]));
  const external: string[] = [];
  for (const [full, n] of [...commits.perRepo.entries()].sort((a, b) => b[1] - a[1])) {
    const c = byName.get(full.toLowerCase());
    if (c) c.commits = n;
    else if (n >= 5 && external.length < 3) external.push(full);
  }
  const extRepos = await Promise.all(external.map(async (full) => {
    try {
      const r = await gh(`https://api.github.com/repos/${full}`);
      if (!r.ok) return null;
      const repo = await r.json();
      // reject mirrors/copies of someone's commits: must be an original repo, in an org or genuinely starred
      if (repo.fork || (repo.owner?.type !== "Organization" && (repo.stargazers_count ?? 0) < 50)) return null;
      const c = toCompact({ ...repo, fork: false }, repo.full_name);
      c.commits = commits.perRepo.get(full) ?? 0;
      return c;
    } catch {
      return null;
    }
  }));
  const analysed = [...compact, ...extRepos.filter((x): x is CompactRepo => !!x)];

  const c = classify(analysed, { username, adj: rh.adj, totalStars: stars, commitTotal: commits.total });

  // interests: read up to ~10 projects in depth, and the descriptions + topics of everything else
  const fullName = (r: CompactRepo) => (r.name.includes("/") ? r.name : `${u.login}/${r.name}`);
  const mineOnly = analysed.filter((r) => !r.fork);
  const docs: RepoDoc[] = deep?.docs ?? await Promise.all(
    [...mineOnly].sort((a, b) => b.pushed_at.localeCompare(a.pushed_at)).slice(0, 4).map((r) => rawRead(fullName(r), r)),
  );
  const have = new Set(docs.map((d) => d.full.toLowerCase()));
  for (const r of mineOnly) {
    if (!have.has(fullName(r).toLowerCase()))
      docs.push({ full: fullName(r), about: r.description, topics: r.topics, readme: "", pkg: "", req: "", files: [], stars: r.stars, deep: false });
  }
  const reading = readPerson(u.bio ?? "", deep?.profileReadme ?? "", docs);
  const embedding = c.domain_scores.map((x) => +Math.max(0.02, x).toFixed(3)); // floor: no zero vectors

  return {
    username,
    display_name: u.name ?? u.login,
    avatar_url: u.avatar_url,
    bio: u.bio,
    location: (u.location ?? "").trim() || null,
    company: (u.company ?? "").trim() || null,
    followers: u.followers ?? 0,
    github_created_at: u.created_at,
    account_age_years: +((Date.now() - created.getTime()) / (365.25 * 864e5)).toFixed(1),
    top_languages,
    coding_chronotype: rh.chrono,
    peak_hour: rh.peak,
    rhythm_window: rh.window,
    rhythm_tz: rh.tz,
    public_repos_count: u.public_repos ?? repos.length,
    total_stars: stars,
    primary_category: c.primary_category,
    subcategories: c.subcategories,
    core_repo: c.core_repo,
    outlier_repo: c.outlier_repo,
    vibe_persona: c.vibe_persona,
    roast_line: c.roast_line,
    classified_by: "rules",
    interests: reading.interests,
    themes: reading.themes,
    libs: reading.libs,
    projects: reading.projects,
    embedding: JSON.stringify(embedding),
    is_seed: isSeed,
    updated_at: new Date().toISOString(),
  };
}

const INTERESTS_SINCE = new Date("2026-12-23T09:09:00Z");
// Fetch-or-refresh. Keeps is_seed once true (a famous builder stays famous).
// Profiles that missed the commit signal (GitHub search busy) are retried after 30 min instead of 6 h.
async function ensureProfile(username: string, seedMode: boolean, force = false) {
  const { data: cached } = await db.from("dev_profiles").select("updated_at, is_seed, rhythm_tz").eq("username", username).maybeSingle();
  const ttl = cached?.rhythm_tz === "local" ? CACHE_MS : 30 * 60 * 1000;
  // Profiles saved before we read interests are read again once.
  const outdated = !!cached && new Date(cached.updated_at) < INTERESTS_SINCE;
  if (!force && cached && !outdated && Date.now() - new Date(cached.updated_at).getTime() < ttl && (!seedMode || cached.is_seed)) return;
  let fresh;
  try {
    fresh = await buildProfile(username, seedMode || cached?.is_seed === true);
  } catch (e) {
    // GitHub busy or flaky: an older reading beats an error screen.
    if (cached && !seedMode && e instanceof HttpError && e.status !== 404) return;
    throw e;
  }
  const { error } = await db.from("dev_profiles").upsert(fresh);
  if (error) throw error;
}

// ---------- gifts: from your twin's library (what they starred or built, that you haven't) ----------
type Gift = { owner: string; repo: string; url: string; stars: number; language: string | null; description: string | null; reason: string; source: "starred" | "built"; image?: string };
// deno-lint-ignore no-explicit-any
type GhRepo = any;

async function starred(username: string, n: number): Promise<GhRepo[]> {
  try {
    const res = await gh(`https://api.github.com/users/${username}/starred?per_page=${n}`);
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}
const repoTail = (full: string) => full.split("/").pop()!;

// Up to 3 repos picked by what YOU care about, plus the repos you both already starred.
async function twinLibrary(me: Profile, other: Profile, mine: GhRepo[], counts: Counts, pool: number): Promise<{ gifts: Gift[]; both: GhRepo[] }> {
  const at = `@${other.username}`;
  const mineSet = new Set(mine.map((r) => String(r.full_name).toLowerCase()));
  const theirs = await starred(other.username, 60);
  const both = theirs.filter((r) => mineSet.has(String(r.full_name).toLowerCase()) && !r.private).slice(0, 3);
  const byKey = new Map((me.interests as Interest[] ?? []).map((i) => [i.key, i]));
  // "because of your aera": the repo of yours behind that interest, if there is one
  const because = (key: string) => {
    const repo = byKey.get(key)?.evidence.find((e) => e.repo)?.repo;
    return repo ? `Because you built ${repoTail(repo)}.` : `Because you're into ${THEME[key].label}.`;
  };
  const best = (keys: string[]) => keys.filter((k) => byKey.has(k))
    .map((k) => ({ k, v: Math.min(byKey.get(k)!.weight, 4) ** 0.5 * rarity(k, counts, pool) })).sort((a, b) => b.v - a.v)[0];

  const fromStars = theirs.filter((r) => {
    const full = String(r.full_name).toLowerCase();
    return !r.private && !r.archived && !mineSet.has(full) && ![me.username, other.username].includes(r.owner?.login?.toLowerCase()) && (r.stargazers_count ?? 0) >= 20;
  }).map((r) => {
    const top = best(themesOf(`${r.description ?? ""}`, r.topics ?? []));
    return { r, top, s: (top?.v ?? 0) + 0.15 * Math.log10((r.stargazers_count ?? 0) + 1) };
  }).sort((a, b) => b.s - a.s);
  const gifts: Gift[] = [];
  const seen = new Set<string>();
  for (const { r, top } of fromStars) {
    if (gifts.length >= 2) break;
    if (!top && gifts.length) break; // a random recent star is a last resort
    if (top && seen.has(top.k) && fromStars.length > 8) continue; // two different interests beat two of the same
    if (top) seen.add(top.k);
    gifts.push({
      owner: r.owner.login, repo: r.name, url: r.html_url, stars: r.stargazers_count ?? 0, language: r.language ?? null,
      description: r.description ? clip(tidy(r.description), 160) : null, source: "starred",
      reason: top ? because(top.k) : `One of ${at}'s recent stars.`,
    });
  }
  // and one thing they made themselves
  const made = (other.projects as Project[] ?? []).filter((p) => !mineSet.has(p.name.toLowerCase()))
    .map((p) => ({ p, top: best(p.themes) })).sort((a, b) => (b.top?.v ?? 0) - (a.top?.v ?? 0) || b.p.stars - a.p.stars)[0];
  if (made) {
    gifts.splice(gifts.length && !made.top ? gifts.length : 0, 0, {
      owner: made.p.name.split("/")[0], repo: repoTail(made.p.name), url: made.p.url, stars: made.p.stars, language: null,
      description: made.p.about, source: "built", reason: made.top ? because(made.top.k) : `${at}'s own work.`,
    });
  }
  return { gifts: gifts.slice(0, 3), both };
}

// ---------- matching ----------
const jaccard = (a: string[], b: string[]) => {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / (new Set([...A, ...B]).size || 1);
};
// One curve for every score so a twin and a friend-compare read on the same scale.
// Checked on 259 real searches (Dec 28): two random developers land around 20, a typical twin around 67,
// a very close one above 80.
const WELL_KNOWN = 5000; // followers
const toScore = (x: number) => Math.round(99 * clamp(x) ** 1.2);
// How much a match can be trusted: nothing readable on the profile is a guess, one shared interest is thin.
const GUESS = 0.55, ONE_SHARED = 0.92, TWO_SHARED = 0.97;
type Pool = { counts: Counts; size: number };
const sharedLibs = (a: Profile, b: Profile) => Object.keys(a.libs ?? {}).filter((l) => (b.libs ?? {})[l] && !isCommonLib(l));
// What you care about weighs most, then what you build with and how.
function rerank(me: Profile, c: Profile, cos: number, pool: Pool) {
  const stack = 0.65 * cos + (c.outlier_repo?.category === me.outlier_repo.category ? 0.25 : 0) + 0.10 * jaccard(me.subcategories, c.subcategories);
  if (!me.interests?.length) return GUESS * stack; // nothing to read: fall back to the stack
  const { sim, shared } = interestMatch(me.interests, c.interests ?? [], pool.counts, pool.size);
  const trust = shared.length <= 1 ? ONE_SHARED : shared.length === 2 ? TWO_SHARED : 1;
  return trust * concreteness(shared) * languageFit(me.top_languages, c.top_languages, shared) * (0.60 * Math.sqrt(sim) + 0.34 * stack + 0.06 * Math.min(1, sharedLibs(me, c).length / 2));
}
const strip = (p: Profile) => {
  const { user_id: _u, terms_version: _tv, joined_at, dist: _d, outlier_category: _o, embedding: _e, theme_overlap: _t, near_rank: _n, theme_rank: _r, ...rest } = p;
  return { ...rest, joined: !!joined_at };
};
function bestOf(me: Profile, list: Profile[], pool: Pool) {
  if (!list?.length) return null;
  return list.map((c) => ({ c: strip(c), rr: rerank(me, c, 1 - Number(c.dist), pool) })).sort((a, b) => b.rr - a.rr)[0];
}
function cosine(a: number[], b: number[]) {
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; }
  return d / (Math.sqrt(na * nb) || 1);
}
const parseVec = (e: unknown): number[] => (typeof e === "string" ? JSON.parse(e) : (e as number[]));

type Kind = "twin" | "nemesis" | "compare";
const L = (k: string) => LABEL[k] ?? k;

// ---------- why you matched: every reason points at something real on both profiles ----------
type Side = { quote: string; repo: string | null; source: string; word?: string; image?: string } | null;
type Reason = { type: "interest" | "library" | "starred" | "outlier" | "core" | "place" | "rhythm" | "year"; title: string; short: string; mine: Side; theirs: Side };
const EV_ORDER = ["about", "bio", "profile", "readme", "topics", "name", "mention"];

function buildReasons(kind: Kind, me: Profile, other: Profile, pool: Pool, both: GhRepo[]): Reason[] {
  if (kind === "nemesis") return [];
  const at = `@${other.username}`;
  const used = new Set<string>();
  const evidence = (i: Interest): Side => {
    // a quote that contains the word itself convinces; a repo tagged with it needs explaining
    const says = (e: Evidence) => (e.quote.toLowerCase().includes(e.word.toLowerCase()) ? 0 : 10);
    const sorted = [...i.evidence].sort((a: Evidence, b: Evidence) => says(a) + EV_ORDER.indexOf(a.source) - says(b) - EV_ORDER.indexOf(b.source));
    const e = sorted.find((x) => !used.has(x.quote) && !x.quote.startsWith("#")) ?? sorted[0];
    used.add(e.quote);
    return { quote: e.quote, repo: e.repo, source: e.source, word: e.word };
  };
  const shared = interestMatch(me.interests ?? [], other.interests ?? [], pool.counts, pool.size).shared;
  const subjects = shared.filter((s) => THEME[s.key].human);
  // passions first; "you both use React" only fills in when there is little else
  const out: Reason[] = (subjects.length >= 2 ? subjects : [...subjects, ...shared.filter((s) => !THEME[s.key].human)]).slice(0, 3)
    .map((s) => ({ type: "interest", title: `You're both into ${THEME[s.key].label}`, short: THEME[s.key].short, mine: evidence(s.mine), theirs: evidence(s.theirs) }));
  const repoSide = (r: Profile): Side => ({ quote: r.blurb || r.name, repo: r.name, source: "about" });
  const real = (r: Profile) => !String(r.name).startsWith("(");
  if (me.outlier_repo.category === other.outlier_repo.category && real(me.outlier_repo) && real(other.outlier_repo))
    out.push({ type: "outlier", title: `Same kind of side project: ${L(me.outlier_repo.category)}`, short: L(me.outlier_repo.category), mine: repoSide(me.outlier_repo), theirs: repoSide(other.outlier_repo) });
  for (const l of sharedLibs(me, other).slice(0, 2))
    out.push({ type: "library", title: `You both build with ${l}`, short: l, mine: { quote: repoTail(me.libs[l][0]), repo: me.libs[l][0], source: "files" }, theirs: { quote: repoTail(other.libs[l][0]), repo: other.libs[l][0], source: "files" } });
  if (both.length)
    out.push({ type: "starred", title: `You both starred ${both.map((r) => r.name).join(", ")}`, short: both[0].name, mine: null, theirs: null });
  if (me.core_repo.category === other.core_repo.category && real(me.core_repo) && real(other.core_repo))
    out.push({ type: "core", title: `Your main projects are both ${L(me.core_repo.category)}`, short: L(me.core_repo.category), mine: repoSide(me.core_repo), theirs: repoSide(other.core_repo) });
  const city = (p: Profile) => String(p.location ?? "").split(",")[0].trim();
  if (city(me) && city(me).toLowerCase() === city(other).toLowerCase())
    out.push({ type: "place", title: `You're both in ${city(other)}`, short: city(other), mine: null, theirs: null });
  if (me.rhythm_tz === "local" && other.rhythm_tz === "local" && hourGap(me.peak_hour, other.peak_hour) <= 2)
    out.push({ type: "rhythm", title: `You both code around ${fmtHour(me.peak_hour)}`, short: me.coding_chronotype, mine: null, theirs: null });
  if (year(me.github_created_at) === year(other.github_created_at))
    out.push({ type: "year", title: `You both joined GitHub in ${year(me.github_created_at)}`, short: `Class of ${year(me.github_created_at)}`, mine: null, theirs: null });
  if (!out.length) out.push({ type: "core", title: `${L(me.core_repo.category)} meets ${L(other.core_repo.category)}`, short: L(other.core_repo.category), mine: repoSide(me.core_repo), theirs: { ...repoSide(other.core_repo)!, source: at } });
  return out.slice(0, 6);
}

function basePairing(kind: Kind, me: Profile, other: Profile, score: number, pool: Pool, lib: { gifts: Gift[]; both: GhRepo[] }) {
  const reasons = buildReasons(kind, me, other, pool, lib.both);
  const into = reasons.filter((r) => r.type === "interest");
  const gift = lib.gifts[0] ?? null;
  const same_core = me.core_repo.category === other.core_repo.category;
  const same_outlier = me.outlier_repo.category === other.outlier_repo.category;
  const shared_subcategories = (me.subcategories as string[]).filter((s) => other.subcategories.includes(s));
  const myCore = me.core_repo.category, theirCore = other.core_repo.category;
  const myOut = me.outlier_repo.category, theirOut = other.outlier_repo.category;
  const at = `@${other.username}`;

  let headline: string, archetype: string;
  if (kind === "nemesis") {
    headline = `${L(myCore)} vs ${L(theirCore)}. You'd disagree on everything.`;
    archetype = "Opposite Ends of the Stack";
  } else if (into.length) {
    headline = `You're both into ${into.slice(0, 2).map((r) => r.title.replace("You're both into ", "")).join(", and ")}`;
    archetype = into.slice(0, 2).map((r) => r.short).join(" × ");
  } else if (same_core && same_outlier) {
    headline = `You both anchor on ${L(myCore)}, with a shared detour into ${L(myOut)}`;
    archetype = `${L(myCore)} × ${L(myOut)}`;
  } else if (same_core) {
    headline = `You both anchor on ${L(myCore)}. Your detours split: ${L(myOut)} vs ${L(theirOut)}`;
    archetype = `${L(myCore)} Builders`;
  } else if (same_outlier) {
    headline = `Different day jobs, same secret obsession: ${L(myOut)}`;
    archetype = `Secret ${L(myOut)} Club`;
  } else {
    headline = `${L(myCore)} meets ${L(theirCore)}`;
    archetype = `${L(myCore)} × ${L(theirCore)}`;
  }

  const what = (r: Profile) => (r.blurb ? `${r.name} (${r.blurb.charAt(0).toLowerCase()}${r.blurb.slice(1)})` : r.name);
  const core_line = kind === "nemesis"
    ? `${what(me.core_repo)} vs ${what(other.core_repo)}. Zero overlap.`
    : same_core
    ? `${me.core_repo.name} and ${other.core_repo.name}: two takes on ${L(myCore)}.`
    : `You pour your commits into ${L(myCore)}; ${at} into ${L(theirCore)}.`;
  const noSide = (r: Profile) => String(r.name).startsWith("(");
  const outlier_line = noSide(me.outlier_repo) && noSide(other.outlier_repo)
    ? `Neither of you has a side quest. All core, all the time.`
    : noSide(other.outlier_repo)
    ? `You built ${what(me.outlier_repo)}; ${at} has no side quests at all.`
    : noSide(me.outlier_repo)
    ? `${at} built ${what(other.outlier_repo)}; you have no side quests at all.`
    : same_outlier
    ? `You built ${what(me.outlier_repo)}; ${at} built ${what(other.outlier_repo)}. Same detour.`
    : `You built ${what(me.outlier_repo)}; ${at} built ${what(other.outlier_repo)}.`;
  const gap = hourGap(me.peak_hour, other.peak_hour);
  const rhythm_line = gap <= 2
    ? `Both push most between ${me.rhythm_window}`
    : `You: ${me.rhythm_window} · ${at}: ${other.rhythm_window}`;

  const traits: string[] = [];
  if (kind !== "nemesis") {
    into.forEach((r) => traits.push(`Both into ${r.short.toLowerCase()}`));
    reasons.filter((r) => r.type === "library" || r.type === "starred").slice(0, 2).forEach((r) => traits.push(r.title.replace("You both", "Both")));
    if (!into.length) shared_subcategories.slice(0, 2).forEach((s) => traits.push(`Both into ${s}`));
    if (me.location && other.location && me.location.split(",")[0].trim().toLowerCase() === other.location.split(",")[0].trim().toLowerCase())
      traits.push(`Both in ${other.location.split(",")[0].trim()}`);
    if (gap <= 2) traits.push(`Same ${me.coding_chronotype} hours`);
    if (year(me.github_created_at) === year(other.github_created_at)) traits.push(`Both joined GitHub in ${year(me.github_created_at)}`);
    const ml = me.top_languages[0]?.lang, tl = other.top_languages[0]?.lang;
    if (ml && ml === tl) traits.push(`Both reach for ${ml} first`);
    if (traits.length < 2) traits.push(`Joined ${year(me.github_created_at)} vs ${year(other.github_created_at)}`);
  } else {
    traits.push(`Core: ${L(myCore)} vs ${L(theirCore)}`, `Outlier: ${L(myOut)} vs ${L(theirOut)}`);
    if (gap >= 6) traits.push(`${me.coding_chronotype} vs ${other.coding_chronotype}`);
    traits.push(`${me.top_languages[0]?.lang ?? "Mystery"} vs ${other.top_languages[0]?.lang ?? "Mystery"}`);
  }

  const seed = `${kind}:${me.username}:${other.username}`;
  const icebreaker = kind === "nemesis"
    ? pick([
      `${at} would never build ${me.core_repo.name}. You'd never build ${other.core_repo.name}. Perfect.`,
      `${at} is the merge conflict you were warned about.`,
    ], seed)
    : kind === "twin" && other.joined
    ? `${at} joined GitTwin too. Ask them about ${other.outlier_repo.name}.`
    : kind === "twin"
    ? pick([`You and ${at} would approve each other's PRs without reading them.`, `Tag ${at}. Worst case, they star ${me.core_repo.name}.`], seed)
    : same_outlier
    ? `You two finally have proof you're the same kind of weird.`
    : `Show ${at} ${me.outlier_repo.name}. See if they get it.`;

  return {
    kind, profile: other, score, archetype, headline, same_core, same_outlier, shared_subcategories,
    core_line, outlier_line, rhythm_line, gift, gifts: lib.gifts, reasons, shared_traits: [...new Set(traits)].slice(0, 4), icebreaker,
  };
}

// ---------- membership ----------
const TERMS = "2026-12-23";
// Who is signed in, according to GitHub. Only the identity record counts: user_metadata can be edited by the user.
async function signedIn(req: Request): Promise<{ id: string; username: string } | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (token.split(".").length !== 3) return null; // the publishable key, not a person
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;
  const gh = data.user.identities?.find((i) => i.provider === "github");
  const username = String(gh?.identity_data?.user_name ?? "").toLowerCase();
  return USERNAME_RE.test(username) ? { id: data.user.id, username } : null;
}
async function membership(req: Request, action: string) {
  const who = await signedIn(req);
  if (!who) return json({ error: "Please sign in with GitHub first" }, 401);
  if (action === "leave") {
    const { error } = await db.rpc("leave_pool", { p_username: who.username, p_user: who.id });
    if (error) throw error;
    return json({ username: who.username, joined: false });
  }
  if (action === "join") {
    await db.from("opt_outs").delete().eq("username", who.username);
    await ensureProfile(who.username, false);
    const { error } = await db.rpc("join_pool", { p_username: who.username, p_user: who.id, p_terms: TERMS });
    if (error) throw error;
    return json({ username: who.username, joined: true });
  }
  const { data } = await db.from("dev_profiles").select("joined_at").eq("username", who.username).maybeSingle();
  return json({ username: who.username, joined: !!data?.joined_at });
}

// ---------- reach: how many people here would have you in their top 5 ----------
// Used to invite someone to join, so it must be true. It is a lower bound: only the people closest to you are checked.
const REACH_TOP = 5, REACH_CHECK = 30, REACH_TTL = 10 * 60_000, REACH_MAX = 1000;
const REACH_COLS = "username, embedding, interests, libs, subcategories, outlier_repo, top_languages, joined_at, is_seed";
type Crowd = { at: number; people: { p: Profile; e: number[] }[]; pool: Pool; cut: Map<string, number> };
let crowd: Crowd | null = null;
async function loadCrowd(): Promise<Crowd> {
  if (crowd && Date.now() - crowd.at < REACH_TTL) return crowd;
  const { data, error } = await db.from("dev_profiles").select(REACH_COLS).or("is_seed.eq.true,joined_at.not.is.null").limit(REACH_MAX);
  if (error) throw error;
  const people = (data as unknown as Profile[]).map((p) => ({ p, e: parseVec(p.embedding) }));
  const counts: Counts = {};
  for (const { p } of people) for (const i of p.interests ?? []) counts[i.key] = (counts[i.key] ?? 0) + 1;
  return crowd = { at: Date.now(), people, pool: { counts, size: people.length }, cut: new Map() };
}
async function reach(username: string): Promise<number> {
  const [{ data: row }, c] = await Promise.all([
    db.from("dev_profiles").select(REACH_COLS).eq("username", username).maybeSingle(), loadCrowd(),
  ]);
  const me = row as unknown as Profile | null;
  if (!me?.interests?.length || c.people.length >= REACH_MAX) return 0; // nothing to go on, or not everyone was loaded
  const mine = parseVec(me.embedding);
  const others = c.people.filter((x) => x.p.username !== username)
    .map((x) => ({ x, rr: rerank(x.p, me, cosine(x.e, mine), c.pool) })).sort((a, b) => b.rr - a.rr).slice(0, REACH_CHECK);
  let n = 0;
  for (const { x, rr } of others) {
    const key = x.p.username;
    if (!c.cut.has(key)) {
      const best = c.people.filter((y) => y !== x && y.p.username !== username).map((y) => rerank(x.p, y.p, cosine(x.e, y.e), c.pool)).sort((a, b) => b - a);
      c.cut.set(key, best[REACH_TOP - 1] ?? 0);
    }
    if (rr > c.cut.get(key)!) n++;
  }
  return n;
}

// ---------- handler ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    if (typeof body.publish === "string") {
      if (!/^[0-9a-f-]{36}$/i.test(body.publish)) return json({ error: "bad id" }, 400);
      const { data: m } = await db.from("matches").select("user_a").eq("id", body.publish).maybeSingle();
      if (m) await db.from("feed").update({ a_name: m.user_a }).eq("match_id", body.publish).is("a_name", null);
      return json({ ok: true });
    }
    if (["join", "leave", "me"].includes(body.action)) return await membership(req, body.action);
    const norm = (x: unknown) => String(x ?? "").trim().replace(/^@/, "").toLowerCase();
    const username = norm(body.username);
    const vs = body.vs ? norm(body.vs) : null;
    if (body.action === "reach") return json({ n: USERNAME_RE.test(username) ? await reach(username) : 0 });
    // Adding people to the starter set needs the key from .env.local
    const seedKey = Deno.env.get("SEED_KEY");
    const trusted = !!seedKey && req.headers.get("x-seed-key") === seedKey;
    if ((body.seed_mode || body.reread) && !trusted) return json({ error: "Not allowed" }, 403);
    const seedMode = body.seed_mode === true;
    if (!USERNAME_RE.test(username)) return json({ error: "That doesn't look like a GitHub username" }, 400);
    if (vs && !USERNAME_RE.test(vs)) return json({ error: "That friend's username looks off" }, 400);
    if (vs === username) return json({ error: "Compare with someone else 😄" }, 400);

    const { data: gone } = await db.from("opt_outs").select("username").in("username", vs ? [username, vs] : [username]);
    if (gone?.length) return json({ error: `@${gone[0].username} asked not to be on GitTwin` }, 403);

    await Promise.all([ensureProfile(username, seedMode, seedMode && body.refresh === true), vs ? ensureProfile(vs, false) : null]);
    // Re-reads a stored profile without matching it (no new match, nothing on the feed).
    if (seedMode || body.reread === true) return json({ ok: true, username });

    const names = vs ? [username, vs] : [username];
    const { data: rows, error: pErr } = await db.from("dev_profiles").select("*").in("username", names);
    if (pErr) throw pErr;
    const meRow = rows!.find((r) => r.username === username);
    const me = strip(meRow);

    const { data: r, error: rpcErr } = await db.rpc("find_dev_twins", { target_username: username });
    if (rpcErr) throw rpcErr;
    const pool: Pool = { counts: r.theme_counts ?? {}, size: Number(r.pool_size) };
    const known = bestOf(me, r.famous, pool);
    const member = bestOf(me, r.room, pool);
    // The closest match wins. Someone who joined only wins a tie: they are here to meet people.
    const twin = member && toScore(member.rr) >= (known ? toScore(known.rr) : 0) ? member : known ?? member;
    if (!twin) return json({ error: "The pool is empty, run the seed script" }, 503);

    let compareRaw: { c: Profile; rr: number } | null = null;
    if (vs) {
      const vRow = rows!.find((x) => x.username === vs);
      const cos = cosine(parseVec(meRow.embedding), parseVec(vRow.embedding));
      compareRaw = { c: strip(vRow), rr: rerank(me, vRow, cos, pool) };
    }

    // nemesis: far away in stack AND with the least in common
    const far = ((r.far ?? [r.nemesis]) as Profile[]).map((c) => ({ c, sim: interestMatch(me.interests ?? [], c.interests ?? [], pool.counts, pool.size).sim }))
      .sort((a, b) => a.sim - b.sim || Number(b.c.dist) - Number(a.c.dist))[0].c;

    // each twin's library (stars + own projects), fetched in parallel
    const mine = await starred(username, 100);
    const none = { gifts: [], both: [] };
    const lib = (c: Profile | undefined) => (c ? twinLibrary(me, c, mine, pool.counts, pool.size) : Promise.resolve(none));
    const [twinLib, compareLib] = await Promise.all([lib(twin.c), lib(compareRaw?.c)]);

    const pairs = {
      twin: basePairing("twin", me, twin.c, toScore(twin.rr), pool, twinLib),
      nemesis: basePairing("nemesis", me, strip(far), toScore(Number(far.dist)), pool, none),
      compare: compareRaw ? basePairing("compare", me, compareRaw.c, toScore(compareRaw.rr), pool, compareLib) : null,
    };

    const main = pairs.compare ?? pairs.twin;
    // pictures for what the story shows: the projects that connected you, and their library
    const top = main.reasons[0];
    const shown = [top?.mine?.repo, top?.theirs?.repo, ...main.gifts.map((g) => `${g.owner}/${g.repo}`)].filter((x): x is string => !!x);
    const pics = await repoImages(shown, ghHeaders());
    for (const s of [top?.mine, top?.theirs]) if (s?.repo && pics.has(s.repo)) s.image = pics.get(s.repo);
    for (const g of main.gifts) g.image = pics.get(`${g.owner}/${g.repo}`);

    // log the headline match for the live ticker
    const { data: m } = await db.from("matches").insert({
      user_a: username, user_b: main.profile.username, similarity_score: main.score, shared_traits: main.shared_traits,
    }).select("id").single();
    if (m?.id) {
      await db.from("feed").insert({
        match_id: m.id,
        kind: main.kind,
        score: main.score,
        a_name: null,
        b_name: main.profile.is_seed && main.profile.followers >= WELL_KNOWN ? main.profile.username : null,
      });
    }

    return json({
      profile: me,
      twin: pairs.twin,
      nemesis: pairs.nemesis,
      compare: pairs.compare,
      rarity: { shared_outlier: Number(r.shared_outlier), pool_size: Number(r.pool_size) },
      match_id: m?.id ?? null,
    });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "Something broke on our side" }, 500);
  }
});
