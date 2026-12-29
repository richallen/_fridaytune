import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Inter_Tight,
} from "next/font/google";
import "./globals.css";
import { PlayerProvider } from "@/components/Player";
import StickyPlayer from "@/components/StickyPlayer";
import SiteTracker from "@/components/SiteTracker";
import { Analytics } from "@vercel/analytics/next";

const bricolage = Bricolage_Grotesque({
  variable: "--next-bricolage",
  subsets: ["latin"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--next-jakarta",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--next-jetbrains",
  subsets: ["latin"],
});

const interTight = Inter_Tight({
  variable: "--next-inter-tight",
  subsets: ["latin"],
  weight: "900",
});

export const metadata: Metadata = {
  title: "Friday Tune — The Weekly Sound Companion",
  description:
    "One track, every Friday, chosen and annotated by hand. The nocturnal sister publication of Sunday Dispatch.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <body
        className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable} ${interTight.variable} antialiased`}
      >
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=new URLSearchParams(location.search).get('theme');var t=(p==='light'||p==='dark')?p:localStorage.getItem('ft-theme');if(t!=='light'&&t!=='dark')t='light';document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})()`,
          }}
        />
        <PlayerProvider>
          {children}
          <StickyPlayer />
          <SiteTracker />
        </PlayerProvider>
        <Analytics />
      </body>
    </html>
  );
}
