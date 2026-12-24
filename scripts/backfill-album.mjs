// Fills album / albumYear / albumLabel / albumBio for releases missing them.
// Album details come from /api/spotify/track; albumBio from /api/ai/enrich.
// Requires the dev server running at BASE.
//
//   BASE=http://localhost:3000 node scripts/backfill-album.mjs
import { PrismaClient } from '@prisma/client'

const BASE = process.env.BASE ?? 'http://localhost:3000'
const prisma = new PrismaClient()

const releases = await prisma.release.findMany({
  where: { OR: [{ albumBio: null }, { albumBio: '' }] },
  select: { id: true, title: true, artist: true, issue: true, spotifyUrl: true },
})
console.log(`${releases.length} releases need album info.`)

for (const r of releases) {
  const t = await fetch(`${BASE}/api/spotify/track?url=${encodeURIComponent(r.spotifyUrl)}`)
  if (!t.ok) {
    console.log(`FT-${r.issue}: spotify lookup failed (${t.status}) — skipped`)
    continue
  }
  const m = await t.json()

  const e = await fetch(`${BASE}/api/ai/enrich`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: r.title, artist: r.artist, album: m.album }),
  })
  const a = e.ok ? await e.json() : {}

  await prisma.release.update({
    where: { id: r.id },
    data: {
      album: m.album ?? null,
      albumYear: m.albumYear ?? null,
      albumLabel: m.albumLabel ?? null,
      albumBio: a.albumBio ?? null,
    },
  })
  console.log(`FT-${r.issue}: ${m.album ?? '?'} (${m.albumYear ?? '?'}) · ${m.albumLabel ?? '?'} → ${(a.albumBio ?? 'no bio').slice(0, 60)}…`)
}

await prisma.$disconnect()
