import { ImageResponse } from "next/og";
import { markSvg } from "@/lib/mark";

export const alt = "GitTwin: Spotify's Audio Twin, for developers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Two-ink print, like the site: pink printed first, blue slightly off-register on top.
export default function OG() {
  const word = (color: string, dx: number, dy: number) => (
    <div style={{ position: "absolute", left: dx, top: dy, color, display: "flex" }}>twin.</div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#f3f1ea", color: "#1b2140", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 42, fontWeight: 800 }}>
          <img alt="" width={64} height={64} style={{ marginRight: 16 }} src={`data:image/svg+xml;base64,${Buffer.from(markSvg(64)).toString("base64")}`} />
          gittwin
        </div>
        <div style={{ display: "flex", fontSize: 112, fontWeight: 900, marginTop: 30, lineHeight: 1, letterSpacing: -5 }}>
          Your code has a&nbsp;
          <div style={{ position: "relative", display: "flex" }}>
            {word("#ff4fa3", 7, 5)}
            {word("#2f4ad0", 0, 0)}
            <div style={{ display: "flex", opacity: 0 }}>twin.</div>
          </div>
        </div>
        <div style={{ fontSize: 36, marginTop: 40, color: "#545a76", maxWidth: 980, display: "flex" }}>
          Spotify won&apos;t tell you who your Audio Twin is. GitTwin will. One GitHub username, no login.
        </div>
      </div>
    ),
    size,
  );
}
