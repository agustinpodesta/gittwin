import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";
import { PITCH } from "@/lib/copy";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--f-display", weight: ["500", "700"] });
const body = Inter({ subsets: ["latin"], variable: "--f-body" });

export const metadata: Metadata = {
  title: "GitTwin — find the developer who codes like you",
  description: PITCH.oneLiner,
  openGraph: {
    title: "GitTwin — find the developer who codes like you",
    description: PITCH.oneLiner,
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#09090B", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="bg-bg font-body text-white antialiased overflow-x-hidden">{children}</body>
    </html>
  );
}
