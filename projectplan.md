# GitTwin — Builder Day Seoul plan

- [x] Scaffold Next.js 15 + Tailwind + deps
- [x] Migration: dev_profiles (vector(16)), matches, find_dev_twins RPC, RLS, realtime, twin-cards bucket
- [x] Edge Function `analyze-github` (GitHub fetch, chronotype, zodiac, badge, roast, embedding, cache 6h)
- [x] Seed script (36 builders)
- [x] UI: hero, random builder, ticker, twin/nemesis card, PNG export + Storage upload, ?u= deep link
- [x] Plain-language pitch copy (src/lib/copy.ts) + README
- [x] Public GitHub repo
- [x] v2 matching: AI core/outlier repo classification (12-domain vector(12)), keyword fallback, outlier-aware re-rank, rarity stat, twin's repo pick, follow-your-twin button
- [x] v3: Blend-style compare link (?vs=), famous twin + room twin, 9:16 story card (1080x1920 export)
- [x] v3: flyer redesign: real GitHub metadata (location/company/joined/followers), languages bar, AI core/outlier lines, gift from your twin, local-time coding rhythm; zodiac removed
- [x] Supabase project "gittwin" (Seoul, ref rvcwyeoetzhrpwoqqzac): linked, schema pushed, analyze-github deployed, smoke-tested
- [x] Removed OpenAI: rules-based classifier + commit signal (core = most-committed repo incl. org repos, mirror filter, junk-outlier filter), tested on 12 real devs
- [x] GITHUB_TOKEN set (bad-token safe: falls back to anonymous on 401); 36/36 seeded, 33 with local-time rhythm, 32 with commit-based core repos
- [x] Real end-to-end matches verified (room twin, famous twin, friend compare, nemesis, live ticker)
- [x] Deployed to Vercel: https://gittwin.vercel.app (env: Supabase URL + publishable key only); OG share image added
- [ ] Submit live URL + repo to Builder Day Seoul (user does this manually)
- [ ] Polish: "Seoul Room Leaderboard" (top languages / chronotypes in the room)

- [x] Demo prep: test matches cleared from the live ticker; 34/36 famous profiles with commit-based data
- [ ] Submit https://gittwin.vercel.app + repo on supabase.com/builderday/city/seoul (user does this manually)
- [x] Redesign (Dec 15): humanapi-style paper/ink/one-accent, Fraunces italic accent, hero diagram, live room feed, light/dark; deployed
- [x] Global launch prep (Dec 15): busy screen + stale-cache fallback, Community twin rename, private-by-default feed table, famous pool 36 -> 197 verified devs worldwide
- [x] Interests (Dec 23): reads bio, profile README, repo descriptions, READMEs and dependencies; matches on rare shared interests; every reason shows a quote from both people
- [x] Pool 197 -> 261: added people known for a subject (climate, maps, space, gardening, languages, art, accessibility)
- [x] Staged reveal (Dec 23): spinning globe -> who they are -> how you're connected -> from their library -> score; swipe, wheel, keys, skip and replay
- [x] Card shows the strongest reason with both quotes; "Save story" export verified at 1080x1920
