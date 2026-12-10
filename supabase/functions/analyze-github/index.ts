// analyze-github: GitHub username -> AI-classified developer DNA -> pgvector twin + nemesis.
// Spotify's Audio Twin feels personal because it matches your top taste AND your outlier.
// We do the same: core repo + outlier repo, 12 domain scores in pgvector, and a re-rank
// that rewards a shared outlier (the rare overlap). AI is optional: if OPENAI_API_KEY is
// missing or slow (>5s), a deterministic keyword classifier returns the exact same shape.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const CACHE_MS = 6 * 60 * 60 * 1000;
const AI_TIMEOUT_MS = 5000;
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
    { label: "Fine-Tuning/Eval", kw: ["fine-tuning", "finetune", "finetuning", "lora", "eval", "evals", "llama", "transformer", "transformers", "gpt-2", "nanogpt", "neural"] },
  ] },
  { key: "devtools_cli", label: "Devtools & CLIs", persona: "Toolsmith", subs: [
    { label: "CLI Utilities", kw: ["cli", "command-line", "terminal", "tui", "shell", "dotfiles", "zsh", "bash"], langs: ["Shell"] },
    { label: "VS Code/IDE Plugins", kw: ["vscode", "vs code", "neovim", "nvim", "vim", "plugin", "extension", "emacs", "jetbrains", "editor"], langs: ["Vim Script", "Vim script", "Lua", "Emacs Lisp"] },
    { label: "Build Tools", kw: ["bundler", "build", "webpack", "vite", "esbuild", "rollup", "monorepo", "turbo", "package manager"] },
    { label: "Linters", kw: ["lint", "linter", "formatter", "prettier", "eslint", "ruff", "typecheck"] },
  ] },
  { key: "systems_infra", label: "Systems & Infra", persona: "Bare-Metal Monk", subs: [
    { label: "Docker/K8s", kw: ["docker", "kubernetes", "k8s", "helm", "terraform", "devops", "container", "containers", "cloud", "nix"] },
    { label: "Compilers/OS", kw: ["compiler", "kernel", "os", "interpreter", "vm", "emulator", "parser", "runtime", "linux", "language"], langs: ["C", "C++", "Zig", "Assembly"] },
    { label: "Networking", kw: ["network", "networking", "http", "tcp", "proxy", "dns", "protocol", "websocket", "ssh", "vpn"] },
    { label: "Database Internals", kw: ["database", "db", "sql", "redis", "postgres", "sqlite", "kv", "key-value", "storage"] },
  ] },
  { key: "data_ml", label: "Data & ML", persona: "Data Wrangler", subs: [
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
    { label: "Experimental Prototypes", kw: ["experiment", "experiments", "playground", "demo", "poc", "toy", "sandbox", "prototype", "test"] },
    { label: "Fork Tinkerer", kw: [] },
  ] },
];
const KEYS = TAXONOMY.map((t) => t.key);
const ALL_SUBS = TAXONOMY.flatMap((t) => t.subs.map((s) => s.label));
const catOfSub = new Map(TAXONOMY.flatMap((t) => t.subs.map((s) => [s.label, t.key] as const)));
const LABEL = Object.fromEntries(TAXONOMY.map((t) => [t.key, t.label]));
const PERSONA = Object.fromEntries(TAXONOMY.map((t) => [t.key, t.persona]));

// ---------- types ----------
type LangPct = { lang: string; pct: number };
type RepoPick = { name: string; reason: string; category: string };
type Classification = {
  primary_category: string; subcategories: string[]; core_repo: RepoPick; outlier_repo: RepoPick;
  domain_scores: number[]; vibe_persona: string; roast_line: string;
};
type Repo = {
  name: string; description: string | null; fork: boolean; language: string | null;
  stargazers_count: number; pushed_at: string | null; topics?: string[];
};
type CompactRepo = { name: string; description: string; language: string | null; topics: string[]; stars: number; fork: boolean; pushed_at: string };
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

