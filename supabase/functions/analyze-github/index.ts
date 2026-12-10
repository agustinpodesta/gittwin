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

// ---------- coding rhythm ----------
// Prefer real LOCAL hours from commit timezone offsets (search API keeps "+09:00");
// fall back to repo pushed_at in UTC. Without this, a Seoul dev coding at 11 AM looks like a 2 AM owl.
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

async function commitSamples(username: string, headers: Record<string, string>): Promise<Sample[] | null> {
  try {
    const res = await fetch(
      `https://api.github.com/search/commits?q=author:${username}&sort=author-date&order=desc&per_page=100`,
      { headers },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const out: Sample[] = [];
    let explicit = 0;
    for (const it of data.items ?? []) {
      const d: string = it.commit?.author?.date ?? "";
      const m = d.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):\d{2}:\d{2}(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/);
      if (!m) continue;
      if (m[3] !== "Z" && m[3] !== "+00:00") explicit++;
      out.push({ hour: Number(m[2]), dow: new Date(`${m[1]}T12:00:00Z`).getUTCDay() });
    }
    // only trust it as "local" if offsets are really present (a UTC-only list tells us nothing new)
    return out.length >= 5 && explicit / out.length >= 0.5 ? out : null;
  } catch {
    return null;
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
function ghHeaders(): Record<string, string> {
  const token = Deno.env.get("GITHUB_TOKEN");
  const h: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "gittwin" };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function buildProfile(username: string, isSeed: boolean) {
  const headers = ghHeaders();
  const [uRes, rRes, commits] = await Promise.all([
    fetch(`https://api.github.com/users/${username}`, { headers }),
    fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers }),
    commitSamples(username, headers),
  ]);
  if (uRes.status === 404) throw new HttpError(404, `GitHub user @${username} not found`);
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
  const rh = commits
    ? rhythm(commits, "local")
    : rhythm(repos.filter((r) => r.pushed_at).map((r) => {
      const d = new Date(r.pushed_at!);
      return { hour: d.getUTCHours(), dow: d.getUTCDay() };
    }), "utc");
  const compact = compactRepos(repos);

  const fb = fallbackClassify(compact, { username, adj: rh.adj, totalStars: stars });
  const ai = await aiClassify(username, u.bio, `${rh.chrono}, most active ${rh.window}`, top_languages, compact);
  const { c, by } = sanitize(ai, fb, compact);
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
    classified_by: by,
    embedding: JSON.stringify(embedding),
    is_seed: isSeed,
    updated_at: new Date().toISOString(),
  };
}

// Fetch-or-refresh. Keeps is_seed once true (a famous builder stays famous).
async function ensureProfile(username: string, seedMode: boolean) {
  const { data: cached } = await db.from("dev_profiles").select("updated_at, is_seed").eq("username", username).maybeSingle();
  if (cached && Date.now() - new Date(cached.updated_at).getTime() < CACHE_MS && (!seedMode || cached.is_seed)) return;
  const fresh = await buildProfile(username, seedMode || cached?.is_seed === true);
  const { error } = await db.from("dev_profiles").upsert(fresh);
  if (error) throw error;
}

// ---------- gift: a repo your twin built or starred that you haven't ----------
type Gift = { owner: string; repo: string; url: string; stars: number; language: string | null; description: string | null; reason: string; source: "starred" | "built" };
// deno-lint-ignore no-explicit-any
type GhRepo = any;

async function starredSet(username: string): Promise<Set<string>> {
  try {
    const res = await fetch(`https://api.github.com/users/${username}/starred?per_page=100`, { headers: ghHeaders() });
    if (!res.ok) return new Set();
    return new Set((await res.json()).map((r: GhRepo) => String(r.full_name).toLowerCase()));
  } catch {
    return new Set();
  }
}

