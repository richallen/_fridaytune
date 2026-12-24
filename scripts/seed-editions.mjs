// Seeds the archive with real, playable editions.
// Spotify client credentials -> track URLs; iTunes Search API -> artwork,
// Apple Music links and 30s previews. Bandcamp links point at artist search.
import { readFileSync } from 'node:fs'
import { PrismaClient } from '@prisma/client'

const env = Object.fromEntries(
  readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.split('=')[0].trim(), l.split('=').slice(1).join('=').trim().replace(/^"|"$/g, '')])
)
process.env.DATABASE_URL ??= env.DATABASE_URL

const prisma = new PrismaClient()

async function spotifyToken() {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  if (!res.ok) throw new Error(`Spotify token failed: ${res.status}`)
  return (await res.json()).access_token
}

async function spotifySearch(token, query) {
  const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=1&market=GB`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return null
  const data = await res.json()
  return data?.tracks?.items?.[0] ?? null
}

async function itunesSearch(term) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=1&country=GB`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  return data?.results?.[0] ?? null
}

const hiRes = (a) => (a ? a.replace('100x100bb', '600x600bb') : null)
const bandcamp = (artist) => `https://bandcamp.com/search?q=${encodeURIComponent(artist)}`

const EDITIONS = [
  {
    issue: 42,
    date: '2026-12-25',
    query: 'Basic Channel Phylyps Trak',
    itunes: 'Basic Channel Phylyps Trak',
    mood: 'Low Tide / Late Night',
    bpm: 92,
    key: 'G MINOR',
    location: 'BERLIN',
    dek: 'A slow-drifting, tape-saturated ambient dub track for Friday mornings.',
    notes:
      'Recorded over two grey afternoons using an echo unit older than most of its listeners. Coaxes warmth from hiss, layering submerged bass pulses beneath a rhythm that never fully commits. Best heard with early light and second coffee.',
  },
  {
    issue: 41,
    date: '2026-12-18',
    query: 'Bonobo Kiara',
    itunes: 'Bonobo Kiara',
    mood: 'Beats',
    bpm: 118,
    key: 'C# MINOR',
    location: 'LONDON',
    dek: 'Drums like footsteps on wet pavement.',
    notes:
      'Fifteen years on and it still sounds like next Friday rather than last. Strings borrowed from somewhere more dramatic, percussion that never sits still long enough to be inspected.',
  },
  {
    issue: 40,
    date: '2026-12-11',
    query: 'Brian Eno An Ending Ascent',
    itunes: 'Brian Eno An Ending Ascent',
    mood: 'Ambient & Dub',
    bpm: 60,
    key: 'E MAJOR',
    location: 'NEW YORK',
    dek: 'The colour of the last hour before sleep.',
    notes:
      'Written for a documentary about space, now best known for accompanying sofas at midnight. Proof that a handful of notes, correctly spaced, can outweigh most orchestras.',
  },
  {
    issue: 39,
    date: '2026-12-04',
    query: 'Stars of the Lid Requiem for Dying Mothers',
    itunes: 'Stars of the Lid Requiem for Dying Mothers',
    mood: 'Drone',
    bpm: 54,
    key: 'D MAJOR',
    location: 'AUSTIN',
    dek: 'Drone for people who think they dislike drone.',
    notes:
      'Two guitars holding a single idea until it becomes somewhere to live. Nothing happens, then slightly less happens, and somehow you miss it when it ends.',
  },
  {
    issue: 38,
    date: '2026-11-27',
    query: 'Rhythm & Sound King in My Empire',
    itunes: 'Rhythm & Sound King in My Empire',
    mood: 'Dub Techno',
    bpm: 74,
    key: 'A MINOR',
    location: 'BERLIN',
    dek: 'Berlin via Kingston, bass arriving a bar late on purpose.',
    notes:
      'Cornell Campbell rides a rhythm built almost entirely out of space. The low end does not enter so much as occupy the room.',
  },
  {
    issue: 37,
    date: '2026-11-20',
    query: 'Caterina Barbieri Fantas',
    itunes: 'Caterina Barbieri Fantas',
    mood: 'Modular',
    bpm: 128,
    key: 'F MINOR',
    location: 'MILAN',
    dek: 'Modular synthesis that appears to breathe.',
    notes:
      'Repetition practised as a form of patience — the nine minutes pass suspiciously quickly, which is either the point or a mild cause for alarm.',
  },
  {
    issue: 36,
    date: '2026-11-13',
    query: 'Nick Drake Pink Moon',
    itunes: 'Nick Drake Pink Moon',
    mood: 'Acoustic',
    bpm: 96,
    key: 'C MAJOR',
    location: 'LONDON',
    dek: 'Twenty-eight minutes of whispered genius.',
    notes:
      'Recorded in two nights, marketed in zero. Still the definitive argument for doing less and meaning more.',
  },
]

const token = await spotifyToken()

for (const e of EDITIONS) {
  const track = await spotifySearch(token, e.query)
  if (!track) {
    console.log(`!! no Spotify result for "${e.query}" — skipping`)
    continue
  }
  const it = await itunesSearch(e.itunes)
  const title = track.name
  const artist = track.artists.map((a) => a.name).join(', ')
  const data = {
    title,
    artist,
    description: e.notes,
    spotifyUrl: track.external_urls.spotify,
    appleMusicUrl: it?.trackViewUrl ?? null,
    bandcampUrl: bandcamp(artist),
    audioPreviewUrl: it?.previewUrl ?? null,
    coverUrl: hiRes(it?.artworkUrl100) ?? track.album?.images?.[0]?.url ?? null,
    issue: e.issue,
    mood: e.mood,
    bpm: e.bpm,
    musicalKey: e.key,
    durationSec: it?.trackTimeMillis ? Math.round(it.trackTimeMillis / 1000) : null,
    location: e.location,
    dek: e.dek,
    status: 'PUBLISHED',
    scheduledAt: new Date(`${e.date}T02:00:00Z`),
    publishedAt: new Date(`${e.date}T02:00:00Z`),
  }
  const existing = await prisma.release.findFirst({ where: { issue: e.issue } })
  const saved = existing
    ? await prisma.release.update({ where: { id: existing.id }, data })
    : await prisma.release.create({ data })
  console.log(`#${e.issue} ${saved.title} — ${saved.artist} (${existing ? 'updated' : 'created'})`)
}

// Backfill the pre-existing release with editorial metadata.
const legacy = await prisma.release.findFirst({ where: { issue: null } })
if (legacy) {
  const it = await itunesSearch(`${legacy.artist} ${legacy.title}`)
  await prisma.release.update({
    where: { id: legacy.id },
    data: {
      issue: 34,
      mood: 'Leftfield Pop',
      location: 'LONDON',
      dek: 'Heartbreak over glassy electronics.',
      appleMusicUrl: it?.trackViewUrl ?? null,
      bandcampUrl: bandcamp(legacy.artist),
      audioPreviewUrl: it?.previewUrl ?? null,
      coverUrl: hiRes(it?.artworkUrl100) ?? null,
      durationSec: it?.trackTimeMillis ? Math.round(it.trackTimeMillis / 1000) : null,
      bpm: 102,
      musicalKey: 'B MAJOR',
      description:
        'A Northerner singing heartbreak over glassy electronics. Emotional honesty, politely sung, which is roughly our national costume.',
    },
  })
  console.log(`#34 ${legacy.title} — ${legacy.artist} (backfilled)`)
}

console.log('done')
await prisma.$disconnect()
