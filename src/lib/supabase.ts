import { createClient } from "@supabase/supabase-js";
import type { AnalyzeResponse } from "./types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, anon, { auth: { flowType: "pkce" } });

// vs = a friend's username: also returns `compare` (Spotify Blend-style 1v1).
export async function analyzeGithub(username: string, vs?: string): Promise<AnalyzeResponse> {
  const { data, error } = await supabase.functions.invoke<AnalyzeResponse & { error?: string }>(
    "analyze-github",
    { body: vs ? { username, vs } : { username } },
  );
  if (error) {
    // FunctionsHttpError carries the JSON body in context
    let msg = error.message;
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) msg = body.error;
    } catch {}
    throw new Error(msg);
  }
  if (!data || data.error) throw new Error(data?.error ?? "Something went wrong");
  return data;
}

// Sharing = consent: puts the searcher's own username on the live feed. Fire-and-forget.
const published = new Set<string>();
export function publishMatch(matchId: string | null) {
  if (!matchId || published.has(matchId)) return;
  published.add(matchId);
  void supabase.functions.invoke("analyze-github", { body: { publish: matchId } }).catch(() => {});
}

// ---------- joining ----------
/** How many people here would have this person in their top 5. 0 when unknown: the invitation then shows no number. */
export async function reachOf(username: string): Promise<number> {
  const { data } = await supabase.functions.invoke<{ n: number }>("analyze-github", { body: { action: "reach", username } });
  return data?.n ?? 0;
}
export type Member = { username: string; joined: boolean };
const INTENT = "gittwin-intent";

// The join card only appears once GitHub sign-in is switched on in Supabase.
let available: Promise<boolean> | null = null;
export function joinAvailable() {
  available ??= fetch(`${url}/auth/v1/settings`, { headers: { apikey: anon } })
    .then((r) => r.json())
    .then((s) => s?.external?.github === true)
    .catch(() => false);
  return available;
}

// The page address without anything a previous sign-in attempt left behind. A stale ?error=
// would make the next, successful sign-in look failed.
function cleanAddress() {
  const u = new URL(location.href);
  for (const k of ["error", "error_code", "error_description", "code"]) u.searchParams.delete(k);
  u.hash = "";
  return u.toString();
}
export function clearSignInError() {
  if (/[?&#]error=/.test(location.href)) history.replaceState(history.state, "", cleanAddress());
}

export async function signInWithGithub(intent: "join" | "leave") {
  sessionStorage.setItem(INTENT, intent);
  const { error } = await supabase.auth.signInWithOAuth({ provider: "github", options: { redirectTo: cleanAddress() } });
  if (error) {
    sessionStorage.removeItem(INTENT);
    throw error;
  }
}
/** What the person was about to do before GitHub sent them back. Read once. */
export function takeIntent() {
  const v = sessionStorage.getItem(INTENT);
  sessionStorage.removeItem(INTENT);
  return v;
}
export const hasIntent = () => typeof window !== "undefined" && sessionStorage.getItem(INTENT) !== null;

export async function membership(action: "join" | "leave" | "me"): Promise<Member> {
  const { data, error } = await supabase.functions.invoke<Member>("analyze-github", { body: { action } });
  if (error || !data) throw error ?? new Error("No answer");
  return data;
}