// who = how the card refers to the other person ("Your twin", "@friend")
async function findGift(me: Profile, other: Profile, mine: Set<string>, who = "Your twin"): Promise<Gift | null> {
  const headers = ghHeaders();
  const toGift = (r: GhRepo, source: Gift["source"], reason: string): Gift => ({
    owner: r.owner.login, repo: r.name, url: r.html_url, stars: r.stargazers_count ?? 0,
    language: r.language ?? null, description: r.description ?? null, reason, source,
  });
  try {
    const res = await fetch(`https://api.github.com/users/${other.username}/starred?per_page=50`, { headers });
    const starred: GhRepo[] = res.ok ? await res.json() : [];
    const wanted = [me.outlier_repo.category, me.core_repo.category];
    let best: { r: GhRepo; s: number; cat: string } | null = null;
    for (const r of starred) {
      const full = String(r.full_name).toLowerCase();
      if (r.owner?.login?.toLowerCase() === me.username || mine.has(full) || r.archived || (r.stargazers_count ?? 0) < 20) continue;
      const { cat } = classifyRepo({
        name: r.name, description: (r.description ?? "").slice(0, 140), language: r.language,
        topics: (r.topics ?? []).slice(0, 6), stars: r.stargazers_count, fork: false, pushed_at: "",
      });
      const s = (cat === wanted[0] ? 3 : cat === wanted[1] ? 2 : 0) + 0.4 * Math.log10((r.stargazers_count ?? 0) + 1);
      if (!best || s > best.s) best = { r, s, cat };
    }
    if (best) {
      const why = best.cat === wanted[0]
        ? `${who} starred it, and it's right in your ${LABEL[best.cat]} side quest.`
        : best.cat === wanted[1]
        ? `${who} starred it, and it's squarely in your ${LABEL[best.cat]} wheelhouse.`
        : `One of ${who === "Your twin" ? "your twin's" : who + "'s"} recent stars, and you haven't found it yet.`;
      return toGift(best.r, "starred", why);
    }
    // no usable stars: gift one of their own repos instead
    const repoName = me.outlier_repo.category === other.outlier_repo.category ? other.outlier_repo.name : other.core_repo.name;
    const rr = await fetch(`https://api.github.com/repos/${other.username}/${repoName}`, { headers });
    if (!rr.ok) return null;
    return toGift(await rr.json(), "built", `Built by ${who === "Your twin" ? "your twin" : who}. ${other.outlier_repo.name === repoName ? other.outlier_repo.reason : other.core_repo.reason}`);
  } catch {
    return null;
  }
}

// ---------- AI match blurbs (one batched call, 4s, template fallback) ----------
type Blurb = { id: string; archetype: string; core_line: string; outlier_line: string; gift_reason: string };
const BLURB_SCHEMA = {
  name: "match_blurbs", strict: true,
  schema: {
    type: "object", additionalProperties: false, required: ["pairs"],
    properties: {
      pairs: {
        type: "array",
        items: {
          type: "object", additionalProperties: false,
          required: ["id", "archetype", "core_line", "outlier_line", "gift_reason"],
          properties: {
            id: { type: "string" }, archetype: { type: "string" }, core_line: { type: "string" },
            outlier_line: { type: "string" }, gift_reason: { type: "string" },
          },
        },
      },
    },
  },
};
const BLURB_SYSTEM = `You write the copy for a Spotify-Wrapped-style "Dev Twin" card. For each pair of developers ("you" and "them"):
- archetype: 2-4 words naming the pair, e.g. "Full-Stack AI Builders", "Shader-Curious Backend Folks". For kind "nemesis": a playful opposites name, e.g. "Kernel vs. Canvas".
- core_line: one sentence (max 18 words) on why their core repos align, or for nemesis why they clash. Mention both repo names.
- outlier_line: one sentence (max 18 words) in the form "You built X; @them built Y." plus a short twist.
- gift_reason: one sentence (max 16 words) on why "you" would like the gift repo. Empty string if no gift.
Second person, playful, specific to what the repos do. Refer to the other developer only as @username, never he/she/they pronouns. Never comment on looks, identity, employer or personal life.`;

async function aiBlurbs(items: unknown[]): Promise<Map<string, Blurb>> {
  const key = Deno.env.get("OPENAI_API_KEY");
  const out = new Map<string, Blurb>();
  if (!key || !items.length) return out;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST", signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini",
        temperature: 0.7,
        response_format: { type: "json_schema", json_schema: BLURB_SCHEMA },
        messages: [{ role: "system", content: BLURB_SYSTEM }, { role: "user", content: JSON.stringify(items) }],
      }),
    });
    if (!res.ok) return out;
    const data = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? "{}");
    for (const b of parsed.pairs ?? []) if (b?.id) out.set(b.id, b);
  } catch (e) {
    console.error("blurbs fallback:", (e as Error).name);
  } finally {
    clearTimeout(timer);
  }
  return out;
}

