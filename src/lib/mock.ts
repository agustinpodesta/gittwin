import type { AnalyzeResponse, DevProfile } from "./types";

const base = {
  github_created_at: "2015-03-02T00:00:00Z",
  public_repos_count: 60,
  is_seed: true,
  updated_at: "2026-01-01T00:00:00Z",
  bio: null,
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
  vibe_badge: "Midnight Merger",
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
  vibe_badge: "Component Wizard",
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
  vibe_badge: "Kernel Overlord",
  is_seed: true,
};

export const MOCK_RESPONSE: AnalyzeResponse = {
  profile: a,
  match_id: null,
  twin: {
    profile: twin,
    score: 94,
    shared_traits: ["TypeScript maximalist", "Night owl", "Ships on weekends", "Loves tiny libraries"],
    icebreaker: "Do you also rewrite your side project's folder structure at midnight?",
    stack_overlap: 81,
  },
  nemesis: {
    profile: nemesis,
    score: 58,
    shared_traits: ["Opposite sleep schedule", "Never touches CSS", "Different stack entirely"],
    icebreaker: "Would you ever review a PR written in TypeScript?",
    stack_overlap: 4,
  },
};
