import Link from "next/link";
import { getEditions } from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Jukebox from "@/components/Jukebox";
import { PLAYLIST_URL } from "@/lib/spotify";

export const revalidate = 300;

export const metadata = {
  title: "The Archives — Friday Tune",
  description: "Every single so far. One a week, every Friday.",
};

export default async function ArchivesPage() {
  const editions = await getEditions();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[880px] px-5 pb-16 pt-10 sm:px-8">
        <p className="kicker text-center text-[9.5px]">The archives</p>
        <div className="mt-8">
          <Jukebox editions={editions} title="Every tune" />
        </div>
        <p className="mt-8 text-center">
          <Link href="/collections" className="u-link mr-6">
            Browse by Collection →
          </Link>
          <a
            href={PLAYLIST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="u-link"
          >
            The full catalogue on Spotify ↗
          </a>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
