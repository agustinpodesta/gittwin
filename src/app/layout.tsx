import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import "./globals.css";
import { PITCH } from "@/lib/copy";

// One self-hosted accent face (italic only). Everything else uses the system stack: zero font downloads.
const serif = Fraunces({ subsets: ["latin"], style: "italic", weight: ["500"], variable: "--f-serif", display: "swap" });

export const metadata: Metadata = {
  title: "GitTwin · find the developer who codes like you",
  description: PITCH.oneLiner,
  openGraph: {
    title: "GitTwin · find the developer who codes like you",
    description: PITCH.oneLiner,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0d" },
  ],
  width: "device-width",
  initialScale: 1,
};

// Set the theme before first paint so there is no flash.
const THEME_SCRIPT = `try{var t=localStorage.getItem('gt-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="font-sans text-text antialiased overflow-x-hidden">{children}</body>
    </html>
  );
}
