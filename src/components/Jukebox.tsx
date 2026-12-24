import Link from "next/link";
import type { Edition } from "@/lib/editions";
import StripPlayButton from "@/components/StripPlayButton";
import SurpriseButton from "@/components/SurpriseButton";

export default function Jukebox({
  editions,
  title = "The Archives",
  deckId,
  bare = false,
  total,
  surprisePool,
}: {
  editions: Edition[];
  title?: string;
  deckId?: string;
  /** Strips only — the page supplies its own heading. */
  bare?: boolean;
  /** Catalogue-wide count for the header when `editions` is a page slice. */
  total?: number;
  /** Full catalogue for the surprise button when `editions` is a page slice. */
  surprisePool?: Edition[];
}) {
  const pool = surprisePool ?? editions;
  const count = total ?? pool.length;
  return (
    <section id={bare ? undefined : "archive"}>
      {!bare && (
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="font-bricolage text-[22px] font-bold uppercase tracking-[-0.02em]">
          {title}
        </h2>
        <span className="flex items-baseline gap-5">
          <SurpriseButton
            tracks={pool
              .filter((e) => e.previewUrl)
              .map((e) => ({
                id: e.id,
                src: e.previewUrl!,
                title: e.title,
                artist: e.artist,
                catalogue: e.catalogue,
              }))}
          />
          <span className="kicker">
            {count} {count === 1 ? "single" : "singles"}
          </span>
        </span>
      </div>
      )}

      <div className="space-y-2">
        {editions.map((e) => (
          <div key={e.id} className="strip group" data-on-deck={e.id === deckId}>
            <StripPlayButton
              track={
                e.previewUrl
                  ? {
                      id: e.id,
                      src: e.previewUrl,
                      title: e.title,
                      artist: e.artist,
                      catalogue: e.catalogue,
                    }
                  : null
              }
            />
            <Link
              href={`/singles/${e.issue ?? e.id}`}
              className="flex min-w-0 flex-1 items-center gap-5"
            >
              {e.coverUrl ? (
                <img
                  src={e.coverUrl}
                  alt=""
                  loading="lazy"
                  className="h-8 w-8 shrink-0 rounded-[2px] border border-line object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-8 w-8 shrink-0 rounded-[2px]"
                  style={{ background: e.press }}
                  title={`${e.catalogue} stock`}
                />
              )}
              <span className="kicker w-[62px] shrink-0 text-faint group-hover:text-vermilion">
                {e.catalogue}
              </span>
              <span className="min-w-0 flex-1 truncate">
                <span className="text-[15px] font-medium leading-none">
                  “{e.title}”
                </span>
                <span className="kicker ml-2.5 text-[9.5px]">
                  — {e.artist}
                </span>
              </span>
              {e.genre && (
                <span className="kicker hidden text-[9.5px] text-faint md:block">
                  {e.genre}
                </span>
              )}
              <span className="kicker text-[9.5px]">{e.durationLabel}</span>
              <svg
                width="8"
                height="12"
                viewBox="0 0 8 12"
                aria-hidden="true"
                className="shrink-0 text-faint transition group-hover:text-vermilion"
              >
                <path
                  d="M1 1l5 5-5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
