import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Project pictures stay on GitHub. Vercel shrinks them to a small WebP on the way, so a 2 MB photo costs the visitor ~20 KB.
  images: {
    deviceSizes: [640],
    imageSizes: [256],
    qualities: [60],
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [
      { protocol: "https", hostname: "raw.githubusercontent.com" },
      { protocol: "https", hostname: "user-images.githubusercontent.com" },
      { protocol: "https", hostname: "repository-images.githubusercontent.com" },
      { protocol: "https", hostname: "github.com", pathname: "/user-attachments/assets/**" },
      { protocol: "https", hostname: "github.com", pathname: "/*/*/assets/**" },
    ],
  },
};

export default nextConfig;
