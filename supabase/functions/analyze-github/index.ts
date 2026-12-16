// analyze-github: GitHub username -> developer DNA -> pgvector twin + nemesis.
// Spotify's Audio Twin feels personal because it matches your top taste AND your outlier.
// We do the same: core repo (where your commits go) + outlier repo (your odd side project),
// 12 domain scores in pgvector, and a re-rank that rewards a shared outlier.
// Rules-based on purpose: no AI keys, no rate limits, same answer every time during a live vote.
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

async function buildProfile(username: string, isSeed: boolean) {
  const headers = ghHeaders();
  const [uRes, rRes, commits] = await Promise.all([
    gh(`https://api.github.com/users/${username}`),
    gh(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`),
    commitData(username, headers),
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
    embedding: JSON.stringify(embedding),
    is_seed: isSeed,
    updated_at: new Date().toISOString(),
  };
}

// Fetch-or-refresh. Keeps is_seed once true (a famous builder stays famous).
// Profiles that missed the commit signal (GitHub search busy) are retried after 30 min instead of 6 h.
async function ensureProfile(username: string, seedMode: boolean, force = false) {
  const { data: cached } = await db.from("dev_profiles").select("updated_at, is_seed, rhythm_tz").eq("username", username).maybeSingle();
  const ttl = cached?.rhythm_tz === "local" ? CACHE_MS : 30 * 60 * 1000;
  if (!force && cached && Date.now() - new Date(cached.updated_at).getTime() < ttl && (!seedMode || cached.is_seed)) return;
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

// ---------- gift: a repo your twin built or starred that you haven't ----------
type Gift = { owner: string; repo: string; url: string; stars: number; language: string | null; description: string | null; reason: string; source: "starred" | "built" };
// deno-lint-ignore no-explicit-any
type GhRepo = any;

async function starredSet(username: string): Promise<Set<string>> {
  try {
    const res = await gh(`https://api.github.com/users/${username}/starred?per_page=100`);
    if (!res.ok) return new Set();
    return new Set((await res.json()).map((r: GhRepo) => String(r.full_name).toLowerCase()));
  } catch {
    return new Set();
  }
}

// who = how the card refers to the other person ("Your twin", "@friend")
async function findGift(me: Profile, other: Profile, mine: Set<string>): Promise<Gift | null> {
  const who = `@${other.username}`;
  const headers = ghHeaders();
  const toGift = (r: GhRepo, source: Gift["source"], reason: string): Gift => ({
    owner: r.owner.login, repo: r.name, url: r.html_url, stars: r.stargazers_count ?? 0,
    language: r.language ?? null, description: r.description ?? null, reason, source,
  });
  try {
    const res = await gh(`https://api.github.com/users/${other.username}/starred?per_page=50`);
    const starred: GhRepo[] = res.ok ? await res.json() : [];
    const wanted = [me.outlier_repo.category, me.core_repo.category];
    let best: { r: GhRepo; s: number; cat: string } | null = null;
    for (const r of starred) {
      const full = String(r.full_name).toLowerCase();
      if (r.owner?.login?.toLowerCase() === me.username || mine.has(full) || r.archived || (r.stargazers_count ?? 0) < 20) continue;
      const { cat } = classifyRepo({
        name: r.name, description: (r.description ?? "").slice(0, 140), language: r.language,
        topics: (r.topics ?? []).slice(0, 6), stars: r.stargazers_count, fork: false, pushed_at: "", commits: 0,
      });
      const s = (cat === wanted[0] ? 3 : cat === wanted[1] ? 2 : 0) + 0.4 * Math.log10((r.stargazers_count ?? 0) + 1);
      if (!best || s > best.s) best = { r, s, cat };
    }
    if (best) {
      const by = `@${best.r.owner?.login ?? "someone"}`;
      const why = best.cat === wanted[0]
        ? `Made by ${by}, starred by ${who}. Fits your ${LABEL[best.cat]} side quest.`
        : best.cat === wanted[1]
        ? `Made by ${by}, starred by ${who}. Right in your ${LABEL[best.cat]} wheelhouse.`
        : `Made by ${by}. One of ${who}'s recent stars you haven't found yet.`;
      return toGift(best.r, "starred", why);
    }
    // no usable stars: gift one of their own repos instead
    const repoName = me.outlier_repo.category === other.outlier_repo.category ? other.outlier_repo.name : other.core_repo.name;
    const path = repoName.includes("/") ? repoName : `${other.username}/${repoName}`;
    const rr = await gh(`https://api.github.com/repos/${path}`);
    if (!rr.ok) return null;
    return toGift(await rr.json(), "built", `Built by ${who}. ${other.outlier_repo.name === repoName ? other.outlier_repo.reason : other.core_repo.reason}`);
  } catch {
    return null;
  }
}

// ---------- matching ----------
const jaccard = (a: string[], b: string[]) => {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / (new Set([...A, ...B]).size || 1);
};
// One curve for every score so a twin and a friend-compare read on the same scale.
const ROOM_MIN = 80;
const toScore = (x: number) => Math.round(99 * Math.sqrt(clamp(x)));
const rerank = (me: Profile, c: Profile, cos: number) =>
  0.65 * cos + (c.outlier_repo?.category === me.outlier_repo.category ? 0.25 : 0) + 0.10 * jaccard(me.subcategories, c.subcategories);
const strip = (p: Profile) => {
  const { dist: _d, outlier_category: _o, embedding: _e, ...rest } = p;
  return rest;
};
function bestOf(me: Profile, list: Profile[]) {
  if (!list?.length) return null;
  return list.map((c) => ({ c: strip(c), rr: rerank(me, c, 1 - Number(c.dist)) })).sort((a, b) => b.rr - a.rr)[0];
}
function cosine(a: number[], b: number[]) {
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; }
  return d / (Math.sqrt(na * nb) || 1);
}
const parseVec = (e: unknown): number[] => (typeof e === "string" ? JSON.parse(e) : (e as number[]));

type Kind = "room" | "famous" | "nemesis" | "compare";
const L = (k: string) => LABEL[k] ?? k;

function basePairing(kind: Kind, me: Profile, other: Profile, score: number, gift: Gift | null) {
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
    shared_subcategories.slice(0, 2).forEach((s) => traits.push(`Both into ${s}`));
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
    : kind === "room"
    ? `${at} is here today. Go ask them about ${other.outlier_repo.name}.`
    : kind === "famous"
    ? pick([`You and ${at} would approve each other's PRs without reading them.`, `Tag ${at}. Worst case, they star ${me.core_repo.name}.`], seed)
    : same_outlier
    ? `You two finally have proof you're the same kind of weird.`
    : `Show ${at} ${me.outlier_repo.name}. See if they get it.`;

  return {
    kind, profile: other, score, archetype, headline, same_core, same_outlier, shared_subcategories,
    core_line, outlier_line, rhythm_line, gift, shared_traits: [...new Set(traits)].slice(0, 4), icebreaker,
  };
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
    const norm = (x: unknown) => String(x ?? "").trim().replace(/^@/, "").toLowerCase();
    const username = norm(body.username);
    const vs = body.vs ? norm(body.vs) : null;
    const seedMode = body.seed_mode === true;
    if (!USERNAME_RE.test(username)) return json({ error: "That doesn't look like a GitHub username" }, 400);
    if (vs && !USERNAME_RE.test(vs)) return json({ error: "That friend's username looks off" }, 400);
    if (vs === username) return json({ error: "Compare with someone else 😄" }, 400);

    await Promise.all([ensureProfile(username, seedMode, seedMode && body.refresh === true), vs ? ensureProfile(vs, false) : null]);
    if (seedMode) return json({ ok: true, username });

    const names = vs ? [username, vs] : [username];
    const { data: rows, error: pErr } = await db.from("dev_profiles").select("*").in("username", names);
    if (pErr) throw pErr;
    const meRow = rows!.find((r) => r.username === username);
    const me = strip(meRow);

    const { data: r, error: rpcErr } = await db.rpc("find_dev_twins", { target_username: username });
    if (rpcErr) throw rpcErr;
    const famous = bestOf(me, r.famous);
    // Only call someone your community twin if they are genuinely close. A tiny pool's
    // "best of 4" is not a twin.
    const roomBest = bestOf(me, r.room);
    const room = roomBest && toScore(roomBest.rr) >= ROOM_MIN ? roomBest : null;
    if (!famous) return json({ error: "The famous pool is empty, run the seed script" }, 503);

    let compareRaw: { c: Profile; rr: number } | null = null;
    if (vs) {
      const vRow = rows!.find((x) => x.username === vs);
      const cos = cosine(parseVec(meRow.embedding), parseVec(vRow.embedding));
      compareRaw = { c: strip(vRow), rr: rerank(me, vRow, cos) };
    }

    // gifts (twin-ish pairings only), fetched in parallel
    const mine = await starredSet(username);
    const [roomGift, famousGift, compareGift] = await Promise.all([
      room ? findGift(me, room.c, mine) : null,
      findGift(me, famous.c, mine),
      compareRaw ? findGift(me, compareRaw.c, mine) : null,
    ]);

    const pairs: Record<string, ReturnType<typeof basePairing>> = {
      famous: basePairing("famous", me, famous.c, toScore(famous.rr), famousGift),
      nemesis: basePairing("nemesis", me, strip(r.nemesis), toScore(Number(r.nemesis.dist)), null),
    };
    if (room) pairs.room = basePairing("room", me, room.c, toScore(room.rr), roomGift);
    if (compareRaw) pairs.compare = basePairing("compare", me, compareRaw.c, toScore(compareRaw.rr), compareGift);

    // log the headline match for the live ticker
    const main = pairs.compare ?? pairs.room ?? pairs.famous;
    const { data: m } = await db.from("matches").insert({
      user_a: username, user_b: main.profile.username, similarity_score: main.score, shared_traits: main.shared_traits,
    }).select("id").single();
    if (m?.id) {
      await db.from("feed").insert({
        match_id: m.id,
        kind: main.kind,
        score: main.score,
        a_name: null,
        b_name: main.profile.is_seed ? main.profile.username : null,
      });
    }

    return json({
      profile: me,
      room_twin: pairs.room ?? null,
      famous_twin: pairs.famous,
      nemesis: pairs.nemesis,
      compare: pairs.compare ?? null,
      rarity: { shared_outlier: Number(r.shared_outlier), pool_size: Number(r.pool_size) },
      match_id: m?.id ?? null,
    });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "Something broke on our side" }, 500);
  }
});
