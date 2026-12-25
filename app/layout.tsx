import type { Metadata } from "next";
import "./globals.css";
import { themeBootScript } from "@/lib/theme/script";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "uvusta",
  description: "A quiet home for video edits and the techniques behind them.",
  icons: { icon: "/assets/uvusta-owl.png" },
};

// Same Google Fonts request as the prototype (Inter Tight, Instrument Serif, DM Mono,
// Fraunces with its opsz/SOFT/WONK axes). Uvusta Sans is self-hosted in /public/fonts.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@400;500&family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,100..900,0..100,0..1;1,9..144,100..900,0..100,0..1&display=swap";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Signed in: the account's theme wins (and is copied to this device). Signed out:
  // the device's saved theme.
  const session = await getSession();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript(session?.profile?.theme) }} />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>{children}</body>
    </html>
  );
}
