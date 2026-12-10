// Shared contract between the analyze-github Edge Function and the UI.

export type LangPct = { lang: string; pct: number };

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
  vibe_badge: string;
  roast_line: string;
  is_seed: boolean;
  updated_at: string;
};

export type Pairing = {
  profile: DevProfile; // the matched dev
  score: number; // 55-99
  shared_traits: string[]; // 3-4 short strings
  icebreaker: string; // 1 sentence
  stack_overlap: number; // 0-100
};

export type AnalyzeResponse = {
  profile: DevProfile;
  twin: Pairing;
  nemesis: Pairing;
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
