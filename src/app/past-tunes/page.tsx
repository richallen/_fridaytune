import { getEditions, getGenres } from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Jukebox from "@/components/Jukebox";
import GenreTabs from "@/components/GenreTabs";

export const revalidate = 300;

export default async function PastTunesPage({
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
      <main className="mx-auto w-full max-w-[880px] px-5 pt-10 sm:px-8">
        <GenreTabs
          genres={getGenres(editions)}
          active={genre}
          basePath="/past-tunes"
        />
        <div className="mt-6">
          <Jukebox editions={filtered} basePath="/" title="Every pressing" />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
