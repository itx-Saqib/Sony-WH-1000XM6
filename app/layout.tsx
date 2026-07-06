import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SmoothScroller from "./components/SmoothScroller";
import PerformanceLogger from "./components/PerformanceLogger";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sony-wh-1000xm6.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Sony WH-1000XM6 | Premium Noise Cancelling Headphones",
  description: "Experience silence perfected. Sony WH-1000XM6 flagship wireless noise cancelling headphones.",
  openGraph: {
    title: "Sony WH-1000XM6",
    description: "Experience silence perfected.",
    images: ["/headphoneframes/frame_001.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
      </head>
      <body className="min-h-full flex flex-col">
        <PerformanceLogger />
        <SmoothScroller>{children}</SmoothScroller>
      </body>
    </html>
  );
}
