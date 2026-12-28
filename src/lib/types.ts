// Shared contract between the analyze-github Edge Function and the UI.

export const CATEGORIES = [
  "frontend_ui", "backend_api", "ai_agents", "devtools_cli", "systems_infra", "data_ml",
  "mobile_apps", "game_dev", "creative_coding", "security_crypto", "open_source_maintainer", "hackathon_sprinter",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  frontend_ui: "Frontend & UI",
  backend_api: "Backend & APIs",
  ai_agents: "AI Agents",
  devtools_cli: "Devtools & CLIs",
  systems_infra: "Systems & Infra",
  data_ml: "Data & ML",
  mobile_apps: "Mobile Apps",
  game_dev: "Game Dev",
  creative_coding: "Creative Coding",
  security_crypto: "Security & Crypto",
  open_source_maintainer: "Open-Source Maintainer",
  hackathon_sprinter: "Hackathon Sprinter",
};

export const CATEGORY_EMOJI: Record<Category, string> = {
  frontend_ui: "🎨", backend_api: "🛠️", ai_agents: "🤖", devtools_cli: "⌨️", systems_infra: "⚙️",
  data_ml: "📊", mobile_apps: "📱", game_dev: "🎮", creative_coding: "🎛️", security_crypto: "🔐",
  open_source_maintainer: "📦", hackathon_sprinter: "⚡",
};

export type LangPct = { lang: string; pct: number };
export type RepoPick = { name: string; reason: string; category: Category; blurb?: string };

export type DevProfile = {
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  interests?: { key: string }[] | null; // empty: nothing readable, so any match is a guess
  // Real GitHub metadata. null = not set on their profile -> don't render it.
  location: string | null;
  company: string | null;
  github_created_at: string; // render as "Joined 2021 · 5 yrs"
  account_age_years: number;
  public_repos_count: number;
  followers: number;
  total_stars: number;
  top_languages: LangPct[]; // top 3, pct 0-100, for the split bar
  // Coding rhythm. Local time when we could read commit timezones, else UTC.
  peak_hour: number; // 0-23
  rhythm_window: string; // e.g. "11 PM – 2 AM"
  rhythm_tz: "local" | "utc";
  coding_chronotype: string; // e.g. "Nocturnal Owl"
  // Repo taxonomy (rules-based classifier)
  primary_category: Category;
  subcategories: string[]; // 2-3 labels, e.g. "RAG/pgvector"
  core_repo: RepoPick; // Spotify: your most-played song
  outlier_repo: RepoPick; // Spotify: your outlier song
  vibe_persona: string; // e.g. "Midnight AI Tinkerer"
  roast_line: string;
  classified_by: "rules";
  projects?: Project[]; // what they built, in their own words
  is_seed: boolean; // true = part of the starter set
  joined?: boolean; // chose to be matched with others
  updated_at: string;
};

export type Project = { name: string; url: string; about: string; made_with: string[]; stars: number; themes: string[] };

// Why you matched. Every reason points at something real on both profiles.
export type Side = { quote: string; repo: string | null; source: string; word?: string; image?: string } | null; // image = a picture its author published on GitHub
export type Reason = {
  type: "interest" | "library" | "starred" | "outlier" | "core" | "place" | "rhythm" | "year";
  title: string; // "You're both into climate & the environment"
  short: string; // "Climate"
  mine: Side;
  theirs: Side;
};

// "A gift from your twin": a repo they built or starred that you haven't.
export type Gift = {
  owner: string;
  repo: string;
  url: string;
  stars: number;
  language: string | null;
  description: string | null;
  reason: string; // 1 sentence
  source: "starred" | "built";
  image?: string;
};

export type PairKind = "twin" | "nemesis" | "compare";

// "Well-known" has to mean it.
export const isWellKnown = (p: DevProfile) => p.followers >= 5000;

export type Pairing = {
  kind: PairKind;
  profile: DevProfile; // the other dev
  score: number; // 0-99. Twins land ~55-99; a compare can be low; nemesis = "% opposite"
  archetype: string; // "Full-Stack AI Builders"; nemesis: "Opposite Ends of the Stack"
  headline: string; // "You both anchor on AI Agents, with a shared detour into Creative Coding"
  same_core: boolean;
  same_outlier: boolean; // the rare overlap: make it the loudest thing on the card
  shared_subcategories: string[];
  core_line: string; // why the core repos align (or clash)
  outlier_line: string; // "You built a WebAudio synth; your twin built a Three.js shader playground"
  rhythm_line: string; // "Both push most between 11 PM – 2 AM"
  gift: Gift | null; // null for nemesis or when nothing fits
  gifts: Gift[]; // up to 3, from your twin's library
  reasons: Reason[]; // strongest first; empty for nemesis
  shared_traits: string[]; // 2-4 short strings
  icebreaker: string;
};

export type AnalyzeResponse = {
  profile: DevProfile;
  twin: Pairing; // the closest person in the pool; people who joined come first when it is close
  nemesis: Pairing;
  compare: Pairing | null; // set when called with vs=<friend>
  rarity: { shared_outlier: number; pool_size: number }; // pool = everyone analyzed
  match_id: string | null;
};

// What the public live feed sees. Names are null unless the searcher shared (a) or the twin is well-known (b).
export type FeedRow = {
  id: string;
  match_id: string;
  kind: string; // twin | compare (older rows: room | famous)
  score: number;
  a_name: string | null;
  b_name: string | null;
  created_at: string;
};

export type MatchRow = {
  id: string;
  user_a: string;
  user_b: string;
  similarity_score: number;
  shared_traits: string[];
  card_image_url: string | null;
  created_at: string;
};
