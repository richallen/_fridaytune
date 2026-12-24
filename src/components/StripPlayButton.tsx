"use client";

import { usePlayer, type PlayerTrack } from "@/components/Player";

/** Tiny play/pause button on a jukebox strip — previews without loading the deck. */
export default function StripPlayButton({ track }: { track: PlayerTrack | null }) {
  const { track: current, playing, play } = usePlayer();
  if (!track) return <span className="w-6" />;

  const active = current?.id === track.id;
  const isPlaying = active && playing;

  return (
    <button
      type="button"
      aria-label={isPlaying ? `Pause ${track.title}` : `Preview ${track.title}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        play(track);
      }}
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line text-faint transition hover:border-vermilion hover:text-vermilion"
      data-active={isPlaying}
      data-track={isPlaying ? undefined : "play"}
      data-target={track.catalogue ?? track.title}
    >
      {isPlaying ? (
        <svg width="6" height="7" viewBox="0 0 8 9" aria-hidden="true">
          <rect width="2.6" height="9" fill="currentColor" />
          <rect x="5.4" width="2.6" height="9" fill="currentColor" />
        </svg>
      ) : (
        <svg width="7" height="7" viewBox="0 0 9 9" aria-hidden="true">
          <path d="M0 0 L9 4.5 L0 9 Z" fill="currentColor" />
        </svg>
      )}
    </button>
  );
}
