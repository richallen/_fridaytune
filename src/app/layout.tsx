import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Instrument_Serif,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { PlayerProvider } from "@/components/Player";
import StickyPlayer from "@/components/StickyPlayer";

const bricolage = Bricolage_Grotesque({
  variable: "--next-bricolage",
  subsets: ["latin"],
});

const instrument = Instrument_Serif({
  variable: "--next-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--next-jakarta",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--next-jetbrains",
  subsets: ["latin"],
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
        className={`${bricolage.variable} ${instrument.variable} ${jakarta.variable} ${jetbrains.variable} antialiased`}
      >
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=new URLSearchParams(location.search).get('theme');var t=(p==='light'||p==='dark')?p:localStorage.getItem('ft-theme');if(t!=='light'&&t!=='dark')t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})()`,
          }}
        />
        <PlayerProvider>
          {children}
          <StickyPlayer />
        </PlayerProvider>
      </body>
    </html>
  );
}
