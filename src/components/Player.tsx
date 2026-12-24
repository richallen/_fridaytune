"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export type PlayerTrack = {
  id: string;
  src: string;
  title: string;
  artist: string;
  catalogue: string;
};

type PlayerState = {
  track: PlayerTrack | null;
  playing: boolean;
  t: number;
  dur: number;
  /** Load a track (or toggle if it's already loaded). */
  play: (t: PlayerTrack) => void;
  /** Seat a track in the deck without playing — ignored while something plays. */
  preload: (t: PlayerTrack) => void;
  toggle: () => void;
  seek: (fraction: number) => void;
  close: () => void;
};

const Ctx = createContext<PlayerState | null>(null);

export function usePlayer() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [track, setTrack] = useState<PlayerTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);

  const play = useCallback(
    (next: PlayerTrack) => {
      const el = audioRef.current;
      if (!el) return;
      if (track?.id === next.id) {
        // same track — toggle
        if (playing) el.pause();
        else void el.play().catch(() => {});
        return;
      }
      setTrack(next);
      setT(0);
      setDur(0);
      el.src = next.src;
      void el.play().catch(() => {});
    },
    [track, playing]
  );

  const preload = useCallback(
    (next: PlayerTrack) => {
      const el = audioRef.current;
      if (!el || playing) return;
      if (track?.id === next.id) return;
      setTrack(next);
      setT(0);
      setDur(0);
      el.src = next.src; // metadata loads so the real duration shows
    },
    [track, playing]
  );

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el || !track) return;
    if (playing) el.pause();
    else void el.play().catch(() => {});
  }, [track, playing]);

  const seek = useCallback(
    (fraction: number) => {
      const el = audioRef.current;
      if (!el || !dur) return;
      el.currentTime = Math.max(0, Math.min(1, fraction)) * dur;
    },
    [dur]
  );

  const close = useCallback(() => {
    audioRef.current?.pause();
    setTrack(null);
    setPlaying(false);
    setT(0);
    setDur(0);
  }, []);

  // spacebar toggles playback (except while typing)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code !== "Space" || !track) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      toggle();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [track, toggle]);

  return (
    <Ctx.Provider
      value={{ track, playing, t, dur, play, preload, toggle, seek, close }}
    >
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setT(0);
        }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
      />
    </Ctx.Provider>
  );
}