function zodiac(d: Date) {
  const m = d.getUTCMonth() + 1, day = d.getUTCDate();
  const signs: [number, string][] = [
    [20, "♑ Capricorn"], [19, "♒ Aquarius"], [20, "♓ Pisces"], [20, "♈ Aries"], [21, "♉ Taurus"], [21, "♊ Gemini"],
    [22, "♋ Cancer"], [23, "♌ Leo"], [23, "♍ Virgo"], [23, "♎ Libra"], [22, "♏ Scorpio"], [22, "♐ Sagittarius"],
  ];
  return day < signs[m - 1][0] ? signs[m - 1][1] : signs[m % 12][1];
}

function chronotype(repos: Repo[]) {
  const pushes = repos.map((r) => r.pushed_at).filter(Boolean).map((p) => new Date(p!));
  if (!pushes.length) return { label: "12:00 PM Mystery Committer", peak: 12, adj: "Mystery" };
  const hist = new Array(24).fill(0);
  pushes.forEach((d) => hist[d.getUTCHours()]++);
  let peak = 0, best = -1;
  for (let h = 0; h < 24; h++) {
    const v = hist[(h + 23) % 24] + 2 * hist[h] + hist[(h + 1) % 24];
    if (v > best) { best = v; peak = h; }
  }
  const inPeak = pushes.filter((d) => d.getUTCHours() === peak);
  const minute = inPeak.length ? Math.round(inPeak.reduce((s, d) => s + d.getUTCMinutes(), 0) / inPeak.length) % 60 : 0;
  const weekend = pushes.filter((d) => [0, 6].includes(d.getUTCDay())).length / pushes.length;
  const [name, adj] = weekend >= 0.45 && pushes.length >= 5 ? ["Weekend Warrior", "Weekend"]
    : peak <= 3 ? ["Nocturnal Owl", "Midnight"]
    : peak <= 6 ? ["Dawn Deployer", "Dawn"]
    : peak <= 10 ? ["Espresso Committer", "Espresso"]
    : peak <= 16 ? ["9-to-5 Grinder", "9-to-5"]
    : peak <= 20 ? ["Golden Hour Hacker", "Golden Hour"]
    : ["Midnight Shipper", "Midnight"];
  return { label: `${fmtTime(peak, minute)} ${name}`, peak, adj };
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
  return chosen.map((r) => ({
    name: r.name,
    description: (r.description ?? "").slice(0, 140),
    language: r.language,
    topics: (r.topics ?? []).slice(0, 6),
    stars: r.stargazers_count,
    fork: r.fork,
    pushed_at: (r.pushed_at ?? "").slice(0, 10),
  }));
}

