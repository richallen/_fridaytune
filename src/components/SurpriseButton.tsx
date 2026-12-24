"use client";

import { usePlayer, type PlayerTrack } from "@/components/Player";

/** Plays a random past pick — the jukebox's lucky dip. */
export default function SurpriseButton({ tracks }: { tracks: PlayerTrack[] }) {
  const player = usePlayer();
  if (!tracks.length) return null;

  return (
    <button
      type="button"
      className="u-link"
      data-track="play"
      data-target="surprise"
      onClick={() => {
        const pool =
          tracks.length > 1
            ? tracks.filter((t) => t.id !== player.track?.id)
            : tracks;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        player.play(pick);
      }}
    >
      Surprise me ↺
    </button>
  );
}
