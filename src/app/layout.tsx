import type { Metadata, Viewport } from "next";
import {
  Inter,
  JetBrains_Mono,
  Playfair_Display,
  Bricolage_Grotesque,
  Caveat,
  Reenie_Beanie,
} from "next/font/google";
import Grain from "@/components/Grain";
import Nav from "@/components/Nav";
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

export const metadata: Metadata = {
  title: "offline",
  description:
    "text one sentence, get a party. one shot at the door. taps turn strangers into your people.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ff2d92",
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
        <GradientBackground className="fixed inset-0 -z-10" />
        <Nav />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <Grain />
      </body>
    </html>
  );
}
