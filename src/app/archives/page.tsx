import { getEditions, getGenres } from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Jukebox from "@/components/Jukebox";
import GenreTabs from "@/components/GenreTabs";
import { PLAYLIST_URL } from "@/lib/spotify";

export const revalidate = 300;

export const metadata = {
  title: "The Archives — Friday Tune",
  description: "Every single pressed so far. One a week, every Friday.",
};

export default async function ArchivesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const genre = typeof params.genre === "string" ? params.genre : null;

  const editions = await getEditions();
  const filtered = genre ? editions.filter((e) => e.genre === genre) : editions;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[880px] px-5 pb-16 pt-10 sm:px-8">
        <p className="kicker text-center text-[9.5px]">The complete pressing history</p>
        <div className="mt-8">
          <GenreTabs
            genres={getGenres(editions)}
            active={genre}
            basePath="/archives"
          />
        </div>
        <div className="mt-6">
          <Jukebox editions={filtered} basePath="/" title="Every pressing" />
        </div>
        <p className="mt-8 text-center">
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
