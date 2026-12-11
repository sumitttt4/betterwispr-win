import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

const TITLE = "BetterWispr for Windows - Speak it messy. Send it clean.";
const DESCRIPTION =
  "Free, open-source (Apache 2.0), zero-account offline voice dictation for Windows. Hold Alt + Space in any app, speak naturally, and release to paste clean, app-styled text.";

export const metadata: Metadata = {
  // Set NEXT_PUBLIC_SITE_URL (e.g. https://betterwispr.app) at build time so link previews get absolute URLs.
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "BetterWispr for Windows", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`light ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <link rel="preload" href="/fonts/LiberationSerif-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {/* Set the theme before paint: saved choice, else the OS preference. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("bw-site-theme");if(t!=="dark")t="light";document.documentElement.classList.toggle("light",t==="light");document.documentElement.classList.toggle("dark",t!=="light")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-canvas text-fg antialiased selection:bg-[#4F7CFF]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
