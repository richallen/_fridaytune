import type { Edition } from "@/lib/editions";
import SleeveArt from "@/components/SleeveArt";
import StreamLinks from "@/components/StreamLinks";
import PreviewBar from "@/components/PreviewBar";
import LogoMark from "@/components/LogoMark";

/** The weekly single, printed like a record label — landscape format. */
export default function SingleLabel({ edition }: { edition: Edition }) {
  return (
    <section id="liner-notes">
      <article className="card label-card mx-auto w-full max-w-[1060px] px-7 py-6 sm:px-10 sm:py-7">
        {/* label header */}
        <div className="flex items-baseline justify-between">
          <span className="kicker text-vermilion">{edition.catalogue}</span>
          <span className="kicker">{edition.dateLabel}</span>
        </div>
        <div className="rule-double mt-3" aria-hidden="true" />

        <div className="mt-6 grid items-center gap-8 md:grid-cols-[1fr_270px] lg:grid-cols-[1fr_300px]">
          {/* label type */}
          <div className="min-w-0">
            <p className="flex items-center gap-2">
              <LogoMark size={15} />
              <span className="kicker text-[9px]">Curation</span>
            </p>

            <h1 className="mt-4 font-bricolage text-[clamp(30px,4.6vw,58px)] font-bold uppercase leading-[0.98] tracking-[-0.03em] [text-wrap:balance]">
              {edition.title}
            </h1>
            <p className="kicker mt-3 text-[11px] text-ink">
              — {edition.artist} —
            </p>

            {edition.notes && (
              <p className="mt-5 max-w-[58ch] text-[15px] leading-[1.8] text-body">
                {edition.notes}
              </p>
            )}
          </div>

          {/* picture sleeve */}
          <div className="mx-auto w-[210px] md:w-full">
            <div className="rounded-[4px] border border-line bg-frame p-[8px] shadow-[0_16px_38px_rgba(0,0,0,0.2)]">
              <div className="aspect-square w-full overflow-hidden rounded-[2px]">
                <SleeveArt
                  coverUrl={edition.coverUrl}
                  seed={edition.id + edition.title}
                  title={edition.title}
                />
              </div>
            </div>
            <p className="kicker mt-2.5 text-center text-[8.5px] [text-wrap:balance]">
              Picture sleeve {edition.genre ? `· ${edition.genre}` : ""}
            </p>
          </div>
        </div>

        {/* play row */}
        <div className="rule-double mt-7" aria-hidden="true" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="kicker text-[9px]">Play the single</span>
            <StreamLinks
              spotifyUrl={edition.spotifyUrl}
              appleMusicUrl={edition.appleMusicUrl}
              bandcampUrl={edition.bandcampUrl}
            />
          </div>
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
        </div>
      </article>
    </section>
  );
}