// ---------- deterministic fallback classifier ----------
function classifyRepo(r: CompactRepo): { cat: string; sub: string; hits: number } {
  const text = `${r.name} ${r.description} ${r.topics.join(" ")}`.toLowerCase().replace(/[_/]/g, " ");
  const tokens = new Set(text.split(/[^a-z0-9+#.\-]+/).flatMap((t) => [t, t.replace(/s$/, "")]));
  let best = { cat: "", sub: "", hits: 0 };
  for (const t of TAXONOMY) for (const s of t.subs) {
    let hits = 0;
    for (const kw of s.kw) if (kw.includes(" ") ? text.includes(kw) : tokens.has(kw)) hits++;
    if (r.language && s.langs?.includes(r.language)) hits += 0.75;
    if (hits > best.hits) best = { cat: t.key, sub: s.label, hits };
  }
  if (r.fork) return { cat: "hackathon_sprinter", sub: "Fork Tinkerer", hits: 1 };
  if (!best.hits) return { cat: "hackathon_sprinter", sub: "Experimental Prototypes", hits: 0 };
  return best;
}

function fallbackClassify(repos: CompactRepo[], ctx: { username: string; adj: string; totalStars: number }): Classification {
  const scores = new Array(12).fill(0);
  const subW = new Map<string, number>();
  const tagged = repos.map((r) => {
    const c = classifyRepo(r);
    const w = (r.fork ? 0.3 : 1) * (1 + Math.log10(r.stars + 1));
    scores[KEYS.indexOf(c.cat)] += w;
    subW.set(c.sub, (subW.get(c.sub) ?? 0) + w);
    return { ...r, ...c, w };
  });
  // behavioural signals
  if (ctx.totalStars >= 1000) scores[10] += Math.max(...scores) * 0.6;
  const lowStarShare = repos.filter((r) => !r.fork && r.stars < 5).length / (repos.length || 1);
  if (repos.length >= 10 && lowStarShare > 0.6) scores[11] += Math.max(...scores) * 0.5;

  const max = Math.max(...scores) || 1;
  const domain_scores = scores.map((s) => +(s / max).toFixed(3));
  const primary = KEYS[domain_scores.indexOf(1)] ?? "hackathon_sprinter";
  const subcategories = [...subW.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s]) => s);

  const own = tagged.filter((r) => !r.fork);
  const pool = own.length ? own : tagged;
  // core = your "most-played track": the most-starred own repo
  const core = [...pool].sort((a, b) => b.stars - a.stars)[0];
  // outlier: a repo from the category you invest in LEAST (but do touch)
  const others = pool.filter((r) => r.cat !== primary && r.cat !== core?.cat)
    .sort((a, b) => domain_scores[KEYS.indexOf(a.cat)] - domain_scores[KEYS.indexOf(b.cat)] || b.stars - a.stars);
  const outlier = others[0] ?? [...pool].sort((a, b) => a.pushed_at.localeCompare(b.pushed_at))[0] ?? core;

  const describe = (r: typeof core) => {
    if (!r?.description) return r?.language ? `An undocumented ${r.language} project` : "Undocumented, which is its own statement";
    const d = r.description.replace(/\.$/, "");
    return d.length <= 70 ? d : d.slice(0, 70).replace(/\s+\S*$/, "") + "…";
  };
  const end = (d: string) => (d.endsWith("…") ? d : d + ".");
  const core_repo = core
    ? { name: core.name, reason: `${end(describe(core))} The repo the rest of the profile orbits around.`, category: core.cat }
    : { name: "(no public repos)", reason: "A blank canvas. Or a very private person.", category: primary };
  const outlier_repo = outlier
    ? { name: outlier.name, reason: outlier.cat !== primary ? `${end(describe(outlier))} Nothing else on the profile looks like it.` : `A relic from ${outlier.pushed_at.slice(0, 4)} that refuses to be archived.`, category: outlier.cat }
    : core_repo;

  return {
    primary_category: primary,
    subcategories: subcategories.length ? subcategories : [TAXONOMY[KEYS.indexOf(primary)].subs[0].label],
    core_repo, outlier_repo, domain_scores,
    vibe_persona: `${ctx.adj} ${PERSONA[primary]}`,
    roast_line: pick([
      `Builds ${LABEL[primary]} by day and ${LABEL[outlier_repo.category]} by night, and calls that a focus.`,
      `${repos.length} repos, one personality: ${core_repo.name}. Plus ${outlier_repo.name}, which we won't ask about.`,
      `Ships ${core_repo.name} like a professional, ships ${outlier_repo.name} like nobody's watching.`,
    ], ctx.username),
  };
}

// ---------- AI classifier (OpenAI structured outputs) ----------
const repoPickSchema = {
  type: "object", additionalProperties: false, required: ["name", "reason", "category"],
  properties: { name: { type: "string" }, reason: { type: "string" }, category: { type: "string", enum: KEYS } },
};
const SCHEMA = {
  name: "dev_dna", strict: true,
  schema: {
    type: "object", additionalProperties: false,
    required: ["primary_category", "subcategories", "core_repo", "outlier_repo", "domain_scores", "vibe_persona", "roast_line"],
    properties: {
      primary_category: { type: "string", enum: KEYS },
      subcategories: { type: "array", items: { type: "string", enum: ALL_SUBS } },
      core_repo: repoPickSchema,
      outlier_repo: repoPickSchema,
      domain_scores: { type: "array", items: { type: "number" } },
      vibe_persona: { type: "string" },
      roast_line: { type: "string" },
    },
  },
};
const SYSTEM = `You classify a GitHub developer like Spotify Wrapped classifies a listener: one core taste and one outlier.
Taxonomy (domain_scores MUST have exactly 12 numbers 0.0-1.0 in this order):
${TAXONOMY.map((t, i) => `${i + 1}. ${t.key}: ${t.subs.map((s) => s.label).join(", ")}`).join("\n")}
Rules:
- Score from evidence across ALL repos, weighting stars and recent pushes. primary_category = highest score.
- subcategories: 2-3 labels from the taxonomy that best describe them.
- core_repo: the repo that best represents their main work. name must be copied exactly from the input.
- outlier_repo: the repo most UNLIKE the rest of their work (Spotify's "outlier song"), from a different category than primary_category whenever one exists. name copied exactly from the input. category = that repo's own category.
- reason: max 14 words, specific to what the repo does, playful.
- vibe_persona: 2-4 words, use the chronotype hint, e.g. "Midnight AI Tinkerer".
- roast_line: one playful Wrapped-style sentence (max 20 words) about their repo habits only. Never about looks, identity, employer or personal life.`;

async function aiClassify(username: string, bio: string | null, chrono: string, langs: LangPct[], repos: CompactRepo[]): Promise<Classification | null> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key || !repos.length) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini",
        temperature: 0.2,
        response_format: { type: "json_schema", json_schema: SCHEMA },
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: JSON.stringify({ username, bio, chronotype: chrono, top_languages: langs, repos }) },
        ],
      }),
    });
    if (!res.ok) { console.error("openai", res.status, await res.text()); return null; }
    const data = await res.json();
    return JSON.parse(data.choices?.[0]?.message?.content ?? "null");
  } catch (e) {
    console.error("openai fallback:", (e as Error).name);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Never trust the model blindly: repo names must exist, vector must be 12 finite numbers.
function sanitize(ai: Classification | null, fb: Classification, repos: CompactRepo[]): { c: Classification; by: "ai" | "fallback" } {
  if (!ai) return { c: fb, by: "fallback" };
  const names = new Map(repos.map((r) => [r.name.toLowerCase(), r.name]));
  const fixPick = (p: RepoPick | undefined, alt: RepoPick): RepoPick => {
    const real = p && names.get(String(p.name).toLowerCase());
    return real && KEYS.includes(p!.category) ? { name: real, reason: String(p!.reason).slice(0, 120), category: p!.category } : alt;
  };
  let scores = Array.isArray(ai.domain_scores) ? ai.domain_scores.slice(0, 12).map((x) => clamp(Number(x))) : [];
  if (scores.length !== 12 || Math.max(...scores) === 0) scores = fb.domain_scores;
  const primary = KEYS.includes(ai.primary_category) ? ai.primary_category : KEYS[scores.indexOf(Math.max(...scores))];
  const subs = (ai.subcategories ?? []).filter((s) => ALL_SUBS.includes(s)).slice(0, 3);
  return {
    by: "ai",
    c: {
      primary_category: primary,
      subcategories: subs.length >= 2 ? subs : fb.subcategories,
      core_repo: fixPick(ai.core_repo, fb.core_repo),
      outlier_repo: fixPick(ai.outlier_repo, fb.outlier_repo),
      domain_scores: scores,
      vibe_persona: String(ai.vibe_persona || fb.vibe_persona).slice(0, 40),
      roast_line: String(ai.roast_line || fb.roast_line).slice(0, 160),
    },
  };
}

// ---------- GitHub -> profile row ----------
async function buildProfile(username: string, isSeed: boolean) {
  const token = Deno.env.get("GITHUB_TOKEN");
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "gittwin" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const [uRes, rRes] = await Promise.all([
    fetch(`https://api.github.com/users/${username}`, { headers }),
    fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers }),
  ]);
  if (uRes.status === 404) throw new HttpError(404, "GitHub user not found");
  if ([403, 429].includes(uRes.status) || [403, 429].includes(rRes.status))
    throw new HttpError(429, "GitHub rate limit hit, try again in a minute");
  if (!uRes.ok || !rRes.ok) throw new HttpError(502, "GitHub API error");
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
  const chrono = chronotype(repos);
  const compact = compactRepos(repos);

  const fb = fallbackClassify(compact, { username, adj: chrono.adj, totalStars: stars });
  const ai = await aiClassify(username, u.bio, chrono.label, top_languages, compact);
  const { c, by } = sanitize(ai, fb, compact);
  // floor keeps cosine defined (no zero vectors)
  const embedding = c.domain_scores.map((x) => +Math.max(0.02, x).toFixed(3));

  return {
    username,
    display_name: u.name ?? u.login,
    avatar_url: u.avatar_url,
    bio: u.bio,
    location: (u.location ?? "").trim() || "Somewhere in the Cloud",
    github_created_at: u.created_at,
    account_age_years: +((Date.now() - created.getTime()) / (365.25 * 864e5)).toFixed(1),
    zodiac_sign: zodiac(created),
    top_languages,
    coding_chronotype: chrono.label,
    peak_hour: chrono.peak,
    public_repos_count: u.public_repos ?? repos.length,
    total_stars: stars,
    primary_category: c.primary_category,
    subcategories: c.subcategories,
    core_repo: c.core_repo,
    outlier_repo: c.outlier_repo,
    vibe_persona: c.vibe_persona,
    roast_line: c.roast_line,
    classified_by: by,
    embedding: JSON.stringify(embedding),
    is_seed: isSeed,
    updated_at: new Date().toISOString(),
  };
}

