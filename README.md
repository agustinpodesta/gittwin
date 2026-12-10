# GitTwin 👯

**Spotify finds people who listen like you. GitTwin finds the developer who codes like you.**

Type any GitHub username. No login. In about two seconds you meet:

- 👯 **Your Dev Twin**, the developer whose GitHub looks most like yours (same languages, same 2 AM pushes, same fork habits)
- ⚔️ **Your Dev Nemesis**, your exact opposite. Never let them review your PRs.

Then download your 9:16 story card and post it.

**Three ways to match:**
- 👯 **Room Twin**: the closest developer at the event today. Go find them.
- ⭐ **Famous Twin**: the well-known builder whose GitHub looks most like yours.
- 🤝 **Compare with a friend**: send `gittwin…/?vs=you`. Your friend only sees the score after entering their own username (Spotify Blend-style).

> Built in 90 minutes at **Supabase Builder Day Seoul**.

---

## How it works (in one breath)

Spotify's Audio Twin feels personal because it matches your top taste **and** your outlier. GitTwin does the same with code. AI reads your top 25 repos and finds your **core repo** (your main thing) and your **outlier repo** (the weird side project nothing else on your profile looks like). It also scores you across 12 domains: Frontend, Backend, AI Agents, Devtools, Systems, Data/ML, Mobile, Game Dev, Creative Coding, Security, OSS Maintainer and Hackathon Sprinter.

Postgres + `pgvector` pulls the closest profiles, then GitTwin re-ranks them so someone who shares your *outlier* wins. "You both anchor on AI Agents, with a shared detour into Creative Coding" is the moment we're after. The furthest profile is your nemesis.

## Supabase, used for real

| Feature | What it does here |
|---|---|
| **Postgres + pgvector** | `dev_profiles.embedding vector(12)` holds the 12 domain scores, and the `find_dev_twins()` RPC uses cosine distance `<=>` for the 15 nearest candidates, the furthest profile (nemesis) and how rare your outlier is in the room |
| **Edge Functions** | `analyze-github` fetches GitHub, classifies the repos (OpenAI structured outputs, with a deterministic keyword fallback if there's no key or the call takes over 5s), reads local coding hours from commit timezones, re-ranks for a shared outlier, picks a "gift" repo from your twin's stars, writes the pair copy and logs the match |
| **Realtime** | `postgres_changes` on `matches` drives the "Live in the room" ticker |
| **Storage** | The public `twin-cards` bucket stores every exported PNG card |

The AI is optional. Without `OPENAI_API_KEY`, or when the call is slow, a keyword classifier returns the exact same shape, so the app never breaks during live voting. Profiles are cached for 6 hours.

## Run it yourself

```bash
npm install
cp .env.example .env.local          # fill in your Supabase URL + anon/publishable key
npx supabase link --project-ref <ref>
npx supabase db push                 # schema, RPC, RLS, realtime, storage bucket
npx supabase secrets set GITHUB_TOKEN=<a no-scope GitHub token>   # optional: 60 → 5,000 req/hr
npx supabase secrets set OPENAI_API_KEY=<key>                      # optional: AI classification (OPENAI_MODEL defaults to gpt-4o-mini)
npx supabase functions deploy analyze-github
node --env-file=.env.local scripts/seed.mjs   # seeds ~36 well-known builders
npm run dev
```

Add `?mock=1` to the URL to preview the result card without a backend. Share links look like `/?u=torvalds`; invite links look like `/?vs=yourname`.

## Stack

Next.js 15 · TypeScript · Tailwind · Supabase (Postgres, pgvector, Edge Functions, Realtime, Storage) · html-to-image · Vercel
