import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { PITCH } from "@/lib/copy";

// One variable family (weight + width + optical size), self-hosted at build time.
const sans = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-sans", axes: ["wdth", "opsz"], display: "swap" });

export const metadata: Metadata = {
  title: "GitTwin · find the developer who codes like you",
  description: PITCH.oneLiner,
  openGraph: {
    title: "GitTwin · find the developer who codes like you",
    description: PITCH.oneLiner,
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#f3f1ea", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body className="font-sans text-text antialiased overflow-x-hidden">{children}</body>
    </html>
  );
}
