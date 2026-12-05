import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Status 402 — Demo Publisher",
  description: "İnsanlara bedava, botlara lisanslı. Monad üzerinde içerik lisans protokolü.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased bg-neutral-950 text-neutral-100`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
