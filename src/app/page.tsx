import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getEditions,
  nextCatalogue,
  nextDropLabel,
} from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SingleLabel from "@/components/SingleLabel";
import Jukebox from "@/components/Jukebox";
import Pager from "@/components/Pager";
import PlayerBoot from "@/components/PlayerBoot";
import { PLAYLIST_URL, toEmbedUrl } from "@/lib/spotify";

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
  const page = Math.max(1, parseInt(typeof params.page === "string" ? params.page : "1") || 1);

  const editions = await getEditions();
  // legacy deep links — singles live at /singles/<issue> now
  if (sel) {
    const match = editions.find(
      (e) => String(e.issue) === sel || e.id === sel
    );
    if (match) redirect(`/singles/${match.issue ?? match.id}`);
  }
  const featured = editions[0];

  if (!featured) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col items-center justify-center px-6">
        <p className="text-lg text-muted">
          The first single lands on Friday morning.
        </p>
      </main>
    );
  }

  const PER_PAGE = 24;
  const pages = Math.max(1, Math.ceil(editions.length / PER_PAGE));
  const current = Math.min(page, pages);
  const rack = editions.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <div className="min-h-screen">
      <div
        className="press-band flex min-h-dvh flex-col pb-12"
        style={{ "--press": featured.press } as CSSProperties}
      >
        <SiteHeader />
        <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col justify-center px-5 pt-8 sm:px-8">
          <p className="kicker mb-4 text-center">This week&rsquo;s tune</p>
          <SingleLabel edition={featured} hero />
          {featured.spotifyUrl && toEmbedUrl(featured.spotifyUrl) && (
            <div className="mx-auto mt-6 w-full max-w-[1060px]">
              <iframe
                src={toEmbedUrl(featured.spotifyUrl) as string}
                className="w-full rounded-[12px] border-0"
                height="152"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                title={`Listen to “${featured.title}” on Spotify`}
              />
            </div>
          )}
          <p className="mt-6 text-center">
            <Link
              href={`/singles/${featured.issue ?? featured.id}`}
              className="u-link"
            >
              More on {featured.catalogue} →
            </Link>
          </p>
        </div>
      </div>
      <main className="mx-auto w-full max-w-[1160px] px-5 pt-10 sm:px-8">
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
            <Jukebox
              editions={rack}
              deckId={featured.id}
              total={editions.length}
              surprisePool={editions}
              searchable
            />
          </div>
          <Pager page={current} total={editions.length} perPage={PER_PAGE} />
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
