import type { CSSProperties } from "react";
import type { Edition } from "@/lib/editions";
import SleeveArt from "@/components/SleeveArt";
import StreamLinks from "@/components/StreamLinks";
import PreviewBar from "@/components/PreviewBar";

/** The weekly single, printed on this pressing's own stock — landscape format.
 *  `hero` puts the sleeve beside the title (homepage); default drops it beside
 *  the notes so long titles set as a full-width headline (singles pages). */
export default function SingleLabel({
  edition,
  hero = false,
}: {
  edition: Edition;
  hero?: boolean;
}) {
  const sleeve = (
    <div className="mx-auto w-[240px] md:mx-0 md:w-full">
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
  );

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

        {hero ? (
          <div className="mt-6 grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0">
              <h1 className="font-bricolage text-[clamp(30px,4.6vw,54px)] font-bold uppercase leading-[0.98] tracking-[-0.03em] [text-wrap:balance]">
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
            {sleeve}
          </div>
        ) : (
          <div className="mt-6">
            {/* label type — full width so long titles set as a headline */}
            <h1 className="font-bricolage text-[clamp(30px,4.6vw,54px)] font-bold uppercase leading-[0.98] tracking-[-0.03em] [text-wrap:balance]">
              {edition.title}
            </h1>
            <p className="kicker mt-3.5 text-[11.5px]">
              {edition.artist}
            </p>

            <div className="mt-7 grid grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_340px]">
              {edition.notes && (
                <p className="max-w-[56ch] text-[15.5px] leading-[1.8] text-body">
                  {edition.notes}
                </p>
              )}

              {/* sleeve — sits beside the notes, below the title */}
              <div className="md:col-start-2">{sleeve}</div>
            </div>
          </div>
        )}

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