// ---------- matching ----------
const jaccard = (a: string[], b: string[]) => {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / (new Set([...A, ...B]).size || 1);
};

function pairing(kind: "twin" | "nemesis", me: Profile, other: Profile, score: number) {
  const same_core = me.core_repo.category === other.core_repo.category;
  const same_outlier = me.outlier_repo.category === other.outlier_repo.category;
  const shared_subcategories = (me.subcategories as string[]).filter((s) => other.subcategories.includes(s));
  const L = (k: string) => LABEL[k] ?? k;
  const myCore = me.core_repo.category, theirCore = other.core_repo.category;
  const myOut = me.outlier_repo.category, theirOut = other.outlier_repo.category;

  let headline: string;
  if (kind === "nemesis") headline = `${L(myCore)} vs ${L(theirCore)}. You'd disagree on everything.`;
  else if (same_core && same_outlier) headline = `You both anchor on ${L(myCore)}, with a shared detour into ${L(myOut)}`;
  else if (same_core) headline = `You both anchor on ${L(myCore)}. Your detours split: ${L(myOut)} vs ${L(theirOut)}`;
  else if (same_outlier) headline = `Different day jobs, same secret obsession: ${L(myOut)}`;
  else headline = `${L(myCore)} meets ${L(theirCore)}. The closest DNA in the room`;

  const traits: string[] = [];
  if (kind === "twin") {
    shared_subcategories.slice(0, 2).forEach((s) => traits.push(`Both into ${s}`));
    if (hourGap(me.peak_hour, other.peak_hour) <= 2) traits.push(`Both push around ${fmtTime(other.peak_hour)} UTC`);
    if (year(me.github_created_at) === year(other.github_created_at)) traits.push(`Both joined GitHub in ${year(me.github_created_at)}`);
    if (me.zodiac_sign === other.zodiac_sign) traits.push(`Both ${me.zodiac_sign}s`);
    const ml = me.top_languages[0]?.lang, tl = other.top_languages[0]?.lang;
    if (ml && ml === tl) traits.push(`Both reach for ${ml} first`);
    if (traits.length < 3) traits.push(`Joined ${year(me.github_created_at)} vs ${year(other.github_created_at)}`);
    if (traits.length < 3) traits.push(`${me.public_repos_count} vs ${other.public_repos_count} public repos`);
  } else {
    traits.push(`Core: ${L(myCore)} vs ${L(theirCore)}`);
    traits.push(`Outlier: ${L(myOut)} vs ${L(theirOut)}`);
    traits.push(`Peaks at ${fmtTime(me.peak_hour)} vs ${fmtTime(other.peak_hour)} UTC`);
    traits.push(`${me.total_stars.toLocaleString("en-US")} vs ${other.total_stars.toLocaleString("en-US")} stars`);
  }

  const seed = `${kind}:${me.username}:${other.username}`;
  const icebreaker = kind === "twin"
    ? same_outlier
      ? pick([
        `Ask @${other.username} about ${other.outlier_repo.name}. You built ${me.outlier_repo.name} for the same reason.`,
        `Nobody else gets why you built ${me.outlier_repo.name}. @${other.username} built ${other.outlier_repo.name}.`,
      ], seed)
      : pick([
        `@${other.username} built ${other.core_repo.name}, you built ${me.core_repo.name}. Compare notes.`,
        `You and @${other.username} would approve each other's PRs without reading them.`,
      ], seed)
    : pick([
      `@${other.username} would never build ${me.core_repo.name}. You'd never build ${other.core_repo.name}. Perfect.`,
      `When you open ${me.core_repo.name}, @${other.username} closes the tab.`,
      `@${other.username} is the merge conflict you were warned about.`,
    ], seed);

  return { profile: other, score, headline, same_core, same_outlier, shared_subcategories, shared_traits: [...new Set(traits)].slice(0, 4), icebreaker };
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

    const { data: cached } = await db.from("dev_profiles").select("updated_at, is_seed").eq("username", username).maybeSingle();
    if (!cached || Date.now() - new Date(cached.updated_at).getTime() >= CACHE_MS) {
      const fresh = await buildProfile(username, seedMode || cached?.is_seed === true);
      const { error } = await db.from("dev_profiles").upsert(fresh);
      if (error) throw error;
    }
    const { data: profile, error: pErr } = await db.from("dev_profiles").select("*").eq("username", username).single();
    if (pErr) throw pErr;
    delete profile.embedding;
    delete profile.outlier_category;

    // pgvector does retrieval; we re-rank the 15 nearest so a shared OUTLIER wins ties.
    const { data: r, error: rpcErr } = await db.rpc("find_dev_twins", { target_username: username });
    if (rpcErr) throw rpcErr;
    const candidates: Profile[] = r?.candidates ?? [];
    if (!candidates.length) return json({ error: "The pool is empty, seed it first" }, 503);

    const ranked = candidates.map((c) => {
      const cos = 1 - Number(c.dist);
      const rr = 0.65 * cos
        + (c.outlier_repo?.category === profile.outlier_repo.category ? 0.25 : 0)
        + 0.10 * jaccard(profile.subcategories, c.subcategories);
      return { c, rr };
    }).sort((a, b) => b.rr - a.rr);
    const best = ranked[0];
    const strip = (p: Profile) => { const { dist: _d, outlier_category: _o, ...rest } = p; return rest; };
    const twinScore = Math.round(55 + 44 * clamp((best.rr - 0.25) / 0.7));
    const nemScore = Math.round(55 + 44 * clamp(Number(r.nemesis.dist)));

    const twin = pairing("twin", profile, strip(best.c), twinScore);
    const nemesis = pairing("nemesis", profile, strip(r.nemesis), nemScore);
    const tp = twin.profile;
    const twin_pick = twin.same_outlier
      ? { username: tp.username, repo: tp.outlier_repo.name, reason: `Their outlier, from the same strange corner as yours. ${tp.outlier_repo.reason}` }
      : { username: tp.username, repo: tp.core_repo.name, reason: tp.core_repo.reason };

    let match_id: string | null = null;
    if (!seedMode) {
      const { data: m } = await db.from("matches").insert({
        user_a: username, user_b: tp.username, similarity_score: twinScore, shared_traits: twin.shared_traits,
      }).select("id").single();
      match_id = m?.id ?? null;
    }

    return json({
      profile, twin, nemesis, twin_pick,
      rarity: { shared_outlier: Number(r.shared_outlier), pool_size: Number(r.pool_size) },
      match_id,
    });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "Something broke on our side" }, 500);
  }
});