// ---------- matching ----------
const jaccard = (a: string[], b: string[]) => {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / (new Set([...A, ...B]).size || 1);
};
// One curve for every score so a twin and a friend-compare read on the same scale.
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

  const core_line = same_core
    ? `${me.core_repo.name} and ${other.core_repo.name} live in the same corner of ${L(myCore)}.`
    : `${me.core_repo.name} is ${L(myCore)}; ${other.core_repo.name} is ${L(theirCore)}.`;
  const outlier_line = same_outlier
    ? `You built ${me.outlier_repo.name}; ${at} built ${other.outlier_repo.name}. Same detour.`
    : `You built ${me.outlier_repo.name}; ${at} built ${other.outlier_repo.name}.`;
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
    const norm = (x: unknown) => String(x ?? "").trim().replace(/^@/, "").toLowerCase();
    const username = norm(body.username);
    const vs = body.vs ? norm(body.vs) : null;
    const seedMode = body.seed_mode === true;
    if (!USERNAME_RE.test(username)) return json({ error: "That doesn't look like a GitHub username" }, 400);
    if (vs && !USERNAME_RE.test(vs)) return json({ error: "That friend's username looks off" }, 400);
    if (vs === username) return json({ error: "Compare with someone else 😄" }, 400);

    await Promise.all([ensureProfile(username, seedMode), vs ? ensureProfile(vs, false) : null]);
    if (seedMode) return json({ ok: true, username });

    const names = vs ? [username, vs] : [username];
    const { data: rows, error: pErr } = await db.from("dev_profiles").select("*").in("username", names);
    if (pErr) throw pErr;
    const meRow = rows!.find((r) => r.username === username);
    const me = strip(meRow);

    const { data: r, error: rpcErr } = await db.rpc("find_dev_twins", { target_username: username });
    if (rpcErr) throw rpcErr;
    const famous = bestOf(me, r.famous);
    const room = bestOf(me, r.room);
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
      compareRaw ? findGift(me, compareRaw.c, mine, `@${compareRaw.c.username}`) : null,
    ]);

    const pairs: Record<string, ReturnType<typeof basePairing>> = {
      famous: basePairing("famous", me, famous.c, toScore(famous.rr), famousGift),
      nemesis: basePairing("nemesis", me, strip(r.nemesis), toScore(Number(r.nemesis.dist)), null),
    };
    if (room) pairs.room = basePairing("room", me, room.c, toScore(room.rr), roomGift);
    if (compareRaw) pairs.compare = basePairing("compare", me, compareRaw.c, toScore(compareRaw.rr), compareGift);

    // AI polish for archetype / core_line / outlier_line / gift reason; templates stay if it fails
    const brief = (p: Profile) => ({
      username: p.username, core_repo: p.core_repo, outlier_repo: p.outlier_repo, subcategories: p.subcategories,
    });
    const blurbs = await aiBlurbs(Object.entries(pairs).map(([id, p]) => ({
      id, kind: p.kind, you: brief(me), them: brief(p.profile),
      gift: p.gift ? { repo: `${p.gift.owner}/${p.gift.repo}`, description: p.gift.description } : null,
    })));
    for (const [id, p] of Object.entries(pairs)) {
      const b = blurbs.get(id);
      if (!b) continue;
      if (b.archetype) p.archetype = b.archetype.slice(0, 40);
      if (b.core_line) p.core_line = b.core_line.slice(0, 140);
      if (b.outlier_line) p.outlier_line = b.outlier_line.slice(0, 140);
      if (p.gift && b.gift_reason) p.gift.reason = b.gift_reason.slice(0, 120);
    }

    // log the headline match for the live ticker
    const main = pairs.compare ?? pairs.room ?? pairs.famous;
    const { data: m } = await db.from("matches").insert({
      user_a: username, user_b: main.profile.username, similarity_score: main.score, shared_traits: main.shared_traits,
    }).select("id").single();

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
