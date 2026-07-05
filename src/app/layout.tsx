import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://jeevana.app"),
  title: {
    default: "Jeevana",
    template: "%s | Jeevana",
  },
  description:
    "AI-first Life Operating System untuk mencatat aktivitas, finansial, habit, reminder, dan insight hidup melalui percakapan natural.",
  applicationName: "Jeevana",
  keywords: [
    "Jeevana",
    "AI Life OS",
    "life tracking",
    "personal analytics",
    "Vercel",
    "Next.js",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${outfit.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)]">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
