"use client";

import { useMemo } from "react";
import { usePlayer, type PlayerTrack } from "@/components/Player";

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BARS = 26;

function fmt(t: number): string {
  if (!isFinite(t) || t < 0) t = 0;
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
}

/** Mini waveform + PREVIEW pill wired into the shared player.
 *  Click a bar to seek; space toggles playback globally. */
export default function PreviewBar({
  track,
  fallbackLabel,
}: {
  track: PlayerTrack | null;
  fallbackLabel: string;
}) {
  const player = usePlayer();
  const bars = useMemo(() => {
    const rnd = mulberry32(hashSeed(track?.id ?? ""));
    return Array.from({ length: BARS }, () => 0.25 + rnd() * 0.75);
  }, [track?.id]);

  if (!track) return null;

  const active = player.track?.id === track.id;
  const progress = active && player.dur > 0 ? player.t / player.dur : 0;

  return (
    <div className="flex items-center gap-3">
      {/* mini waveform — click to seek */}
      <div
        role="slider"
        aria-label="Preview position"
        aria-valuemin={0}
        aria-valuemax={Math.round(player.dur)}
        aria-valuenow={Math.round(player.t)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") player.seek(progress + 0.1);
          if (e.key === "ArrowLeft") player.seek(progress - 0.1);
        }}
        onClick={(e) => {
          if (!active) {
            player.play(track);
            return;
          }
          const r = e.currentTarget.getBoundingClientRect();
          player.seek((e.clientX - r.left) / r.width);
        }}
        className="flex h-8 w-[110px] shrink-0 cursor-pointer items-center gap-[2px]"
      >
        {bars.map((h, i) => (
          <span
            key={i}
            className="w-[3px] rounded-sm"
            style={{
              height: `${Math.round(h * 100)}%`,
              backgroundColor:
                i / BARS < progress ? "var(--accent-2)" : "var(--faint)",
              opacity: i / BARS < progress ? 1 : 0.6,
            }}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => player.play(track)}
        className="stream-pill"
        aria-label={active && player.playing ? "Pause preview" : "Play preview"}
      >
        {active && player.playing ? (
          <svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true">
            <rect width="2.6" height="9" fill="currentColor" />
            <rect x="5.4" width="2.6" height="9" fill="currentColor" />
          </svg>
        ) : (
          <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
            <path d="M0 0 L9 4.5 L0 9 Z" fill="currentColor" />
          </svg>
        )}
        {active && player.playing
          ? `PLAYING ${fmt(player.t)}`
          : `PREVIEW (${active && player.dur > 0 ? fmt(player.dur) : fallbackLabel})`}
      </button>
    </div>
  );
}
