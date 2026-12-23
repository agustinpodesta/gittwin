// A picture for a project, the way a song has an album cover. We only pass on a link to an image its
// author already published on GitHub (social preview, else the first real picture in the README).
const HOSTS = new Set(["raw.githubusercontent.com", "user-images.githubusercontent.com", "repository-images.githubusercontent.com"]);
const NOT_A_PICTURE = /badge|shield|travis|codecov|coveralls|sponsor|backer|contributor|opencollective|star-history|\.svg|\.gif|\.mp4|\.mov/i;

export function githubImage(src: string, full: string): string | null {
  let u: URL;
  try {
    u = new URL(src.trim(), `https://raw.githubusercontent.com/${full}/HEAD/`);
  } catch {
    return null;
  }
  if (src.startsWith("/")) u = new URL(`https://raw.githubusercontent.com/${full}/HEAD${src}`);
  if (u.hostname === "github.com") {
    const file = u.pathname.match(/^\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+)$/);
    if (file) u = new URL(`https://raw.githubusercontent.com/${file[1]}/${file[2]}`);
    else if (!/^\/(user-attachments\/assets|[^/]+\/[^/]+\/assets)\//.test(u.pathname)) return null;
  } else if (!HOSTS.has(u.hostname)) return null;
  if (u.protocol !== "https:" || NOT_A_PICTURE.test(u.pathname)) return null;
  u.search = "";
  return u.href;
}

export function readmeImage(md: string, full: string): string | null {
  const found = md.slice(0, 30000).matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)|<img\b[^>]*>/gi);
  for (const m of found) {
    const tag = m[0];
    const src = m[2] ?? tag.match(/\bsrc\s*=\s*["']?([^"'\s>]+)/i)?.[1];
    const width = Number(tag.match(/\bwidth\s*=\s*["']?(\d+)(?!\d*%)/i)?.[1] ?? 999);
    if (!src || width < 80 || NOT_A_PICTURE.test(m[1] ?? "")) continue;
    const ok = githubImage(src, full);
    if (ok) return ok;
  }
  return null;
}

/** One cheap GraphQL call for a handful of repos. Never fails the match: no picture is fine. */
export async function repoImages(repos: string[], headers: HeadersInit): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const list = [...new Set(repos)].filter((r) => /^[\w.-]+\/[\w.-]+$/.test(r)).slice(0, 8);
  if (!list.length) return out;
  const q = list.map((r, i) => {
    const [o, n] = r.split("/");
    return `r${i}: repository(owner: ${JSON.stringify(o)}, name: ${JSON.stringify(n)}) { isPrivate usesCustomOpenGraphImage openGraphImageUrl a: object(expression: "HEAD:README.md") { ... on Blob { text } } b: object(expression: "HEAD:readme.md") { ... on Blob { text } } }`;
  }).join("\n");
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ query: `{${q}}` }), signal: AbortSignal.timeout(3500),
    });
    const data = res.ok ? (await res.json()).data ?? {} : {};
    list.forEach((full, i) => {
      const r = data[`r${i}`];
      if (!r || r.isPrivate) return;
      const img = (r.usesCustomOpenGraphImage ? githubImage(r.openGraphImageUrl, full) : null) ?? readmeImage(r.a?.text ?? r.b?.text ?? "", full);
      if (img) out.set(full, img);
    });
  } catch (e) {
    console.error("repo images", e);
  }
  return out;
}
