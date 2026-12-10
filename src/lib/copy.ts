// Every user-facing string in one place. Rule: a stranger should get it in 3 seconds.
// The trick Spotify used: name a feeling people already have ("who else listens like me?")
// and answer it with one tap. Ours: "who else codes like me?"

export const COPY = {
  brand: "GitTwin",
  headline: "Your code has a twin.",
  subhead: "Spotify finds people who listen like you. GitTwin finds the developer who codes like you.",
  howItWorks: [
    "Type any GitHub username",
    "We read the public repos. No login needed.",
    "Meet your Dev Twin and your Dev Nemesis",
  ],
  inputPlaceholder: "github username",
  ctaPrimary: "Find my twin",
  ctaRandom: "🎲 Random builder",
  loading: [
    "Reading your commits…",
    "Counting your 2 AM pushes…",
    "Judging your fork habits…",
    "Searching the room for your twin…",
  ],
  tickerLabel: "LIVE IN THE ROOM",
  tickerEmpty: "Waiting for the first match… be it.",
  tabTwin: "👯 Dev Twin",
  tabNemesis: "⚔️ Dev Nemesis",
  twinLabel: "DEV TWIN",
  nemesisLabel: "DEV NEMESIS",
  twinExplainer: "The developer whose GitHub looks most like yours.",
  nemesisExplainer: "Your exact opposite. Never let them review your PRs.",
  download: "Download card",
  copyLink: "Copy share link",
  copied: "Link copied!",
  again: "Try another handle",
  footer: "Built in 90 minutes at Supabase Builder Day Seoul · Postgres + pgvector · Edge Functions · Realtime · Storage",
  notFound: "We couldn't find that GitHub user. Check the spelling?",
  rateLimited: "GitHub is asking us to slow down. Try again in a minute.",
} as const;

// Text for the Builder Day submission form / social posts.
export const PITCH = {
  oneLiner: "Spotify Wrapped for your GitHub: type a username, meet the developer who codes just like you, and the one who codes the exact opposite.",
  short: "Spotify tells you who listens like you. GitTwin tells you who codes like you. No login. One username. One shareable card.",
};
