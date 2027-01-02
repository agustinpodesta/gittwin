// What a developer cares about, read from their own words.
// Sources: bio, profile README, repo topics, repo "about", README intro, and the files (dependencies, engines).
// Every interest keeps the sentence it came from, so a match can always show its evidence.
// Rules-based: no AI keys. README text is untrusted: it is only ever scanned and quoted, never executed or followed.

// ---------- themes ----------
// human = a subject or passion (what makes a match feel personal). The rest are tech domains and count less.
// kw: matched anywhere. bio: extra words that are only trustworthy in a person's own bio.
export type Theme = { key: string; label: string; short: string; human?: boolean; kw: string; bio?: string };
export const THEMES: Theme[] = [
  { key: "climate", label: "climate & the planet", short: "Climate", human: true,
    kw: "climate|earthquakes?|seismo\\w+|natural disasters?|rewilding|volcano\\w*|climate change|global warming|sustainability|carbon (?:footprint|emissions?|intensity|neutral)|co2|co₂|emissions|renewables?|renewable energy|solar (?:power|energy|panels?|forecast\\w*)|wind (?:power|energy|farms?)|electricity (?:grid|maps?|data)|air quality|air pollut\\w+|pollution|pollutants?|electricity maps|the air you\\S* breath\\w+|biodiversity|deforestation|net[- ]zero|weather|meteorolog\\w+|rainfall|precipitation|hurricanes?|environmental (?:engineer\\w*|scien\\w+|data|impact|monitoring)|ecology|oceanography",
    bio: "environment|environmental|energy|green tech|cleantech" },
  { key: "gardening", label: "growing food & gardening", short: "Growing food", human: true,
    kw: "(?<!digital )gardens?|(?<!digital )gardening|gardeners?|grow(?:ing)? (?:food|plants|vegetables)|farming|farmers?|agricultur\\w+|hydroponics?|permaculture|houseplants?|vegetables", bio: "plants" },
  { key: "helping", label: "tools that help people", short: "Tech for good", human: true,
    kw: "disaster (?:relief|response)|humanitarian|civic tech|open government|non-?profits?|social good|tech for good|homeless\\w*|public health|crisis response|big problems", bio: "social impact|impact|charity|volunteer" },
  { key: "connecting", label: "bringing people together", short: "Connecting people", human: true,
    kw: "matches people|meet (?:people|friends|new people)|connect(?:s|ing)? people|loneliness|dating app|community garden|social network" },
  { key: "outdoors", label: "mountains & the outdoors", short: "Outdoors", human: true,
    kw: "hiking|hikers?|hikes|rock climbing|climbers?|bouldering|mountaineer\\w*|mountains?|trekking|trail running|hiking trails?|camping|backpacking|skiing|at (?:a|the) summit|outdoors", bio: "climbing|ski|nature|outdoor" },
  { key: "space", label: "space & astronomy", short: "Space", human: true,
    kw: "astronom\\w+|astrophysic\\w*|solar system|three[- ]body|n-body|orbital mechanics|planets|galaxies|nasa|satellites?|telescopes?|spacecraft|space (?:exploration|mission|travel)|black holes?|constellations?|sun position|moon position|moon phases?|place three stars|exoplanets?", bio: "outer space|space (?:nerd|geek|enthusiast|lover)|astronaut" },
  { key: "physics", label: "physics & simulation", short: "Simulation", human: true,
    kw: "physics|gravity|(?<!ios )(?<!device )(?<!android )simulat(?:ions?|or|ors)|fluid dynamics|fluid sim\\w*|particle systems?|cellular automata|game of life|soft body|cloth sim\\w*|boids|artificial life" },
  { key: "science", label: "science", short: "Science", human: true,
    kw: "scientific|(?<!computer )(?<!data )(?<!chief )scientists?|biology|biological|bioinformatics|genom\\w+|chemistry|neuroscience|proteins?|molecul\\w+|epidemiolog\\w+|physicist|(?<!computer )(?<!data )(?<!political )science(?! fiction)", bio: "phd" },
  { key: "health", label: "health & medicine", short: "Health", human: true,
    kw: "medical|medicine|mental health|healthcare|patients?|covid(?:-19)?|cancer|diabetes|meditation|mindfulness", bio: "health|doctor" },
  { key: "games", label: "making games", short: "Games", human: true,
    kw: "video ?games?|games?(?! of life)(?! boy)(?! theory)|gamedev|game[- ]?dev\\w*|game engine|game jam|ludum dare|roguelikes?|platformer|minecraft|modding|tetris|godot|unity3d|unreal engine", bio: "gamer|gaming" },
  { key: "play", label: "making things just for fun", short: "Playful things", human: true,
    kw: "just for fun|for fun|silly|playful|whimsical|pranks?|jokes?|toys|weekend project|bookmarklet", bio: "(?<=and )play|play(?=[.,!]|$)|fun" },
  { key: "retro", label: "retro computing", short: "Retro", human: true,
    kw: "retro|retrogaming|game ?boy|gameboy|nintendo|commodore|amiga|8-bit|16-bit|pico-8|chip-8|(?<!terminal )(?<!film )emulators?|windows 95|ms-dos|demoscene" },
  { key: "music", label: "music & sound", short: "Music", human: true,
    kw: "music|musicians?|musical|synths?|synthesi[sz]ers?|midi|guitars?|piano|drum machine|web ?audio|audio (?:player|engine|visuali\\w+|processing|plugin|effects?|reactive)|songs|lyrics|sound (?:effects?|design)|sequencer", bio: "dj|bass|drums|singer|audio" },
  { key: "visualart", label: "art made with code", short: "Code art", human: true,
    kw: "generative art|generative|creative cod(?:ing|er|ers)|creative technolog\\w+|procedural(?:ly)?|shaders?|glsl|p5\\.?js|processing sketch\\w*|ascii art|pixel art|pen plotter|plotter|art installation|audio-reactive|artworks?|digital art|fractals?", bio: "art|artist|visual|creative" },
  { key: "threed", label: "3D graphics", short: "3D",
    kw: "three[. ]?js|webgl|webgpu|3d|ray ?trac(?:er|ing)|ray ?marching|path ?trac(?:er|ing)|opengl|vulkan|computer graphics|blender" },
  { key: "dataviz", label: "turning data into pictures", short: "Data viz", human: true,
    kw: "data[- ]?vi[sz]\\w*|visuali[sz](?:e|es|ing|ation|ations)|d3\\.?js|d3|infographics?|charts|charting|information design" },
  { key: "maps", label: "maps & places", short: "Maps", human: true,
    kw: "(?<!source )(?<!hash )(?<!site )(?<!key )(?<!import )(?<!weak )(?<!normal )(?<!environment )(?<!shadow )(?<!depth )maps|interactive map|world map|map of|mapping (?:library|tools?|platform)|geospatial|cartograph\\w+|openstreetmap|osm|leaflet|mapbox|maplibre|gis|globe|geojson|geograph\\w+|geolocation|travel(?:l?ing|l?er|l?ers)?|street view", bio: "geo|nomad" },
  { key: "photo", label: "photos & cameras", short: "Photos", human: true,
    kw: "photos?|photograph\\w+|(?:a|phone|instant|film|digital) camera|camera app|webcam|photo wall|raw images", bio: "photo" },
  { key: "film", label: "video & film", short: "Video", human: true,
    kw: "video edit\\w+|filmmak\\w+|youtube channel|youtubers?|movies?|video player|motion graphics|stop motion|livestream\\w*|animated videos?", bio: "youtube|video|film" },
  { key: "anime", label: "anime & manga", short: "Anime", human: true, kw: "anime|manga|vtubers?|otaku|waifu" },
  { key: "languages", label: "human languages", short: "Languages", human: true,
    kw: "language learning|learn(?:ing)? (?:korean|japanese|chinese|mandarin|spanish|english|french|german|a language|languages)|korean (?:dictionary|lessons|grammar|vocabulary|language|folktales?|learners?|stories)|japanese (?:dictionary|lessons|grammar|vocabulary|learners?)|chinese (?:dictionary|characters|learners?)|vocabulary|flashcards?|anki|kanji|linguist\\w*|polyglot|pinyin|spaced repetition", bio: "languages" },
  { key: "teaching", label: "teaching others", short: "Teaching", human: true,
    kw: "tutorials?|teach(?:es|ing|er|ers)?|educators?|education(?:al)?|learn to code|beginners|students|workshops?|bootcamp|courses?|for kids|instructor", bio: "mentor|professor" },
  { key: "writing", label: "writing & books", short: "Writing", human: true,
    kw: "poetry|poems?|novels?|e-?books?|(?<!note)books|blogger|storytelling|science fiction|sci-fi", bio: "writing|writer|book|blog|stories" },
  { key: "cooking", label: "cooking & baking", short: "Cooking", human: true,
    kw: "cooking|bakers?|baking|sourdough|cooking recipes|food recipes|meal plan\\w*", bio: "chef|food|foodie" },
  { key: "coffee", label: "coffee", short: "Coffee", kw: "coffee (?:shop|brew\\w*|roast\\w*)", bio: "coffee|espresso" },
  { key: "sport", label: "sport & moving", short: "Sport", human: true,
    kw: "marathons?|cyclists?|cycling|football|soccer|basketball|fitness|workouts?|surfing|surfers?|skateboard\\w*|snowboard\\w*|strava|martial arts|bicycles?|formula 1", bio: "runner|running|biking|bikes?|swimmer|gym|yoga|tennis|sports?" },
  { key: "animals", label: "animals", short: "Animals", human: true, kw: "birds|birding|birdwatching|wildlife|animals|pets", bio: "cats?|dogs?|cat dad|dog dad" },
  { key: "money", label: "money & markets", short: "Markets", human: true,
    kw: "stock market|stocks|algorithmic trading|trading|investing|investors?|personal finance|budgeting|fintech|backtest\\w*|quantitative finance" },
  { key: "hardware", label: "hardware & electronics", short: "Hardware", human: true,
    kw: "arduino|raspberry pi|esp32|esp8266|electronics|robotics|robots?(?!\\.txt)|drones?|3d print\\w*|mechanical keyboards?|iot|firmware|nfc|soldering|fpga|microcontrollers?|embedded systems?|bluetooth", bio: "maker|embedded|hardware" },
  { key: "home", label: "self-hosting & smart homes", short: "Self-hosting", human: true, kw: "self-?host(?:ed|ing)?|home ?lab|home automation|home assistant|smart home|homekit" },
  { key: "accessibility", label: "making things accessible to everyone", short: "Accessibility", human: true, kw: "accessibility|a11y|screen readers?|assistive|color ?blind\\w*|dyslexi\\w+|disabilit\\w+|sign language" },
  { key: "privacy", label: "privacy", short: "Privacy", human: true, kw: "privacy|private by default|end-to-end encrypt\\w+|anonymity|ad ?blockers?|never leaves? (?:the|your) device|no tracking" },
  { key: "design", label: "design & typography", short: "Design", human: true, kw: "typography|typefaces?|fonts?|designers?|design systems?|icon set|color palettes?|ui design|user interface design|design engineer\\w*", bio: "design" },
  { key: "security", label: "hacking & security", short: "Security", kw: "security research\\w*|infosec|pentest\\w*|penetration test\\w*|exploits?|ctf|malware|vulnerabilit\\w+|reverse engineering|red team\\w*|bug bount\\w+|mimikatz", bio: "security|hacker" },
  { key: "localfirst", label: "local-first software", short: "Local-first", kw: "local-first|crdts?|offline-first|peer-to-peer|p2p|decentrali[sz]ed web" },
  { key: "compilers", label: "programming languages & compilers", short: "Compilers", kw: "compilers?|interpreters?|programming languages?|transpiler|type systems?|type checker|llvm|webassembly|wasm|parsers?|bytecode" },
  { key: "data", label: "databases", short: "Databases", kw: "databases?|postgres(?:ql)?|sqlite|redis|mysql|query engine|key-value store|orm" },
  { key: "ai", label: "AI", short: "AI", kw: "ai|llms?|gpt(?:-\\d)?|chatgpt|machine learning|deep learning|neural net\\w*|language models?|diffusion|ai agents?|computer vision|hand tracking|artificial intelligence|nlp" },
  { key: "terminal", label: "the command line", short: "Terminal", kw: "terminal|command[- ]line|cli|tui|zsh|bash|dotfiles|shell" },
  { key: "editors", label: "code editors", short: "Editors", kw: "neovim|nvim|vim|vscode|vs code|emacs|code editor|text editor|language server" },
  { key: "web", label: "web frameworks", short: "Web frameworks", kw: "react|vue|svelte|angular|next\\.?js|web framework|frontend framework|ui components?|server components|ruby on rails|rails|laravel|django|state management" },
  { key: "tooling", label: "build tools", short: "Build tools", kw: "bundlers?|build tools?|linters?|formatter|monorepos?|package manager|webpack|vite|rollup|esbuild|developer tools|test runner|testing framework" },
  { key: "infra", label: "servers & the cloud", short: "Cloud", kw: "kubernetes|docker|containers|terraform|devops|serverless|cloud native|observability|linux kernel|operating systems?|distributed systems?|networking" },
  { key: "mobile", label: "phone apps", short: "Phone apps", kw: "ios app|iphone|swiftui|swift|android|kotlin|flutter|react native|jetpack compose" },
  { key: "crypto", label: "crypto & web3", short: "Web3", kw: "ethereum|bitcoin|blockchain|web3|smart contracts?|solidity|defi|nfts?|zero[- ]knowledge|solana" },
];
export const THEME = Object.fromEntries(THEMES.map((t) => [t.key, t]));
const rx = (src: string) => new RegExp(`(?<![\\p{L}\\p{N}_@.-]|\\S/)(?:${src})(?![\\p{L}\\p{N}_])`, "iu");
const RX = THEMES.map((t) => ({ key: t.key, any: rx(t.kw), bio: rx(t.bio ? `${t.kw}|${t.bio}` : t.kw) }));

