# GitTwin 👯

**Spotify finds people who listen like you. GitTwin finds the developer who codes like you.**

Type any GitHub username. No login. In about two seconds you meet:

- 👯 **Your Dev Twin**, the developer whose GitHub looks most like yours (same languages, same 2 AM pushes, same fork habits)
- ⚔️ **Your Dev Nemesis**, your exact opposite. Never let them review your PRs.

Then download your card and post it.

> Built in 90 minutes at **Supabase Builder Day Seoul**.

---

## How it works (in one breath)

Your public repos become a 16-number "developer DNA": languages, the hour you usually push, repo count, stars, account age and fork ratio. Postgres + `pgvector` finds the closest DNA in the room (your twin) and the furthest one (your nemesis).

## Supabase, used for real

| Feature | What it does here |
|---|---|
| **Postgres + pgvector** | `dev_profiles.embedding vector(16)`, and the `find_dev_twins()` RPC uses cosine distance `<=>` to find the nearest (twin) and furthest (nemesis) profiles |
| **Edge Functions** | `analyze-github` fetches GitHub, computes the stats (chronotype, zodiac, vibe badge, roast line), upserts the profile, matches and logs the result |
| **Realtime** | `postgres_changes` on `matches` drives the "Live in the room" ticker |
| **Storage** | The public `twin-cards` bucket stores every exported PNG card |

No LLM in the hot path. Everything is deterministic, so it's fast and never flakes during live voting.

## Run it yourself

```bash
npm install
cp .env.example .env.local          # fill in your Supabase URL + anon/publishable key
npx supabase link --project-ref <ref>
npx supabase db push                 # schema, RPC, RLS, realtime, storage bucket
npx supabase secrets set GITHUB_TOKEN=<a no-scope GitHub token>   # optional: 60 → 5,000 req/hr
npx supabase functions deploy analyze-github
node --env-file=.env.local scripts/seed.mjs   # seeds ~36 well-known builders
npm run dev
```

Add `?mock=1` to the URL to preview the result card without a backend. Share links look like `/?u=torvalds`.

## Stack

Next.js 15 · TypeScript · Tailwind · Supabase (Postgres, pgvector, Edge Functions, Realtime, Storage) · html-to-image · Vercel
