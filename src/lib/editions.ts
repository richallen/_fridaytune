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

/** The sleeve stock colours — one per pressing, in catalogue order. */
const PRESS_COLOURS = [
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