// ---------- reading ----------
export type Source = "bio" | "profile" | "topics" | "about" | "readme" | "mention" | "name";
export type Evidence = { source: Source; repo: string | null; quote: string; word: string };
export type Interest = { key: string; weight: number; evidence: Evidence[] };
export type Project = { name: string; url: string; about: string; made_with: string[]; stars: number; themes: string[] };
export type RepoDoc = { full: string; about: string; topics: string[]; readme: string; pkg: string; req: string; files: string[]; stars: number; deep: boolean };
export type Reading = { interests: Interest[]; themes: string[]; libs: Record<string, string[]>; projects: Project[] };

const W: Record<Source, number> = { bio: 3, profile: 2, topics: 1.5, about: 1.5, readme: 1.25, mention: 0.5, name: 1 };

const noEmoji = (s: string) => s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/:[a-z0-9_+-]+:/g, "");
export const tidy = (s: string) => noEmoji(s ?? "").replace(/\s+/g, " ").trim();

// Markdown/HTML README -> the first ~1,200 characters of actual prose, one paragraph per line.
export function readmeProse(md: string, max = 1200): string {
  if (!md) return "";
  const text = md.slice(0, 30000).replace(/\r/g, "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/```[\s\S]*?(?:```|$)/g, "\n")
    .replace(/<(script|style|table|details)[\s\S]*?<\/\1>/gi, "\n")
    .replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g, " ")
    .replace(/\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:nbsp|amp|lt|gt|quot|#\d+);/g, " ");
  const out: string[] = [];
  let size = 0, para = "";
  const flush = () => {
    const p = tidy(para.replace(/[*_`~]{1,3}/g, ""));
    para = "";
    if (p.split(" ").length < 4 || /^https?:\S+$/.test(p)) return;
    out.push(p);
    size += p.length;
  };
  const lines = text.split("\n");
  for (let i = 0; i < lines.length && size < max; i++) {
    const l = lines[i].trim();
    const heading = /^#{1,6}\s/.test(l) || /^[=-]{3,}$/.test(lines[i + 1]?.trim() ?? "");
    if (!l || heading || /^[=-]{3,}$/.test(l) || /^\|/.test(l) || /^\[[^\]]+\]:/.test(l)) {
      flush();
      // stop once the how-to part starts: it talks about commands, not about the project
      if (heading && size > 0 && /install|usage|getting started|quick ?start|set ?up|run |running|develop|licen|contribut|api|requirements|folder|table of contents/i.test(l)) break;
      continue;
    }
    if (/^(?:[-*+]|\d+\.)\s/.test(l)) flush();
    para += " " + l.replace(/^(?:[-*+>]|\d+\.)\s+/, "");
  }
  flush();
  return out.join("\n").slice(0, max + 300);
}

// The sentence around a hit, short enough for a slide.
function quoteAround(text: string, at: number, len: number, max = 130): string {
  if (text.length <= max && !text.includes("\n")) return text;
  const before = text.slice(0, at), after = text.slice(at + len);
  const s = Math.max(before.lastIndexOf("\n") + 1, ...[...before.matchAll(/[.!?]\s+(?=\S)/g)].map((m) => m.index! + m[0].length), 0);
  const eRel = after.search(/[.!?](?:\s|$)|\n/);
  const e = eRel < 0 ? text.length : at + len + eRel + (after[eRel] === "\n" ? 0 : 1);
  const sentence = text.slice(s, e).trim();
  if (sentence.length <= max) return sentence;
  const pos = at - s;
  let from = Math.max(0, pos - Math.floor((max - len) / 2));
  if (pos + len < max * 0.9) from = 0;
  let cut = sentence.slice(from, from + max);
  if (from > 0) cut = "…" + cut.replace(/^\S*\s/, "");
  if (from + max < sentence.length) cut = cut.replace(/\s\S*$/, "").replace(/[,;:]$/, "") + "…";
  return cut;
}

// ---------- libraries: what the files say it was made with ----------
// common = everyone uses it, so it never counts as something you share.
const LIBS: [RegExp, string, boolean?][] = [
  [/^(three|@react-three\/.+|threejs)$/, "Three.js"], [/^(d3|d3-.+)$/, "D3"], [/^p5$/, "p5.js"], [/^tone$/, "Tone.js"], [/^(gsap)$/, "GSAP"],
  [/^(framer-motion|motion)$/, "Motion"], [/^(leaflet|react-leaflet)$/, "Leaflet"], [/^(mapbox-gl|react-map-gl)$/, "Mapbox GL"], [/^maplibre-gl$/, "MapLibre"],
  [/^(globe\.gl|react-globe\.gl|three-globe)$/, "Globe.gl"], [/^(deck\.gl|@deck\.gl\/.+)$/, "deck.gl"], [/^cesium$/, "Cesium"], [/^phaser$/, "Phaser"], [/^(pixi\.js|@pixi\/.+)$/, "PixiJS"],
  [/^(matter-js|cannon(-es)?|@dimforge\/.+)$/, "a physics engine"], [/^(@?babylonjs.*)$/, "Babylon.js"], [/^@mediapipe\/.+$|^mediapipe$/, "MediaPipe"], [/^@tensorflow\/.+$|^tensorflow$/, "TensorFlow"],
  [/^(regl|ogl|twgl\.js)$/, "raw WebGL"], [/^remotion$/, "Remotion"], [/^(yjs|automerge|@automerge\/.+)$/, "CRDTs"], [/^electron$/, "Electron"], [/^@tauri-apps\/.+$/, "Tauri"],
  [/^(react-native|expo)$/, "React Native"], [/^(langchain|@langchain\/.+)$/, "LangChain"], [/^openai$/, "the OpenAI API"], [/^(anthropic|@anthropic-ai\/.+)$/, "the Claude API"],
  [/^(@supabase\/.+|supabase)$/, "Supabase"], [/^firebase$/, "Firebase"], [/^(prisma|@prisma\/.+)$/, "Prisma"], [/^drizzle-orm$/, "Drizzle"], [/^socket\.io(-client)?$/, "Socket.IO"],
  [/^hono$/, "Hono"], [/^(discord\.js|discord\.py)$/, "a Discord bot"], [/^(telegraf|python-telegram-bot)$/, "a Telegram bot"], [/^(ethers|viem|wagmi|web3|hardhat)$/, "Ethereum"],
  [/^astro$/, "Astro"], [/^svelte$/, "Svelte"], [/^vue$/, "Vue"], [/^solid-js$/, "SolidJS"], [/^pygame(-ce)?$/, "Pygame"], [/^(torch|pytorch.*)$/, "PyTorch"], [/^transformers$|^@huggingface\/transformers$/, "Hugging Face"],
  [/^opencv.*$/, "OpenCV"], [/^librosa$/, "librosa"], [/^(geopandas|rasterio|shapely)$/, "GeoPandas"], [/^(xarray|netcdf4)$/, "xarray"], [/^astropy$/, "Astropy"], [/^streamlit$/, "Streamlit"],
  [/^fastapi$/, "FastAPI"], [/^django$/, "Django"], [/^flask$/, "Flask"], [/^(scikit-learn|sklearn)$/, "scikit-learn"], [/^canvas-confetti$/, "confetti"],
  [/^next$/, "Next.js", true], [/^react$/, "React", true], [/^tailwindcss$/, "Tailwind", true], [/^express$/, "Express", true], [/^vite$/, "Vite", true], [/^pandas$/, "pandas", true], [/^numpy$/, "NumPy", true],
];
const COMMON = new Set(LIBS.filter((l) => l[2]).map((l) => l[1]));
export const isCommonLib = (l: string) => COMMON.has(l);

export function madeWith(d: RepoDoc): string[] {
  const names: string[] = [];
  if (d.pkg) try {
    const p = JSON.parse(d.pkg);
    names.push(...Object.keys(p.dependencies ?? {}), ...Object.keys(p.devDependencies ?? {}), ...Object.keys(p.peerDependencies ?? {}));
  } catch { /* not JSON, skip */ }
  if (d.req) names.push(...d.req.split("\n").map((l) => l.trim().toLowerCase().split(/[=<>~![; ]/)[0]).filter((l) => l && !l.startsWith("#") && !l.startsWith("-")));
  const out = new Set<string>();
  const f = new Set(d.files);
  if (f.has("project.godot")) out.add("Godot");
  if (f.has("ProjectSettings") && f.has("Assets")) out.add("Unity");
  if (d.files.some((x) => x.endsWith(".uproject"))) out.add("Unreal Engine");
  if (d.files.some((x) => x.endsWith(".ino")) || f.has("platformio.ini")) out.add("Arduino");
  if (d.files.some((x) => x.endsWith(".xcodeproj"))) out.add("Xcode");
  for (const [re, label] of LIBS) if (names.some((n) => re.test(n))) out.add(label);
  return [...out].sort((a, b) => Number(COMMON.has(a)) - Number(COMMON.has(b))).slice(0, 5);
}

// ---------- interests ----------
const LISTY = /^awesome|dotfiles$|^\.github$/i;
export function readPerson(bio: string, profileReadme: string, docs: RepoDoc[]): Reading {
  const found = new Map<string, (Evidence & { w: number })[]>();
  const add = (key: string, e: Evidence, w: number) => {
    const list = found.get(key) ?? [];
    // one piece of evidence per place (the strongest): a repo can't vote five times for itself
    const same = list.findIndex((x) => x.repo === e.repo && (e.repo !== null || x.source === e.source));
    if (same < 0) list.push({ ...e, w });
    else if (list[same].w < w) list[same] = { ...e, w };
    found.set(key, list);
  };
  const scan = (text: string, source: Source, repo: string | null) => {
    if (!text) return;
    for (const t of RX) {
      const m = (source === "bio" ? t.bio : t.any).exec(text);
      if (m) add(t.key, { source, repo, quote: quoteAround(text, m.index, m[0].length), word: m[0] }, W[source]);
    }
  };

  scan(tidy(bio), "bio", null);
  scan(readmeProse(profileReadme), "profile", null);
  const libs: Record<string, string[]> = {};
  const projects: Project[] = [];
  for (const d of docs) {
    const short = d.full.split("/").pop()!;
    if (LISTY.test(short)) continue;
    const about = tidy(d.about);
    const prose = d.deep ? readmeProse(d.readme) : "";
    scan(about, "about", d.full);
    if (d.topics.length) for (const t of RX) {
      const hit = d.topics.find((x) => t.any.test(x.replace(/-/g, " ")));
      if (hit) add(t.key, { source: "topics", repo: d.full, quote: about || `#${hit}`, word: hit.replace(/-/g, " ") }, W.topics);
    }
    // A README only speaks for the project when there is no description; otherwise it is a faint hint.
    scan(prose.slice(0, about ? 600 : 300), about ? "mention" : "readme", d.full);
    for (const t of RX) {
      const m = t.any.exec(short.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_.]/g, " "));
      if (m) add(t.key, { source: "name", repo: d.full, quote: about || short, word: m[0] }, W.name);
    }
    if (!d.deep) continue;
    const mw = madeWith(d);
    for (const l of mw) if (!COMMON.has(l) && (libs[l]?.length ?? 0) < 3) (libs[l] ??= []).push(d.full);
    projects.push({
      name: d.full, url: `https://github.com/${d.full}`, stars: d.stars, made_with: mw,
      about: clip(about || prose.split("\n")[0]?.split(/(?<=[.!?])\s/)[0] || ""),
      themes: [],
    });
  }

  const interests = [...found.entries()].map(([key, ev]) => {
    const sorted = ev.sort((a, b) => b.w - a.w);
    // diminishing returns: ten React repos are one interest, not ten
    const weight = sorted.reduce((s, e, i) => s + e.w / (1 + i * 0.5), 0) * (THEME[key].human ? 1 : 0.6);
    return { key, weight: +weight.toFixed(2), evidence: sorted.slice(0, 4).map(({ w: _w, ...e }) => e) };
  }).filter((i) => i.weight >= 0.8).sort((a, b) => b.weight - a.weight).slice(0, 12);
  for (const p of projects) p.themes = interests.filter((i) => (found.get(i.key) ?? []).some((e) => e.repo === p.name)).map((i) => i.key);
  return { interests, themes: interests.map((i) => i.key), libs, projects: projects.filter((p) => p.about).slice(0, 6) };
}
export const clip = (s: string, n = 140) => (s.length <= n ? s : s.slice(0, n).replace(/\s\S*$/, "").replace(/[,;:]$/, "") + "…");

// Themes in a loose repo (used to pick gifts)
export function themesOf(text: string, topics: string[]): string[] {
  const all = `${tidy(text)}\n${topics.map((t) => t.replace(/-/g, " ")).join("\n")}`;
  return RX.filter((t) => t.any.test(all)).map((t) => t.key);
}

// ---------- comparing two people ----------
// Rare interests count more: sharing "growing food" says a lot, sharing "AI" says little.
export type Counts = Record<string, number>;
export const rarity = (key: string, counts: Counts, pool: number) =>
  Math.log((pool + 8) / ((counts[key] ?? 0) + 4)) * (THEME[key]?.human ? 1.4 : 0.7);

export function interestMatch(a: Interest[], b: Interest[], counts: Counts, pool: number) {
  const B = new Map((b ?? []).map((i) => [i.key, i]));
  const val = (i: Interest) => Math.min(i.weight, 5) ** 0.6 * rarity(i.key, counts, pool);
  const norm = (l: Interest[]) => Math.sqrt((l ?? []).slice(0, 8).reduce((s, i) => s + val(i) ** 2, 0)) || 1;
  const shared = (a ?? []).filter((i) => B.has(i.key) && THEME[i.key])
    .map((i) => ({ key: i.key, mine: i, theirs: B.get(i.key)!, s: val(i) * val(B.get(i.key)!) }))
    .sort((x, y) => y.s - x.s);
  // Half: how much of you overlaps overall. Half: whether they share the thing you care about MOST.
  const overall = Math.min(1, shared.reduce((s, x) => s + x.s, 0) / (norm(a) * norm(b)));
  const top = Math.max(0.01, ...(a ?? []).map(val));
  const sim = shared.length ? 0.5 * overall + 0.5 * Math.min(1, Math.sqrt(shared[0].s) / top) : 0;
  return { sim, shared };
}

// ---------- is the match concrete? ----------
// "Docker" and "Terraform" are both infrastructure, but that alone is not something two people share.
// Full marks need one actual word in common; without it a personal subject keeps more than a tech one.
type Shared = ReturnType<typeof interestMatch>["shared"];
const wordKey = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/s$/, "");
export function concreteness(shared: Shared): number {
  const sameWord = shared.some((s) => {
    const theirs = new Set(s.theirs.evidence.map((e) => wordKey(e.word)));
    return s.mine.evidence.some((e) => theirs.has(wordKey(e.word)));
  });
  if (sameWord) return 1;
  return shared.some((s) => THEME[s.key].human) ? 0.93 : 0.85;
}

