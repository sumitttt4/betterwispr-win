import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistSerif } from "geist/font/serif/variable";
import "./globals.css";

export const metadata: Metadata = {
  title: "BetterWispr for Windows - Speak it messy. Send it clean.",
  description:
    "Free, open-source (Apache 2.0), zero-account offline voice dictation for Windows. Hold Alt + Space in any app, speak naturally, and release to paste clean, app-styled text.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${GeistSans.variable} ${GeistSerif.variable} ${GeistMono.variable}`}
    >
      <body className="min-h-screen bg-[#09090B] text-[#F5F6FA] antialiased selection:bg-[#4F7CFF]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
