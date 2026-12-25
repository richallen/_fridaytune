import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getEditions,
  SHELVES,
  SHELF_COLOURS,
  SHELF_ABOUT,
  SHELF_PLAYLISTS,
  shelfSlug,
  shelfFromSlug,
} from "@/lib/editions";
import { PLAYLIST_URL } from "@/lib/spotify";
import { prisma } from "@/lib/prisma";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Jukebox from "@/components/Jukebox";
import PlayerBoot from "@/components/PlayerBoot";
import SleeveArt from "@/components/SleeveArt";

export const revalidate = 300;

type Params = { params: Promise<{ genre: string }> };

async function shelfEditions(slug: string) {
  const shelf = shelfFromSlug(slug);
  if (!shelf) return { shelf: null, items: [] };
  const editions = await getEditions();
  return { shelf, items: editions.filter((e) => e.genre === shelf) };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { genre } = await params;
  if (/^\d{4}$/.test(genre)) {
    return { title: `${genre} — Songs of the year | Friday Tune` };
  }
  const shelf = shelfFromSlug(genre);
  if (!shelf) return {};
  return { title: `${shelf} — Collections | Friday Tune` };
}

export async function generateStaticParams() {
  const editions = await getEditions();
  const years = [...new Set(editions.map((e) => new Date(e.date).getUTCFullYear()))];
  return [
    ...SHELVES.map((s) => ({ genre: shelfSlug(s) })),
    ...years.map((y) => ({ genre: String(y) })),
  ];
}

/** Songs of the year — a poster, not a shelf: giant numeral, the year's
 *  press-stock palette, and every pressing as a sleeve in the mosaic. */
function YearPoster({ year, items }: { year: number; items: Awaited<ReturnType<typeof getEditions>> }) {
  const stocks = [...new Set(items.map((e) => e.press))];
  const shelves = [...new Set(items.map((e) => e.genre).filter(Boolean))];
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1060px] px-5 pb-16 pt-10 sm:px-8">
        <p className="kicker text-center text-[9.5px]">
          <Link href="/collections" className="transition-colors hover:text-ink">
            Collections
          </Link>
          {" · "}Songs of the year
        </p>

        <h1 className="mt-4 text-center font-bricolage text-[clamp(72px,17vw,190px)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
          {year}
        </h1>
        <p className="kicker mt-3 text-center">
          {items.length} {items.length === 1 ? "single" : "singles"} · {shelves.length}{" "}
          {shelves.length === 1 ? "collection" : "collections"}
        </p>

        {/* the year's stock — every press colour it wore */}
        <div className="mx-auto mt-7 flex h-2.5 max-w-[560px] overflow-hidden rounded-full" aria-hidden="true">
          {stocks.map((c) => (
            <span key={c} className="h-full flex-1" style={{ background: c }} />
          ))}
        </div>

        {/* the mosaic — every pressing of the year */}
        <div className="mt-10 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((e) => (
            <Link
              key={e.id}
              href={`/singles/${e.issue ?? e.id}`}
              className="group block"
              title={`${e.catalogue} — ${e.title} · ${e.artist}`}
            >
              <div className="overflow-hidden rounded-[2px] border border-line bg-frame transition-transform duration-200 group-hover:-translate-y-1">
                <div className="aspect-square w-full">
                  <SleeveArt coverUrl={e.coverUrl} seed={e.id + e.title} title={e.title} />
                </div>
              </div>
              <p className="kicker mt-1.5 truncate text-[8.5px]">
                <span className="group-hover:text-vermilion">{e.catalogue}</span> {e.title}
              </p>
            </Link>
          ))}
        </div>

        <p className="mt-10 flex items-center justify-center gap-6">
          <Link href="/collections" className="u-link">
            ← All collections
          </Link>
          <Link href={`/zine/${year}`} className="u-link">
            The annual {year} — print edition →
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

export default async function ShelfPage({ params }: Params) {
  const { genre } = await params;

  if (/^\d{4}$/.test(genre)) {
    const editions = await getEditions();
    const year = Number(genre);
    const items = editions.filter((e) => new Date(e.date).getUTCFullYear() === year);
    if (!items.length) notFound();
    return <YearPoster year={year} items={items} />;
  }

  const { shelf, items } = await shelfEditions(genre);
  if (!shelf) notFound();

  const colour = SHELF_COLOURS[shelf];
  const row = await prisma.collection.findUnique({ where: { name: shelf } });
  const playlist = row?.playlistUrl ?? SHELF_PLAYLISTS[shelf] ?? null;

  return (
    <div className="min-h-screen">
      <div
        className="press-band flex min-h-dvh flex-col pb-14"
        style={{ "--press": colour } as CSSProperties}
      >
        <SiteHeader />
        <div className="mx-auto w-full max-w-[1160px] flex-1 px-5 pt-8 sm:px-8">
          <p className="kicker">
            <Link href="/collections" className="transition-colors hover:text-ink">
              Collections
            </Link>
            {" · "}
            {shelf}
          </p>

          <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
            {/* the shelf */}
            <div>
              <h1 className="font-bricolage text-[clamp(30px,5vw,46px)] font-bold uppercase leading-none tracking-[-0.02em]">
                {shelf}
              </h1>
              <p className="kicker mt-2.5">
                {items.length} {items.length === 1 ? "single" : "singles"}
              </p>

              <div className="mt-8">
                {items.length ? (
                  <Jukebox editions={items} bare />
                ) : (
                  <p className="rounded-[3px] border border-line-soft p-6 text-[13px] text-body">
                    An empty collection — the right record hasn't come along yet.
                  </p>
                )}
              </div>
            </div>

            {/* about this collection */}
            <aside className="border-t border-line-soft pt-7 lg:border-t-0 lg:border-l lg:pl-9 lg:pt-1">
              <p className="kicker">About this collection</p>
              <p className="mt-4 max-w-[34ch] text-[15px] leading-[1.8] text-body">
                {SHELF_ABOUT[shelf]}
              </p>
              <div className="mt-7 flex flex-col items-start gap-4">
                <a
                  href={playlist ?? PLAYLIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stream-pill"
                >
                  {playlist ? "This playlist on Spotify" : "The catalogue on Spotify"}
                </a>
                <Link href="/collections" className="u-link">
                  ← All collections
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1160px] px-5 pb-8 sm:px-8">
        <PlayerBoot
          track={null}
          queue={items
            .filter((e) => e.previewUrl)
            .map((e) => ({
              id: e.id,
              src: e.previewUrl!,
              title: e.title,
              artist: e.artist,
              catalogue: e.catalogue,
            }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
