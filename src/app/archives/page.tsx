import Link from "next/link";
import { getEditions } from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Jukebox from "@/components/Jukebox";
import Pager from "@/components/Pager";
import { PLAYLIST_URL } from "@/lib/spotify";

export const revalidate = 300;

export const metadata = {
  title: "The Archives — Friday Tune",
  description: "Every single so far. One a week, every Friday.",
};

export default async function ArchivesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(typeof params.page === "string" ? params.page : "1") || 1);

  const editions = await getEditions();
  const PER_PAGE = 24;
  const pages = Math.max(1, Math.ceil(editions.length / PER_PAGE));
  const current = Math.min(page, pages);
  const rack = editions.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[880px] px-5 pb-16 pt-10 sm:px-8">
        <p className="kicker text-center text-[9.5px]">The archives</p>
        <div className="mt-8">
          <Jukebox
            editions={rack}
            title="Every tune"
            total={editions.length}
            surprisePool={editions}
            searchable
          />
        </div>
        <Pager page={current} total={editions.length} perPage={PER_PAGE} basePath="/archives" />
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
