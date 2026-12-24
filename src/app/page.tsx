import type { Metadata } from "next";
import {
  getEditions,
  getGenres,
  nextCatalogue,
  nextDropLabel,
} from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SingleLabel from "@/components/SingleLabel";
import Jukebox from "@/components/Jukebox";
import GenreTabs from "@/components/GenreTabs";
import PlayerBoot from "@/components/PlayerBoot";

// New editions land via the Friday-morning cron; revalidation keeps the
// homepage fresh without a rebuild.
export const revalidate = 300;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  const sel = typeof params.e === "string" ? params.e : null;
  const editions = await getEditions();
  const featured =
    editions.find((e) => String(e.issue) === sel || e.id === sel) ??
    editions[0];
  if (!featured) return {};
  const og = `/api/og?e=${featured.issue ?? featured.id}`;
  return {
    title: `${featured.catalogue} — ${featured.title} · ${featured.artist} | Friday Tune`,
    description: featured.dek ?? featured.notes ?? undefined,
    openGraph: {
      title: `${featured.catalogue} — ${featured.title} · ${featured.artist}`,
      description: featured.dek ?? undefined,
      images: [og],
    },
    twitter: { card: "summary_large_image", images: [og] },
  };
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const genre = typeof params.genre === "string" ? params.genre : null;
  const sel = typeof params.e === "string" ? params.e : null;

  const editions = await getEditions();
  const featured =
    editions.find((e) => String(e.issue) === sel || e.id === sel) ??
    editions[0];

  if (!featured) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col items-center justify-center px-6">
        <p className="font-instrument text-xl italic text-muted">
          The first single lands on Friday morning.
        </p>
      </main>
    );
  }

  const rack = genre ? editions.filter((e) => e.genre === genre) : editions;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1160px] px-5 pt-10 sm:px-8">
        <p className="kicker mb-4 text-center text-[9.5px]">
          This week&rsquo;s tune · {featured.dateLabel}
        </p>
        <SingleLabel edition={featured} />
        <PlayerBoot
          track={
            featured.previewUrl
              ? {
                  id: featured.id,
                  src: featured.previewUrl,
                  title: featured.title,
                  artist: featured.artist,
                  catalogue: featured.catalogue,
                }
              : null
          }
        />

        <div className="mx-auto mt-16 max-w-[880px]">
          <GenreTabs
            genres={getGenres(editions)}
            active={genre}
            basePath="/"
            currentParams={{ e: sel }}
          />
          <div className="mt-6">
            <Jukebox editions={rack} deckId={featured.id} />
          </div>
        </div>

        <p className="kicker mt-12 text-center text-[9.5px]">
          Next pressing {nextCatalogue(editions)} ·{" "}
          {nextDropLabel(editions[0])}
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
