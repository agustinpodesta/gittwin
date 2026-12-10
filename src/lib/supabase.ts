import { createClient } from "@supabase/supabase-js";
import type { AnalyzeResponse } from "./types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, anon);

export async function analyzeGithub(username: string): Promise<AnalyzeResponse> {
  const { data, error } = await supabase.functions.invoke<AnalyzeResponse & { error?: string }>(
    "analyze-github",
    { body: { username } },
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

export async function uploadCard(png: Blob, username: string, matchId: string | null) {
  const path = `${username}-${matchId ?? "x"}-${Date.now().toString(36)}.png`;
  const { error } = await supabase.storage
    .from("twin-cards")
    .upload(path, png, { contentType: "image/png", upsert: false });
  if (error) throw error;
  return supabase.storage.from("twin-cards").getPublicUrl(path).data.publicUrl;
}
