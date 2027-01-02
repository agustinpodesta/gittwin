# GitTwin 👯

**Find the developer whose projects are most like yours.** Like Spotify's Audio Twin, but for GitHub, and it tells you who they are.

**Try it: [gittwin.vercel.app](https://gittwin.vercel.app)**

Type any GitHub username. No login. You get:

- 👯 **Your twin**: the developer who builds things most like you, out of everyone who joined plus a starter set of open source developers.
- 💬 **Why you matched**: a quote from you next to a quote from them.
- 🎁 **Something from their library**: one of their projects you might like.
- ⚔️ **Your exact opposite**: the developer least like you.

Every slide can be shared as a 9:16 picture. You can also **compare with a friend**: send them `gittwin.vercel.app/?vs=you`, they enter their own username and see how alike you are.

> Started at **Supabase Builder Day Seoul**. Not affiliated with GitHub or Spotify.

---

## How it works (in one breath)

GitTwin reads what you **care about**, not just your stack. It opens your bio, your profile page and up to ~10 projects (pinned, recent, popular): the description, the README and the dependencies. From that it works out your interests across 45 subjects, from *climate & the planet* to *growing food*, *learning languages* or *music*, and keeps the exact sentence each one came from. So "why you matched" is always a quote from you next to a quote from your twin.

It also finds your **core repo** (where your commits actually go) and your **outlier repo** (the side project nothing else on your profile looks like), and scores you across 12 domains.

Postgres + `pgvector` pulls the closest stacks, a second index pulls the people who share your interests, and GitTwin re-ranks both lists. Rare interests count more: sharing "growing food" says a lot, sharing "React" says little. A match also loses points when two people share only a broad topic and no actual word, or no main programming language (unless both clearly care about the same subject). The furthest profile is your exact opposite.

## Supabase, used for real

| Feature | What it does here |
|---|---|
| **Postgres + pgvector** | `dev_profiles.embedding vector(12)` holds the 12 domain scores, and the `find_dev_twins()` RPC uses cosine distance `<=>` for the 15 nearest candidates, the furthest profile (nemesis) and how rare your outlier is |
| **Edge Functions** | `analyze-github` fetches GitHub, reads bios, READMEs and dependencies for interests (`interests.ts`), classifies repos by topics, description, name and language (rules-based, no AI keys), finds where your commits go, reads local coding hours from commit timezones, re-ranks by shared interests, picks repos from your twin's library, writes the pair copy and logs the match |
| **Realtime** | `postgres_changes` on `feed` drives the live feed. It is private by default: you show up as "someone" until you copy a link, and only well-known builders (5,000+ followers) are named. The full `matches` log is not publicly readable. |
| **Auth** | Searching needs no login. To be *matched with*, you join with GitHub sign-in, which proves the profile is yours. You can remove yourself anytime (`/privacy`) |
| **Cron** | `forget_lookups()` runs hourly and deletes searches of people who did not join after a day |

No AI keys on purpose: no rate limits, no key errors, and the same profile always gets read the same way. Profiles are cached for 6 hours. When GitHub's own limits are hit (5,000 requests an hour, 30 commit searches a minute), returning users get their cached profile and new users see a short "very popular right now" screen with a retry timer instead of an error.

## Run it yourself

```bash
npm install
cp .env.example .env.local          # fill in your Supabase URL + anon/publishable key
npx supabase link --project-ref <ref>
npx supabase db push                 # schema, RPC, RLS, realtime, cron
npx supabase secrets set GITHUB_TOKEN=<a no-scope GitHub token>   # needed: 60 → 5,000 req/hr, commit search 10 → 30/min
npx supabase secrets set SEED_KEY=<any long random text>          # same value as SEED_KEY in .env.local; protects seeding
npx supabase functions deploy analyze-github
node --env-file=.env.local scripts/seed.mjs   # seeds ~200 well-known builders from around the world
node --env-file=.env.local scripts/seed.mjs --refresh user1 user2   # re-analyze specific builders
npm run dev
```

The "Join with GitHub" card only appears once you turn on the GitHub provider in Supabase Auth.

Add `?mock=1` to the URL to preview the story without a backend. Share links look like `/?u=torvalds`; invite links look like `/?vs=yourname`.

## Stack

Next.js 15 · TypeScript · Tailwind · Supabase (Postgres, pgvector, Edge Functions, Realtime, Auth) · html-to-image · Vercel

## License

[MIT](LICENSE)
