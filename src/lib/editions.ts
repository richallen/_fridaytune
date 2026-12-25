import { prisma } from "@/lib/prisma";
import type { Release } from "@prisma/client";

export type Edition = {
  id: string;
  date: Date;
  issue: number | null;
  issueLabel: string;
  catalogue: string;
  dateLabel: string;
  title: string;
  artist: string;
  artistBio: string | null;
  album: string | null;
  albumYear: string | null;
  albumLabel: string | null;
  albumBio: string | null;
  notes: string | null;
  coverUrl: string | null;
  bpm: number | null;
  key: string | null;
  durationSec: number | null;
  durationLabel: string;
  location: string | null;
  dek: string | null;
  genre: string | null;
  spotifyUrl: string | null;
  appleMusicUrl: string | null;
  bandcampUrl: string | null;
  previewUrl: string | null;
  /** This pressing's sleeve colour — rotates weekly through the set. */
  press: string;
};

/** The eight shelves — every pressing files under exactly one. */
export const SHELVES = [
  "Ambient",
  "Dub",
  "Techno",
  "Electronic",
  "Jazz",
  "Singer-Songwriter",
  "Pop",
  "Global",
] as const;

export function shelfSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function shelfFromSlug(slug: string): string | null {
  return SHELVES.find((s) => shelfSlug(s) === slug) ?? null;
}

/** Each shelf's colour — the collections pages wear it like sleeve stock. */
export const SHELF_COLOURS: Record<string, string> = {
  Ambient: "#2f5560",            // petrol
  Dub: "#3a5a48",                // sage
  Techno: "#2d4a8f",             // cobalt
  Electronic: "#5c3a5e",         // plum
  Jazz: "#8f5c1c",               // ochre
  "Singer-Songwriter": "#4a3f33",// sepia
  Pop: "#a83a2c",                // vermilion
  Global: "#7a5c1e",             // brass
};

/** One short paragraph per shelf — the house note on what lives there. */
export const SHELF_ABOUT: Record<string, string> = {
  Ambient: "Records for the room, not the queue. Long tones and slow weather — music that changes the temperature rather than the tempo.",
  Dub: "Bass first, everything else optional. The mixing desk as instrument, with space treated as a sound in its own right.",
  Techno: "Machine music with the hand left in. Functional and repetitive, quietly ecstatic when given enough time.",
  Electronic: "The broad church — synthesizers, drum machines and laptops in service of songs rather than systems.",
  Jazz: "Improvisation with a pulse. Players listening harder than they play.",
  "Singer-Songwriter": "One voice, one instrument, nowhere to hide. The oldest format on the shelves and still the most exposed.",
  Pop: "Melody above all else. Three-minute records that outstay their welcome in the best way.",
  Global: "Pressed further afield — cumbia, highlife and everything the English charts forgot to ask about.",
};

/** Paste a dedicated Spotify playlist URL per shelf here once made; until then
 *  every shelf links to the main catalogue playlist. */
export const SHELF_PLAYLISTS: Record<string, string | undefined> = {};

/** The sleeve stock colours — one per pressing, in catalogue order. */
export const PRESS_COLOURS = [
  "#2d4a8f", // cobalt
  "#a83a2c", // vermilion
  "#3a5a48", // sage
  "#8f5c1c", // ochre
  "#5c3a5e", // plum
  "#2f5560", // petrol
];

const MONTHS = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

function formatStamp(d: Date): string {
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${dd} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function toEdition(r: Release): Edition {
  const at = r.publishedAt ?? r.scheduledAt;
  return {
    id: r.id,
    date: at,
    issue: r.issue ?? null,
    issueLabel: r.issue ? `#${String(r.issue).padStart(3, "0")}` : "#—",
    catalogue: r.issue ? `FT-${String(r.issue).padStart(3, "0")}` : "FT-—",
    dateLabel: formatStamp(at),
    title: r.title,
    artist: r.artist,
    artistBio: r.artistBio ?? null,
    album: r.album ?? null,
    albumYear: r.albumYear ?? null,
    albumLabel: r.albumLabel ?? null,
    albumBio: r.albumBio ?? null,
    notes: r.description ?? null,
    coverUrl: r.coverUrl ?? null,
    bpm: r.bpm ?? null,
    key: r.musicalKey ?? null,
    durationSec: r.durationSec ?? null,
    durationLabel: r.durationSec
      ? `${String(Math.floor(r.durationSec / 60)).padStart(2, "0")}:${String(
          r.durationSec % 60
        ).padStart(2, "0")}`
      : "",
    location: r.location ?? null,
    dek: r.dek ?? null,
    genre: r.mood ?? null,
    spotifyUrl: r.spotifyUrl ?? null,
    appleMusicUrl: r.appleMusicUrl ?? null,
    bandcampUrl: r.bandcampUrl ?? null,
    previewUrl: r.audioPreviewUrl ?? null,
    press: PRESS_COLOURS[(r.issue ?? 0) % PRESS_COLOURS.length],
  };
}

/** All published editions, newest first — the full archive. */
export async function getEditions(): Promise<Edition[]> {
  const releases = await prisma.release.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ publishedAt: "desc" }, { scheduledAt: "desc" }],
  });
  return releases.map(toEdition);
}

/** Distinct genres in order of most recent appearance. */
export function getGenres(editions: Edition[]): string[] {
  const seen = new Set<string>();
  for (const e of editions) if (e.genre) seen.add(e.genre);
  return [...seen];
}

function nextFriday(from: Date): Date {
  const d = new Date(from);
  d.setUTCHours(0, 0, 0, 0);
  const delta = (5 - d.getUTCDay() + 7) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + delta);
  return d;
}

/** When the next single lands — the Friday after the latest pressing. */
export function nextDropLabel(latest: Edition | undefined): string {
  const next = nextFriday(new Date());
  if (latest) {
    const afterLatest = new Date(latest.date);
    afterLatest.setUTCDate(afterLatest.getUTCDate() + 7);
    if (afterLatest > next) return formatStamp(afterLatest);
  }
  return formatStamp(next);
}

/** Catalogue number for the next pressing. */
export function nextCatalogue(editions: Edition[]): string {
  const max = editions.reduce((m, e) => Math.max(m, e.issue ?? 0), 0);
  return `FT-${String(max + 1).padStart(3, "0")}`;
}
