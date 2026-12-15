// Seeds the cold-start pool by calling the deployed Edge Function in seed mode.
// Usage: node --env-file=.env.local scripts/seed.mjs
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!URL_ || !KEY) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY");

const SEEDS = [
  // original 36
  "torvalds", "gaearon", "sindresorhus", "antirez", "levelsio", "yyx990803", "shadcn", "rauchg", "karpathy", "leerob", "t3dotgg", "kentcdodds", "wesbos", "cassidoo", "addyosmani", "tj", "mitchellh", "geohot", "ThePrimeagen", "jessfraz", "kelseyhightower", "swyx", "charliermarsh", "Jarred-Sumner", "pacocoursey", "emilkowalski", "Nutlope", "hwchase17", "simonw", "steven-tey", "dhh", "mrdoob", "sebmarkbage", "tiangolo", "ry", "Rich-Harris",
  // global pool (Dec 15): web, systems, AI/ML, games, mobile, security, crypto, devtools; Korea, Japan, China, India, Europe, LatAm, Africa
  "acdlite", "adamwathan", "afc163", "ahastudio", "ajeetdsouza", "akien-mga", "akitaonrails", "andrewrk", "antfu", "atinux", "AUTOMATIC1111", "azu", "bartlomieju", "Beomi", "brendandburns", "brendangregg", "BurntSushi", "bvaughn", "calebporzio", "carlospolop", "chrismccord", "code-yeongyu", "colinhacks", "comfyanonymous", "dai-shi", "dandavison", "danielmiessler", "danielroe", "defunkt", "developit", "devongovett", "devxoul", "diego3g", "drcmda", "dtolnay", "evanw", "fabpot", "fasterthanlime", "fchollet", "felangel", "feross", "filipedeschamps", "floooh", "folke", "freekmurze", "gakonst", "gentilkiwi", "getify", "ggerganov", "gkjohnson", "gndx", "graykode", "gvanrossum", "hahwul", "hiteshchoudhary", "honnibal", "ines", "ireade", "isaacs", "jakevdp", "JakeWharton", "jaredpalmer", "jart", "jbeda", "jeresig", "jerryjliu", "jesseduffield", "jlongster", "jojoldu", "jonhoo", "josevalim", "julien-c", "junegunn", "junhoyeo", "jxnl", "karalabe", "kdy1", "kennethreitz", "kentonv", "kunal-kushwaha", "Kyubyong", "lidge-jun", "lllyasviel", "lucacasonato", "lucidrains", "lukeed", "marvinhagemeister", "matklad", "mattn", "matz", "midudev", "minimaxir", "minirang", "mitsuhiko", "mjackson", "mojombo", "Mugen87", "mxcl", "mxstbr", "ndb796", "nicklockwood", "nunomaduro", "ocornut", "onevcat", "outsideris", "paulirish", "pi0", "posva", "raon0211", "raysan5", "reduz", "rickiepark", "ring04h", "robpike", "rrousselGit", "rsc", "ruanyf", "rwightman", "ryanflorence", "s0md3v", "samchon", "samuelcolvin", "sayakpaul", "serranoarevalo", "sharkdp", "shykes", "sophiebits", "sorrycc", "soumith", "spf13", "steveklabnik", "swisskyrepo", "sxzz", "taylorotwell", "tenderlove", "thockin", "thomwolf", "tjdevries", "TkDodo", "Torantulino", "transitive-bullshit", "transmissions11", "trustin", "twostraws", "uhyo", "unicodeveloper", "utilForever", "vbuterin", "vjeux", "wesm", "willmcgugan", "wycats", "xenova", "Yeachan-Heo", "yoheinakajima", "yunjey", "yusukebe", "zenorocha", "ZeroCho", "zkat", "zzsza",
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
