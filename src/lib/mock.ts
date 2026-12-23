import type { AnalyzeResponse, DevProfile, Gift, Pairing, Reason } from "./types";

const base = {
  bio: null,
  classified_by: "rules" as const,
  updated_at: "2026-01-01T00:00:00Z",
};

const me: DevProfile = {
  ...base,
  username: "alex-kim",
  display_name: "Alex Kim",
  avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
  location: "Seoul",
  company: "@supabase-builders",
  github_created_at: "2019-03-02T00:00:00Z",
  account_age_years: 7.8,
  public_repos_count: 48,
  followers: 312,
  total_stars: 420,
  top_languages: [
    { lang: "TypeScript", pct: 62 },
    { lang: "Python", pct: 24 },
    { lang: "SQL", pct: 14 },
  ],
  peak_hour: 0,
  rhythm_window: "11 PM – 2 AM",
  rhythm_tz: "local",
  coding_chronotype: "Nocturnal Owl",
  primary_category: "ai_agents",
  subcategories: ["RAG/pgvector", "LLM tooling", "Audio"],
  core_repo: {
    name: "rag-kit",
    reason: "pgvector-powered RAG starter that most of their stars come from",
    category: "ai_agents",
  },
  outlier_repo: {
    name: "lofi-synth",
    reason: "A WebAudio lo-fi beat generator, nothing else on the profile looks like it",
    category: "creative_coding",
  },
  vibe_persona: "Midnight AI Tinkerer",
  roast_line: "Pushes to main at 2 AM.",
  is_seed: false,
};

const minji: DevProfile = {
  ...me,
  username: "minji-dev",
  display_name: "Minji Park",
  avatar_url: "https://avatars.githubusercontent.com/u/583231?v=4",
  location: "Seoul",
  company: null,
  github_created_at: "2020-06-11T00:00:00Z",
  account_age_years: 6.5,
  public_repos_count: 37,
  followers: 154,
  total_stars: 260,
  top_languages: [
    { lang: "TypeScript", pct: 55 },
    { lang: "Python", pct: 30 },
    { lang: "Rust", pct: 15 },
  ],
  rhythm_window: "10 PM – 1 AM",
  subcategories: ["RAG/pgvector", "Agent UIs", "Generative music"],
  core_repo: {
    name: "agent-notebook",
    reason: "A notebook UI for building tool-calling agents on top of pgvector",
    category: "ai_agents",
  },
  outlier_repo: {
    name: "shader-jam",
    reason: "Live-coded audio-reactive shaders, the only creative repo on the profile",
    category: "creative_coding",
  },
  projects: [
    { name: "minji-dev/shader-jam", url: "https://github.com/minji-dev/shader-jam", about: "Live-coded shaders that move with your music.", made_with: ["Tone.js"], stars: 1840, themes: ["music"] },
    { name: "minji-dev/first-commit", url: "https://github.com/minji-dev/first-commit", about: "Workshop notes for first-time coders.", made_with: [], stars: 90, themes: ["teaching"] },
  ],
  bio: "I make computers sing. Seoul.",
  joined: true,
  vibe_persona: "Agent Tinkerer by Night",
  roast_line: "Commits shaders at midnight.",
  is_seed: false,
};

const linus: DevProfile = {
  ...me,
  username: "torvalds",
  display_name: "Linus Torvalds",
  avatar_url: "https://avatars.githubusercontent.com/u/1024025?v=4",
  location: "Portland, OR",
  company: "Linux Foundation",
  github_created_at: "2011-09-03T00:00:00Z",
  account_age_years: 15.2,
  public_repos_count: 7,
  followers: 245000,
  total_stars: 220000,
  top_languages: [
    { lang: "C", pct: 94 },
    { lang: "Shell", pct: 4 },
    { lang: "Assembly", pct: 2 },
  ],
  rhythm_window: "8 AM – 11 AM",
  rhythm_tz: "utc",
  coding_chronotype: "Early Bird",
  primary_category: "systems_infra",
  subcategories: ["Kernel", "Version control"],
  core_repo: { name: "linux", reason: "The kernel", category: "systems_infra" },
  outlier_repo: { name: "uemacs", reason: "A tiny text editor fork", category: "devtools_cli" },
  vibe_persona: "Kernel Overlord",
  roast_line: "Merges before breakfast.",
  is_seed: true,
};

const friend: DevProfile = {
  ...me,
  username: "sam-vance",
  display_name: "Sam Vance",
  avatar_url: "https://avatars.githubusercontent.com/u/9919?v=4",
  location: null,
  company: "Acme Payments",
  github_created_at: "2018-01-15T00:00:00Z",
  account_age_years: 8.9,
  public_repos_count: 1240,
  followers: 84000,
  total_stars: 3100,
  top_languages: [
    { lang: "Go", pct: 58 },
    { lang: "TypeScript", pct: 30 },
    { lang: "SQL", pct: 12 },
  ],
  rhythm_window: "9 AM – 12 PM",
  coding_chronotype: "Morning Lark",
  primary_category: "backend_api",
  subcategories: ["Payments", "gRPC"],
  core_repo: { name: "ledgerd", reason: "Double-entry ledger service", category: "backend_api" },
  outlier_repo: {
    name: "pixel-rain",
    reason: "Generative canvas art that has nothing to do with payments",
    category: "creative_coding",
  },
  vibe_persona: "Ledger by Day, Artist by Night",
  roast_line: "Closes tickets before coffee.",
  is_seed: false,
};

