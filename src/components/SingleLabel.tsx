import type { CSSProperties } from "react";
import type { Edition } from "@/lib/editions";
import SleeveArt from "@/components/SleeveArt";
import StreamLinks from "@/components/StreamLinks";
import PreviewBar from "@/components/PreviewBar";

/** The weekly single, printed on this pressing's own stock — landscape format. */
export default function SingleLabel({ edition }: { edition: Edition }) {
  return (
    <section id="liner-notes">
      <article
        className="card label-card mx-auto w-full max-w-[1060px] px-7 py-6 sm:px-10 sm:py-7"
        style={{ "--press": edition.press } as CSSProperties}
      >
        {/* label header */}
        <div className="flex items-baseline justify-between">
          <span className="kicker">{edition.catalogue}</span>
          <span className="kicker">{edition.dateLabel}</span>
        </div>
        <div className="rule-double mt-3" aria-hidden="true" />

        <div className="mt-6 grid items-center gap-10 md:grid-cols-[1fr_340px] lg:grid-cols-[1fr_380px]">
          {/* label type */}
          <div className="min-w-0">
            <h1 className="font-bricolage text-[clamp(32px,4.8vw,60px)] font-bold uppercase leading-[0.98] tracking-[-0.03em] [text-wrap:balance]">
              {edition.title}
            </h1>
            <p className="kicker mt-3.5 text-[11.5px]">
              {edition.artist}
            </p>

            {edition.notes && (
              <p className="mt-6 max-w-[56ch] text-[15.5px] leading-[1.8] text-body">
                {edition.notes}
              </p>
            )}
          </div>

          {/* sleeve */}
          <div className="mx-auto w-[250px] md:w-full">
            <div className="rounded-[2px] border border-line bg-frame p-[9px]">
              <div className="aspect-square w-full overflow-hidden rounded-[1px]">
                <SleeveArt
                  coverUrl={edition.coverUrl}
                  seed={edition.id + edition.title}
                  title={edition.title}
                />
              </div>
            </div>
          </div>
        </div>

        {/* play row — the preview is the action */}
        <div className="rule-double mt-7" aria-hidden="true" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <PreviewBar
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
            fallbackLabel="0:30"
          />
          <StreamLinks
            spotifyUrl={edition.spotifyUrl}
            appleMusicUrl={edition.appleMusicUrl}
            bandcampUrl={edition.bandcampUrl}
          />
        </div>
      </article>
    </section>
  );
}
