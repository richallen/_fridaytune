"use client";

import { useEffect } from "react";
import { usePlayer, type PlayerTrack } from "@/components/Player";

/** Seats the featured single in the deck on page load — paused, ready. */
export default function PlayerBoot({ track }: { track: PlayerTrack | null }) {
  const { preload } = usePlayer();
  useEffect(() => {
    if (track) preload(track);
  }, [track, preload]);
  return null;
}
