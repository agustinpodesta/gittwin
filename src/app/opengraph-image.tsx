import { ImageResponse } from "next/og";

export const alt = "GitTwin — Spotify's Audio Twin, for developers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#09090B",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 40, color: "#1db954", fontWeight: 800, letterSpacing: 4 }}>GITTWIN 👯</div>
        <div style={{ fontSize: 96, fontWeight: 900, marginTop: 24, lineHeight: 1 }}>Your code has a twin.</div>
        <div style={{ fontSize: 36, marginTop: 36, color: "rgba(255,255,255,0.7)", maxWidth: 950 }}>
          Spotify won&apos;t tell you who your Audio Twin is. GitTwin will. One GitHub username, no login.
        </div>
      </div>
    ),
    size,
  );
}
