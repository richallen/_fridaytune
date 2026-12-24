"use client";

import { useEffect } from "react";
import { usePlayer, type PlayerTrack } from "@/components/Player";

/** Seats the featured single in the deck and hands the player the archive queue. */
export default function PlayerBoot({
  track,
  queue,
}: {
  track: PlayerTrack | null;
  queue: PlayerTrack[];
}) {
  const { preload, setQueue } = usePlayer();
  useEffect(() => {
    setQueue(queue);
    if (track) preload(track);
  }, [track, queue, preload, setQueue]);
  return null;
}
