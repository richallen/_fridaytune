import Link from "next/link";
import type { Edition } from "@/lib/editions";
import StripPlayButton from "@/components/StripPlayButton";

export default function Jukebox({
  editions,
  basePath = "/",
  title = "The Jukebox",
  deckId,
}: {
  editions: Edition[];
  basePath?: string;
  title?: string;
  deckId?: string;
}) {
  return (
    <section id="archive">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="font-bricolage text-[22px] font-bold uppercase tracking-[-0.02em]">
          {title}
        </h2>
        <span className="kicker">
          {editions.length} {editions.length === 1 ? "single" : "singles"}
        </span>
      </div>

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
              href={`${basePath}?e=${e.issue ?? e.id}`}
              className="flex min-w-0 flex-1 items-center gap-5"
            >
              <span className="kicker w-[62px] shrink-0 text-faint group-hover:text-vermilion">
                {e.catalogue}
              </span>
              <span className="min-w-0 flex-1 truncate">
                <span className="font-instrument text-[16.5px] italic leading-none">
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
