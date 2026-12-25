import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEditions } from "@/lib/editions";
import { toEmbedUrl } from "@/lib/spotify";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SingleLabel from "@/components/SingleLabel";
import PlayerBoot from "@/components/PlayerBoot";
import CopyLink from "@/components/CopyLink";

export const revalidate = 300;

type Params = { params: Promise<{ id: string }> };

async function findEdition(id: string) {
  const editions = await getEditions();
  const edition =
    editions.find((e) => String(e.issue) === id || e.id === id) ?? null;
  return { editions, edition };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const { edition } = await findEdition(id);
  if (!edition) return {};
  const og = `/api/og?e=${edition.issue ?? edition.id}`;
  return {
    title: `${edition.catalogue} — ${edition.title} · ${edition.artist} | Friday Tune`,
    description: edition.dek ?? edition.notes ?? undefined,
    openGraph: {
      title: `${edition.catalogue} — ${edition.title} · ${edition.artist}`,
      description: edition.dek ?? undefined,
      images: [og],
    },
    twitter: { card: "summary_large_image", images: [og] },
  };
}

export default async function SinglePage({ params }: Params) {
  const { id } = await params;
  const { editions, edition } = await findEdition(id);
  if (!edition) notFound();

  const idx = editions.findIndex((e) => e.id === edition.id);
  const newer = idx > 0 ? editions[idx - 1] : null;
  const older = idx >= 0 && idx < editions.length - 1 ? editions[idx + 1] : null;
  const hasAbout = !!(edition.artistBio || edition.albumBio || edition.album);
  const embedUrl = edition.spotifyUrl ? toEmbedUrl(edition.spotifyUrl) : null;

  return (
    <div className="min-h-screen">
      <div
        className="press-band flex min-h-dvh flex-col pb-12"
        style={{ "--press": edition.press } as CSSProperties}
      >
        <SiteHeader />
        <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col justify-center px-5 py-8 sm:px-8">
          <p className="kicker mb-4 text-center">
            <Link href="/archives" className="transition-colors hover:text-ink">
              The archives
            </Link>
            {" · "}
            {edition.catalogue}
          </p>
          {hasAbout ? (
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
              <SingleLabel edition={edition} />
              <aside className="flex flex-col gap-9">
                {edition.artistBio && (
                  <section>
                    <p className="kicker">The artist</p>
                    <h2 className="mt-2 font-bricolage text-[21px] font-bold uppercase leading-[1.05] tracking-[-0.02em]">
                      {edition.artist}
                    </h2>
                    <p className="mt-3.5 text-[14.5px] leading-[1.75] text-body">
                      {edition.artistBio}
                    </p>
                  </section>
                )}
                {(edition.albumBio || edition.album) && (
                  <section className={edition.artistBio ? "border-t border-line-soft pt-8" : ""}>
                    <p className="kicker">The album</p>
                    <h2 className="mt-2 font-bricolage text-[21px] font-bold uppercase leading-[1.05] tracking-[-0.02em]">
                      {edition.album ?? "The album"}
                    </h2>
                    {(edition.albumYear || edition.albumLabel) && (
                      <p className="kicker mt-2">
                        {[edition.albumYear, edition.albumLabel].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    {edition.albumBio && (
                      <p className="mt-3.5 text-[14.5px] leading-[1.75] text-body">
                        {edition.albumBio}
                      </p>
                    )}
                  </section>
                )}
              </aside>
            </div>
          ) : (
            <SingleLabel edition={edition} />
          )}

          {embedUrl && (
            <div className="mx-auto mt-8 w-full max-w-[1060px]">
              <p className="kicker mb-3">The full record · via Spotify</p>
              <iframe
                src={embedUrl}
                className="w-full rounded-[12px] border-0"
                height="152"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                title={`Listen to “${edition.title}” on Spotify`}
              />
            </div>
          )}
        </div>
      </div>
      <main className="mx-auto w-full max-w-[1160px] px-5 pb-8 pt-10 sm:px-8">
        <PlayerBoot
          track={
            edition.previewUrl
              ? {
                  id: edition.id,
                  src: edition.previewUrl,
                  title: edition.title,
                  artist: edition.artist,
                  catalogue: edition.catalogue,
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

        {/* neighbouring pressings */}
        <nav className="mx-auto mt-10 flex max-w-[880px] items-baseline justify-between">
          {older ? (
            <Link
              href={`/singles/${older.issue ?? older.id}`}
              className="kicker transition-colors hover:text-vermilion"
            >
              ← {older.catalogue}
            </Link>
          ) : (
            <span />
          )}
          <CopyLink />
          {newer ? (
            <Link
              href={`/singles/${newer.issue ?? newer.id}`}
              className="kicker transition-colors hover:text-vermilion"
            >
              {newer.catalogue} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </main>
      <SiteFooter />
    </div>
  );
}