// Languages count a little: a twin who writes in nothing you write in loses up to 10%.
// Markup and shell are in everyone's repos, and JavaScript, TypeScript, Vue and Svelte are one family.
type Lang = { lang: string; pct: number };
const SIDE_LANGS = new Set(["HTML", "CSS", "SCSS", "Shell", "Makefile", "Dockerfile", "MDX", "Jupyter Notebook"]);
function mainLangs(list: Lang[] | null | undefined) {
  const out = new Map<string, number>();
  let total = 0;
  for (const { lang, pct } of list ?? []) {
    if (SIDE_LANGS.has(lang)) continue;
    const k = /^(JavaScript|TypeScript|Vue|Svelte)$/.test(lang) ? "JS family" : lang;
    out.set(k, (out.get(k) ?? 0) + pct);
    total += pct;
  }
  return { out, total };
}
// Except when both clearly live the same personal subject (it shows up in two places for each of them):
// two people building earthquake monitors are a match in any language.
export const deepShared = (shared: Shared) =>
  shared.some((s) => THEME[s.key].human && s.mine.evidence.length >= 2 && s.theirs.evidence.length >= 2);
export function languageFit(a: Lang[] | null | undefined, b: Lang[] | null | undefined, shared: Shared): number {
  if (deepShared(shared)) return 1;
  const A = mainLangs(a), B = mainLangs(b);
  if (!A.total || !B.total) return 0.95; // can't tell
  let overlap = 0;
  for (const [k, v] of A.out) overlap += Math.min(v / A.total, (B.out.get(k) ?? 0) / B.total);
  return 0.9 + 0.1 * Math.min(1, overlap / 0.5);
}
