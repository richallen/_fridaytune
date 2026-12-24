"use client";

import { usePlayer } from "@/components/Player";

function fmt(t: number): string {
  if (!isFinite(t) || t < 0) t = 0;
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
}

/** Bottom bar that follows you down the page while a preview plays. */
export default function StickyPlayer() {
  const { track, playing, t, dur, queue, activated, toggle, seek, close } =
    usePlayer();
  if (!track || !activated) return null;

  const progress = dur > 0 ? t / dur : 0;
  const idx = queue.findIndex((x) => x.id === track.id);
  const next = idx >= 0 ? queue[idx + 1] : null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1160px] items-center gap-4 px-5 py-3 sm:px-8">
        {/* play/pause */}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-canvas transition hover:bg-vermilion"
        >
          {playing ? (
            <svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true">
              <rect width="2.6" height="9" fill="currentColor" />
              <rect x="5.4" width="2.6" height="9" fill="currentColor" />
            </svg>
          ) : (
            <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
              <path d="M0 0 L9 4.5 L0 9 Z" fill="currentColor" />
            </svg>
          )}
        </button>

        {/* track */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium leading-tight">
            “{track.title}”
            <span className="kicker ml-2 text-[9px]">— {track.artist}</span>
          </p>
          <p className="kicker mt-0.5 text-[8px]">
            {track.catalogue} · preview
            {next ? ` · up next “${next.title}”` : " · space to pause"}
          </p>
        </div>

        {/* seek bar */}
        <div
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(t)}
          className="hidden h-8 w-48 cursor-pointer items-center sm:flex"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            seek((e.clientX - r.left) / r.width);
          }}
        >
          <div className="relative h-[3px] w-full rounded-full bg-line-soft">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-vermilion"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>

        <span className="kicker shrink-0 text-[9px]">
          {fmt(t)} / {dur > 0 ? fmt(dur) : "0:30"}
        </span>

        <button
          type="button"
          onClick={close}
          aria-label="Close player"
          className="kicker shrink-0 px-2 text-[10px] text-faint transition hover:text-ink"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
