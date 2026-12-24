// Fills artistBio for releases that don't have one yet, via /api/ai/enrich.
// Requires the dev server running at BASE and GEMINI_API_KEY set.
//
//   BASE=http://localhost:3000 node scripts/backfill-artist-bio.mjs
import { PrismaClient } from '@prisma/client'

const BASE = process.env.BASE ?? 'http://localhost:3000'
const prisma = new PrismaClient()

const releases = await prisma.release.findMany({
  where: { OR: [{ artistBio: null }, { artistBio: '' }] },
  select: { id: true, title: true, artist: true, issue: true },
})
console.log(`${releases.length} releases need a bio.`)

for (const r of releases) {
  const res = await fetch(`${BASE}/api/ai/enrich`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: r.title, artist: r.artist }),
  })
  if (!res.ok) {
    console.log(`FT-${r.issue}: enrich failed (${res.status}) — skipped`)
    continue
  }
  const a = await res.json()
  if (!a.artistBio) {
    console.log(`FT-${r.issue}: no bio returned — skipped`)
    continue
  }
  await prisma.release.update({ where: { id: r.id }, data: { artistBio: a.artistBio } })
  console.log(`FT-${r.issue}: ${r.artist} → ${a.artistBio.slice(0, 70)}…`)
}

await prisma.$disconnect()
