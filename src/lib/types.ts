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
export type RepoPick = { name: string; reason: string; category: Category };

export type DevProfile = {
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string;
  github_created_at: string;
  account_age_years: number;
  zodiac_sign: string; // e.g. "♏ Scorpio"
  top_languages: LangPct[]; // top 3, pct 0-100
  coding_chronotype: string; // e.g. "2:14 AM Nocturnal Owl"
  peak_hour: number; // 0-23 UTC
  public_repos_count: number;
  total_stars: number;
  primary_category: Category;
  subcategories: string[]; // 2-3 labels, e.g. "RAG/pgvector"
  core_repo: RepoPick; // the repo that defines their DNA (Spotify: your top song)
  outlier_repo: RepoPick; // their wildcard repo (Spotify: your outlier song)
  vibe_persona: string; // e.g. "Midnight AI Tinkerer"
  roast_line: string;
  classified_by: "ai" | "fallback";
  is_seed: boolean;
  updated_at: string;
};

export type Pairing = {
  profile: DevProfile; // the matched dev
  score: number; // 55-99
  headline: string; // "You both anchor on AI Agents, with a shared detour into Creative Coding"
  same_core: boolean; // same primary_category
  same_outlier: boolean; // same outlier category: the rare, delightful overlap
  shared_subcategories: string[];
  shared_traits: string[]; // 3-4 short strings
  icebreaker: string; // 1 sentence
};

export type AnalyzeResponse = {
  profile: DevProfile;
  twin: Pairing;
  nemesis: Pairing;
  // Spotify shows "a track your twin loves that you'd like" -> a repo your twin built
  twin_pick: { username: string; repo: string; reason: string };
  // "Only 3 of 48 devs in the room share your outlier"
  rarity: { shared_outlier: number; pool_size: number };
  match_id: string | null;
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