const minjiGift: Gift = {
  owner: "minji-dev",
  repo: "shader-jam",
  url: "https://github.com/minji-dev/shader-jam",
  stars: 1840,
  language: "TypeScript",
  description: "Live-coded audio-reactive shaders for the browser, with MIDI in.",
  reason: "Because you built lofi-synth.",
  source: "built",
  image: "https://repository-images.githubusercontent.com/82958851/dfcdff80-805f-11eb-996a-61e7b377238d",
};

const mockReasons: Reason[] = [
  {
    type: "interest", title: "You're both into music & sound", short: "Music",
    mine: { quote: "A WebAudio synth that plays lo-fi beats while you code.", repo: "alex-kim/lofi-synth", source: "about", word: "synth" },
    theirs: { quote: "Live-coded shaders that move with your music.", repo: "minji-dev/shader-jam", source: "about", word: "music", image: "https://repository-images.githubusercontent.com/82958851/dfcdff80-805f-11eb-996a-61e7b377238d" },
  },
  {
    type: "interest", title: "You're both into teaching others", short: "Teaching",
    mine: { quote: "Building AI tools for teachers. Synth collector.", repo: null, source: "bio", word: "teachers" },
    theirs: { quote: "Workshop notes for first-time coders.", repo: "minji-dev/first-commit", source: "about", word: "Workshop" },
  },
  { type: "library", title: "You both build with Tone.js", short: "Tone.js", mine: { quote: "lofi-synth", repo: "alex-kim/lofi-synth", source: "files" }, theirs: { quote: "shader-jam", repo: "minji-dev/shader-jam", source: "files" } },
  { type: "place", title: "You're both in Seoul", short: "Seoul", mine: null, theirs: null },
];
const starGift: Gift = {
  owner: "Tonejs", repo: "Tone.js", url: "https://github.com/Tonejs/Tone.js", stars: 13800, language: "TypeScript",
  description: "A Web Audio framework for making interactive music in the browser.", reason: "Because you built lofi-synth.", source: "starred",
};

const twin: Pairing = {
  kind: "twin",
  profile: minji,
  score: 94,
  archetype: "AI Agents × Creative Coding",
  headline: "You both build AI agents by day and audio-reactive toys at midnight",
  same_core: true,
  same_outlier: true,
  shared_subcategories: ["RAG/pgvector", "Generative music"],
  core_line: "rag-kit and agent-notebook both wire pgvector retrieval into tool-calling agents.",
  outlier_line: "You built a WebAudio lo-fi synth; @minji-dev built live-coded audio-reactive shaders.",
  rhythm_line: "Both push most between 11 PM – 2 AM",
  gift: minjiGift,
  gifts: [minjiGift, starGift],
  reasons: mockReasons,
  shared_traits: ["Both in Seoul", "Both TypeScript + Python", "Both ship at midnight"],
  icebreaker: "Wanna jam on lofi-synth × shader-jam?",
};

const nemesis: Pairing = {
  kind: "nemesis",
  profile: linus,
  score: 88,
  archetype: "Opposite Ends of the Stack",
  headline: "You orchestrate LLMs at midnight; they hand-merge a kernel at dawn",
  same_core: false,
  same_outlier: false,
  shared_subcategories: [],
  core_line: "rag-kit sits on ten layers of abstraction; linux sits on none.",
  outlier_line: "A WebAudio synth versus a tiny text editor. Neither would review the other.",
  rhythm_line: "You peak 11 PM – 2 AM; they peak 8 AM – 11 AM",
  gift: null,
  gifts: [],
  reasons: [],
  shared_traits: ["Core: AI Agents vs Systems & Infra", "TypeScript vs C", "Night vs Morning", "Seoul vs Portland"],
  icebreaker: "Ask them what they think of vibe coding.",
};

export function getMock(vs?: string | null): AnalyzeResponse {
  const compare: Pairing | null = vs
    ? {
        kind: "compare",
        profile: { ...friend, username: vs, avatar_url: friend.avatar_url },
        score: 63,
        archetype: "Day Jobs Apart, Same Secret",
        headline: "Different day jobs, same secret obsession: Creative Coding",
        same_core: false,
        same_outlier: true,
        shared_subcategories: ["Creative Coding"],
        core_line: "AI agents versus payment ledgers: different worlds, same love of clean primitives.",
        outlier_line: "You built a WebAudio synth; they built generative canvas art.",
        rhythm_line: "You code at 11 PM – 2 AM; they code at 9 AM – 12 PM",
        gift: null,
        gifts: [],
        reasons: [{ type: "outlier", title: "Same kind of side project: Creative Coding", short: "Creative Coding", mine: { quote: "A WebAudio lo-fi beat generator", repo: "lofi-synth", source: "about" }, theirs: { quote: "Generative canvas art", repo: "pixel-rain", source: "about" } }],
        shared_traits: ["Both secretly make art", "Both TypeScript"],
        icebreaker: "Trade side projects over coffee.",
      }
    : null;
  return {
    profile: me,
    twin: twin,
    nemesis,
    compare,
    rarity: { shared_outlier: 2, pool_size: 140 },
    match_id: null,
  };
}

export const MOCK_RESPONSE: AnalyzeResponse = getMock();
