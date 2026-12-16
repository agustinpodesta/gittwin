// Every user-facing string in one place. Rule: a stranger should get it in 3 seconds.
// Spotify's Audio Twin (Wrapped, Dec 2026) answers "is anyone out there who listens just like me?"
// but keeps the twin anonymous, and people went hunting for theirs. GitTwin's edge: we show you who it is.

export const COPY = {
  brand: "GitTwin",
  headline: "Your code has a twin.",
  headlineLead: "Your code has a",
  headlineAccent: "twin.",
  subhead: "Spotify won't tell you who your Audio Twin is. GitTwin finds the developer who builds exactly like you, and shows you who they are.",
  howItWorks: [
    "Type any GitHub username",
    "We read your repos and commits: your main thing and your weird side project",
    "Meet the dev who shares both",
  ],
  inputPlaceholder: "github username",
  ctaPrimary: "Find my twin",
  ctaRandom: "Try a famous dev",
  loading: [
    "Reading your repos…",
    "Finding your core repo…",
    "Digging up your weirdest side project…",
    "Searching every dev who tried GitTwin for someone just as weird…",
  ],
  tickerLabel: "Live",
  roomTitle: "Happening right now",
  roomCount: (n: number) => `${n.toLocaleString()} match${n === 1 ? "" : "es"} so far`,
  tickerEmpty: "No matches yet. Be the first.",
  tabTwin: "👯 Dev Twin",
  tabNemesis: "Nemesis",
  twinLabel: "DEV TWIN",
  nemesisLabel: "DEV NEMESIS",
  twinExplainer: "Same main thing. Same weird side quest.",
  nemesisExplainer: "Your exact opposite. Never let them review your PRs.",
  tabRoom: "Community twin",
  tabFamous: "Famous twin",
  tabCompare: (friend: string) => `You × @${friend}`,
  roomLabel: "COMMUNITY TWIN",
  famousLabel: "FAMOUS TWIN",
  compareLabel: "BLEND",
  roomExplainer: "Of everyone who has tried GitTwin, the developer who builds most like you.",
  famousExplainer: "The famous builder whose GitHub looks most like yours.",
  compareExplainer: "How your GitHub DNA lines up with your friend's.",
  roomEmpty: "No one who has tried GitTwin builds close enough to you yet (we only call 80%+ a twin). Share your link: your community twin could be next.",
  // Blend-style invite: the link carries YOUR username; the friend must enter theirs to see the score.
  inviteCta: "Compare with a friend",
  inviteCopied: "Invite link copied! Send it to a friend.",
  inviteBanner: (inviter: string) => `@${inviter} wants to know how alike you two code.`,
  inviteSubmit: (inviter: string) => `Compare with @${inviter}`,
  giftLabel: "🎁 A GIFT FROM YOUR TWIN",
  // starred = someone else's project your twin starred; built = your twin's own repo
  giftLabelFor: (source: "starred" | "built", username: string) =>
    source === "starred" ? `⭐ FROM @${username.toUpperCase()}'S STARS` : `🛠 BUILT BY @${username.toUpperCase()}`,
  rhythmLabel: "CODING RHYTHM",
  downloadStory: "Download story (9:16)",
  coreLabel: "CORE REPO",
  outlierLabel: "OUTLIER REPO",
  rarity: (shared: number, pool: number) =>
    shared <= 1
      ? `You're the only one of ${pool.toLocaleString()} devs with this outlier.`
      : `Only ${shared} of ${pool.toLocaleString()} devs share your outlier.`,
  follow: "Follow your twin on GitHub",
  download: "Download card",
  copyLink: "Copy share link",
  copied: "Link copied!",
  again: "Try another handle",
  footer: "Made at Supabase Builder Day Seoul",
  footerStack: "Postgres + pgvector · Edge Functions · Realtime · Storage",
  notFound: "We couldn't find that GitHub user. Check the spelling?",
  rateLimited: "GitHub is asking us to slow down. Try again in a minute.",
  busyTitle: "GitTwin is very popular right now",
  busyBody: "GitHub only lets us read so many profiles a minute. Yours is next in line: try again in a moment.",
  busyRetry: (s: number) => (s > 0 ? `Try again in ${s}s` : "Try again"),
  shareNote: "Sharing puts your username on the live feed. Until then you show up as “someone”.",
  someone: "Someone",
  aFriend: "a friend",
  aDev: "a community dev",
} as const;

// Text for the Builder Day submission form / social posts.
export const PITCH = {
  oneLiner: "Spotify's Audio Twin, but for developers, and you get to meet yours. GitTwin reads your GitHub, finds your core repo and your outlier repo, and matches you with the dev who shares both.",
  short: "Spotify won't tell you who your Audio Twin is. GitTwin will. One GitHub username, no login, one shareable card.",
};
