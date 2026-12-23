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
    "We read your bio, your projects and what they're about",
    "Meet the dev who cares about the same things",
  ],
  inputPlaceholder: "github username",
  ctaPrimary: "Find my twin",
  ctaRandom: "Try a famous dev",
  loading: [
    "Reading your repos…",
    "Reading what your projects are about…",
    "Working out what you care about…",
    "Comparing you with everyone in GitTwin…",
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
  whyTitle: "Why you matched",
  replay: "Replay",
  story: {
    aria: "Your twin, revealed step by step",
    skip: "Skip",
    cancel: "Cancel",
    searching: "Looking for your twin",
    reading: (u: string) => `Reading @${u}'s projects…`,
    found: "Found them.",
    foundFriend: "Here we go.",
    foundKm: (km: number) => `They're ${km.toLocaleString("en-US")} km away from you.`,
    foundNear: "They're right around the corner from you.",
    foundIn: (place: string) => `They're in ${place}.`,
    foundSomewhere: "They don't say where they live. They do say a lot in their code.",
    back: "Back",
    whoIn: "Your twin is in",
    whoNowhere: "Your twin's city is a secret",
    whoFriend: (u: string) => `This is @${u}`,
    fact: { codes: "Usually codes in the", since: "Joined GitHub", lang: "Writes most in", projects: "Public projects" },
    partOfDay: (h: number) => (h < 5 ? "Small hours" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : h < 21 ? "Evening" : "Late night"),
    itsThem: (u: string) => `It's @${u}`,
    you: "you",
    source: { bio: "GitHub bio", profile: "profile page", readme: "README", topics: "topics", about: "", name: "", files: "" },
    // ["You're both into science", "You both starred d3"] -> "You're both into science too, and you both starred d3."
    also: (t: string[]) => {
      const into = t.filter((x) => x.startsWith("You're both into ")).map((x) => x.slice(17));
      const rest = t.filter((x) => !x.startsWith("You're both into ")).map((x) => x.charAt(0).toLowerCase() + x.slice(1));
      const parts = [...(into.length ? [`${into.join(" and ")}`] : []), ...rest];
      return `Also: ${parts.join(", and ")}.`;
    },
    library: "From your twin's library",
    libraryFriend: (at: string) => `From ${at}'s library`,
    madeBy: (at: string) => `made by ${at}`,
    starredBy: (at: string, owner: string) => `by @${owner}, starred by ${at}`,
    mightLike: "We think you might like it.",
    another: "Show me another",
    star: "Star it on GitHub",
    score: (u: string) => `Your match with @${u}`,
    next: { who: "How you're connected", why: "From their library", library: "Your score", score: "Get your card" },
  },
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
