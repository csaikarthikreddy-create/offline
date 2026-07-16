import type { Metadata, Viewport } from "next";
import {
  Inter,
  JetBrains_Mono,
  Playfair_Display,
  Bricolage_Grotesque,
  Caveat,
  Reenie_Beanie,
} from "next/font/google";
import CrayonDefs from "@/components/CrayonDefs";
import Grain from "@/components/Grain";
import Nav from "@/components/Nav";
import TabBar from "@/components/TabBar";
import { GradientBackground } from "@/components/ui/cotton-bubblegum-lilac";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-bricolage",
});
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-caveat",
});
const reenie = Reenie_Beanie({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-reenie",
});
const jbmono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-jbmono",
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["400"],
  variable: "--font-playfair",
});

// tolerate a scheme-less NEXT_PUBLIC_APP_URL (e.g. a bare railway domain) —
// new URL() throws on those and takes every page down with it
const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
const appUrl = rawAppUrl
  ? /^https?:\/\//.test(rawAppUrl)
    ? rawAppUrl
    : `https://${rawAppUrl}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "OFFLINE",
  description:
    "text one sentence, get people together. one shot at the door. taps turn strangers into your people.",
  icons: {
    icon: [{ url: "/favicon.gif", type: "image/gif", sizes: "32x32" }],
    shortcut: ["/favicon.gif"],
    apple: [{ url: "/apple-icon", type: "image/png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // matches the paper token per scheme; ThemeToggle keeps it in sync when
  // the user overrides the clock
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f2" },
    { media: "(prefers-color-scheme: dark)", color: "#16130e" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${jbmono.variable} ${playfair.variable} ${bricolage.variable} ${caveat.variable} ${reenie.variable} flex min-h-dvh flex-col text-ink`}
      >
        {/* theme before paint: saved pick, else after-dark by the clock */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('offline-theme');if(t!=='dark'&&t!=='light'){var h=new Date().getHours();t=(h>=20||h<6)?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})()",
          }}
        />
        <GradientBackground className="fixed inset-0 -z-10" />
        <CrayonDefs />
        <Nav />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        {/* members' bottom tabs — sticky in flow, so it reserves its own
            height and never overlaps the page's last content */}
        <TabBar />
        <Grain />
      </body>
    </html>
  );
}
