import type { Metadata } from "next";
import {
  getEditions,
  nextCatalogue,
  nextDropLabel,
} from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SingleLabel from "@/components/SingleLabel";
import Jukebox from "@/components/Jukebox";
import PlayerBoot from "@/components/PlayerBoot";
import { PLAYLIST_URL } from "@/lib/spotify";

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
  const sel = typeof params.e === "string" ? params.e : null;

  const editions = await getEditions();
  const featured =
    editions.find((e) => String(e.issue) === sel || e.id === sel) ??
    editions[0];

  if (!featured) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col items-center justify-center px-6">
        <p className="text-lg text-muted">
          The first single lands on Friday morning.
        </p>
      </main>
    );
  }

  const rack = editions;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1160px] px-5 pt-10 sm:px-8">
        <p className="kicker mb-4 text-center">This week&rsquo;s tune</p>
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
          queue={editions
            .filter((e) => e.previewUrl)
            .map((e) => ({
              id: e.id,
              src: e.previewUrl!,
              title: e.title,
              artist: e.artist,
              catalogue: e.catalogue,
            }))}
        />

        <div className="mx-auto mt-16 max-w-[880px]">
          <div>
            <Jukebox editions={rack} deckId={featured.id} />
          </div>
          <p className="mt-6 text-center">
            <a
              href={PLAYLIST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="u-link"
            >
              The full catalogue on Spotify ↗
            </a>
          </p>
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
