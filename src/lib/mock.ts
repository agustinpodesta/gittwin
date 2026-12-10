import type { AnalyzeResponse, DevProfile } from "./types";

const base = {
  github_created_at: "2015-03-02T00:00:00Z",
  public_repos_count: 60,
  is_seed: true,
  updated_at: "2026-01-01T00:00:00Z",
  bio: null,
  classified_by: "ai" as const,
};

const a: DevProfile = {
  ...base,
  username: "alex-kim",
  display_name: "Alex Kim",
  avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
  location: "Seoul",
  account_age_years: 7.8,
  zodiac_sign: "♏ Scorpio",
  top_languages: [
    { lang: "TypeScript", pct: 62 },
    { lang: "Python", pct: 21 },
    { lang: "Go", pct: 9 },
  ],
  coding_chronotype: "2:14 AM Nocturnal Owl",
  peak_hour: 2,
  total_stars: 420,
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

const twin: DevProfile = {
  ...a,
  username: "shadcn",
  display_name: "shadcn",
  avatar_url: "https://avatars.githubusercontent.com/u/124599?v=4",
  location: "Dubai",
  account_age_years: 9.1,
  zodiac_sign: "♌ Leo",
  top_languages: [
    { lang: "TypeScript", pct: 78 },
    { lang: "CSS", pct: 12 },
    { lang: "Python", pct: 5 },
  ],
  coding_chronotype: "1:40 AM Nocturnal Owl",
  subcategories: ["RAG/pgvector", "Agent UIs", "Generative music"],
  core_repo: {
    name: "agent-ui",
    reason: "Component kit for chat and agent interfaces",
    category: "ai_agents",
  },
  outlier_repo: {
    name: "synth-sketches",
    reason: "Generative music experiments in the browser",
    category: "creative_coding",
  },
  vibe_persona: "Component Wizard",
  is_seed: true,
};

const nemesis: DevProfile = {
  ...a,
  username: "torvalds",
  display_name: "Linus Torvalds",
  avatar_url: "https://avatars.githubusercontent.com/u/1024025?v=4",
  location: "Portland",
  account_age_years: 14.9,
  zodiac_sign: "♐ Sagittarius",
  top_languages: [
    { lang: "C", pct: 94 },
    { lang: "Shell", pct: 3 },
    { lang: "Makefile", pct: 2 },
  ],
  coding_chronotype: "9:05 AM Early Bird",
  primary_category: "systems_infra",
  subcategories: ["Kernel", "Version control"],
  core_repo: {
    name: "linux",
    reason: "The kernel that runs most of the internet",
    category: "systems_infra",
  },
  outlier_repo: {
    name: "pinball-hacks",
    reason: "A tiny game-dev side project, unlike anything else on the profile",
    category: "game_dev",
  },
  vibe_persona: "Kernel Overlord",
  is_seed: true,
};

export const MOCK_RESPONSE: AnalyzeResponse = {
  profile: a,
  match_id: null,
  twin: {
    profile: twin,
    score: 94,
    headline: "You both anchor on AI Agents, with a shared detour into Creative Coding",
    same_core: true,
    same_outlier: true,
    shared_subcategories: ["RAG/pgvector"],
    shared_traits: ["TypeScript maximalist", "Night owl", "Ships on weekends", "Loves tiny libraries"],
    icebreaker: "Do you also rewrite your side project's folder structure at midnight?",
  },
  nemesis: {
    profile: nemesis,
    score: 58,
    headline: "You build agents, they build kernels, and your side quests never cross",
    same_core: false,
    same_outlier: false,
    shared_subcategories: [],
    shared_traits: ["Opposite sleep schedule", "Never touches CSS", "Different stack entirely"],
    icebreaker: "Would you ever review a PR written in TypeScript?",
  },
  twin_pick: {
    username: "shadcn",
    repo: "synth-sketches",
    reason: "Generative music in the browser, right up your lofi-synth alley.",
  },
  rarity: { shared_outlier: 3, pool_size: 48 },
};
