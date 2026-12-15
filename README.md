# GitTwin 👯

**Spotify Audio Twin, for your GitHub commits.**

Type any GitHub username. No login. In about two seconds you meet:

- 👯 **Your Dev Twin**, the developer whose GitHub looks most like yours (same languages, same 2 AM pushes, same fork habits)
- ⚔️ **Your Dev Nemesis**, your exact opposite. Never let them review your PRs.

Then download your 9:16 story card and post it.

**Three ways to match:**
- 👯 **Community Twin**: of everyone who has tried GitTwin, the developer who builds most like you.
- ⭐ **Famous Twin**: the well-known builder whose GitHub looks most like yours.
- 🤝 **Compare with a friend**: send `gittwin…/?vs=you`. Your friend only sees the score after entering their own username (Spotify Blend-style).

> Built in 90 minutes at **Supabase Builder Day Seoul**.

---

## How it works (in one breath)

Spotify's Audio Twin feels personal because it matches your top taste **and** your outlier. GitTwin does the same with code. It reads your top repos and your last 100 commits to find your **core repo** (where your commits actually go, org repos included, like Spotify's most-played song) and your **outlier repo** (the weird side project nothing else on your profile looks like). It also scores you across 12 domains: Frontend, Backend, AI Agents, Devtools, Systems, Data/ML, Mobile, Game Dev, Creative Coding, Security, OSS Maintainer and Hackathon Sprinter.

Postgres + `pgvector` pulls the closest profiles, then GitTwin re-ranks them so someone who shares your *outlier* wins. "You both anchor on AI Agents, with a shared detour into Creative Coding" is the moment we're after. The furthest profile is your nemesis.

## Supabase, used for real

| Feature | What it does here |
|---|---|
| **Postgres + pgvector** | `dev_profiles.embedding vector(12)` holds the 12 domain scores, and the `find_dev_twins()` RPC uses cosine distance `<=>` for the 15 nearest candidates, the furthest profile (nemesis) and how rare your outlier is |
| **Edge Functions** | `analyze-github` fetches GitHub, classifies repos by topics, description, name and language (rules-based, no AI keys), finds where your commits go, reads local coding hours from commit timezones, re-ranks for a shared outlier, picks a "gift" repo from your twin's stars, writes the pair copy and logs the match |
| **Realtime** | `postgres_changes` on `feed` drives the live feed. It is private by default: you show up as "someone" until you share your card, and only famous builders are named. The full `matches` log is not publicly readable. |
| **Storage** | The public `twin-cards` bucket stores every exported PNG card |

No AI keys on purpose: no rate limits, no key errors, and the same answer every time during a live vote. Profiles are cached for 6 hours. When GitHub's own limits are hit (5,000 requests an hour, 30 commit searches a minute), returning users get their cached profile and new users see a short "very popular right now" screen with a retry timer instead of an error.

## Run it yourself

```bash
npm install
cp .env.example .env.local          # fill in your Supabase URL + anon/publishable key
npx supabase link --project-ref <ref>
npx supabase db push                 # schema, RPC, RLS, realtime, storage bucket
npx supabase secrets set GITHUB_TOKEN=<a no-scope GitHub token>   # needed: 60 → 5,000 req/hr, commit search 10 → 30/min
npx supabase functions deploy analyze-github
node --env-file=.env.local scripts/seed.mjs   # seeds ~200 well-known builders from around the world
node --env-file=.env.local scripts/seed.mjs --refresh user1 user2   # re-analyze specific builders
npm run dev
```

Add `?mock=1` to the URL to preview the result card without a backend. Share links look like `/?u=torvalds`; invite links look like `/?vs=yourname`.

## Stack

Next.js 15 · TypeScript · Tailwind · Supabase (Postgres, pgvector, Edge Functions, Realtime, Storage) · html-to-image · Vercel
