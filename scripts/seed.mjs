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

let ok = 0;
// The very first profile has an empty pool, so the function answers 503 "pool is empty" —
// the profile is still stored. Count 503 as success.
async function seedOne(u) {
  const res = await fetch(`${URL_}/functions/v1/analyze-github`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}`, apikey: KEY },
    body: JSON.stringify({ username: u, seed_mode: true }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok || res.status === 503) { ok++; console.log(`✓ ${u}`); }
  else console.log(`✗ ${u}: ${res.status} ${body.error ?? ""}`);
}
for (let i = 0; i < SEEDS.length; i += 4) await Promise.all(SEEDS.slice(i, i + 4).map(seedOne));
console.log(`\nSeeded ${ok}/${SEEDS.length}`);
