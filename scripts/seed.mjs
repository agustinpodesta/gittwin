// Seeds the cold-start pool by calling the deployed Edge Function in seed mode.
// Usage: node --env-file=.env.local scripts/seed.mjs
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!URL_ || !KEY) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY");

const SEEDS = [
  "torvalds", "gaearon", "sindresorhus", "antirez", "levelsio", "yyx990803", "shadcn",
  "rauchg", "karpathy", "leerob", "t3dotgg", "kentcdodds", "wesbos", "cassidoo",
  "addyosmani", "tj", "mitchellh", "geohot", "ThePrimeagen", "jessfraz", "kelseyhightower",
  "swyx", "charliermarsh", "Jarred-Sumner", "pacocoursey", "emilkowalski", "Nutlope",
  "hwchase17", "simonw", "steven-tey", "dhh", "mrdoob", "sebmarkbage", "tiangolo", "ry",
  "Rich-Harris",
];

// Optional: `node --env-file=.env.local scripts/seed.mjs --refresh user1 user2` re-analyzes just those.
const args = process.argv.slice(2);
const REFRESH = args.includes("--refresh");
const ONLY = args.filter((a) => !a.startsWith("--"));
const LIST = ONLY.length ? ONLY : SEEDS;
const DELAY_MS = Number(process.env.SEED_DELAY_MS ?? 2500);

let ok = 0;
// seed_mode stores the profile as a famous builder and skips matching (returns {ok:true}).
async function seedOne(u) {
  const res = await fetch(`${URL_}/functions/v1/analyze-github`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}`, apikey: KEY },
    body: JSON.stringify({ username: u, seed_mode: true, refresh: REFRESH }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok) { ok++; console.log(`✓ ${u}`); }
  else console.log(`✗ ${u}: ${res.status} ${body.error ?? ""}`);
}
// One at a time, ~2.5s apart: GitHub's commit search allows 30 requests/min, and the commit
// signal (core repo + local coding hours) is the best part of each profile.
for (const u of LIST) {
  await seedOne(u);
  await new Promise((r) => setTimeout(r, DELAY_MS));
}
console.log(`\nSeeded ${ok}/${LIST.length}`);
