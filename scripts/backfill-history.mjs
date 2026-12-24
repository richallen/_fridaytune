// Backfills 100 pressings — one random pick per past Friday that doesn't
// already have one — drawn from the two source radio playlists (Cerys
// Matthews / BBC 6 Music, and FIP Radio). Each pick runs the same pipeline
// as a manual press: Spotify metadata + iTunes + Gemini editorial, then
// marked PUBLISHED at its Friday date. Afterwards the whole catalogue is
// renumbered chronologically so FT-001 is the oldest pressing.
//
// All writes go through the running dev server (BASE) which talks to Turso.
//
//   node scripts/backfill-history.mjs
import { readFileSync } from 'node:fs'

const BASE = process.env.BASE ?? 'http://localhost:3000'
const TARGET = 100
const PLAYLISTS = ['2LqTKQUJ6okXF9WQxxdhnx', '2E5Fg4jvkpQC0faE3wyn3E']

const env = Object.fromEntries(
  readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]
    })
)

// sanity — the whole thing hinges on the dev server being up
{
  const r = await fetch(`${BASE}/api/releases`).catch(() => null)
  if (!r?.ok) {
    console.error(`Can't reach ${BASE} — start the dev server first (npm run dev).`)
    process.exit(1)
  }
  var { releases } = await r.json()
}

// ---------- spotify ----------
const { access_token: token } = await fetch('https://accounts.spotify.com/api/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: `grant_type=client_credentials&client_id=${env.SPOTIFY_CLIENT_ID}&client_secret=${env.SPOTIFY_CLIENT_SECRET}`,
}).then((r) => r.json())
if (!token) {
  console.error('No Spotify token — check SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET in .env')
  process.exit(1)
}

const totals = {}
for (const pl of PLAYLISTS) {
  const d = await fetch(`https://api.spotify.com/v1/playlists/${pl}/tracks?limit=1&fields=total`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then((r) => r.json())
  totals[pl] = d?.total ?? 0
}
console.log(`Source playlists: ${PLAYLISTS.map((p) => totals[p]).join(' + ')} tracks`)

async function pickTrack() {
  const pl = PLAYLISTS[Math.floor(Math.random() * PLAYLISTS.length)]
  const offset = Math.floor(Math.random() * totals[pl])
  const d = await fetch(
    `https://api.spotify.com/v1/playlists/${pl}/tracks?offset=${offset}&limit=1&fields=items(track(id,name,is_local,artists(name)))`,
    { headers: { Authorization: `Bearer ${token}` } }
  ).then((r) => (r.ok ? r.json() : null))
  const t = d?.items?.[0]?.track
  return t?.id && !t.is_local ? t : null
}

// ---------- the 100 Fridays ----------
const used = new Set(releases.map((r) => r.spotifyUrl))
const usedNames = new Set(releases.map((r) => `${(r.artist ?? '').toLowerCase()}|${(r.title ?? '').toLowerCase()}`))
const occupied = new Set(
  releases.filter((r) => r.scheduledAt).map((r) => new Date(r.scheduledAt).toDateString())
)

const fridays = []
{
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 2) % 7)) // most recent Friday, incl. today
  while (fridays.length < TARGET) {
    if (!occupied.has(d.toDateString())) fridays.push(new Date(d))
    d.setDate(d.getDate() - 7)
  }
  fridays.reverse() // oldest first
}
console.log(`Backfilling ${fridays[0].toDateString()} → ${fridays[fridays.length - 1].toDateString()}`)

// ---------- press each Friday ----------
const j = (o) => JSON.stringify(o)
const post = (p, body) =>
  fetch(`${BASE}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: j(body) })
const patch = (p, body) =>
  fetch(`${BASE}${p}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: j(body) })

let made = 0
const failed = []
for (let i = 0; i < fridays.length; i++) {
  const friday = fridays[i]
  const at = new Date(friday.getFullYear(), friday.getMonth(), friday.getDate(), 2, 0, 0)
  const iso = at.toISOString()
  const stamp = iso.slice(0, 10)

  let done = false
  for (let attempt = 0; attempt < 25 && !done; attempt++) {
    const pick = await pickTrack()
    if (!pick) continue
    const url = `https://open.spotify.com/track/${pick.id}`
    if (used.has(url)) continue

    const m = await fetch(`${BASE}/api/spotify/track?id=${pick.id}`).then((r) => (r.ok ? r.json() : null))
    if (!m?.title || !m?.artist) continue
    const nameKey = `${m.artist.toLowerCase()}|${m.title.toLowerCase()}`
    if (usedNames.has(nameKey)) continue

    const a = await post('/api/ai/enrich', { title: m.title, artist: m.artist, album: m.album })
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))

    const s = await post('/api/schedule', {
      title: m.title,
      artist: m.artist,
      description: a.notes ?? null,
      spotifyUrl: url,
      scheduledAt: iso,
      mood: a.genre ?? null,
      dek: a.dek ?? null,
      location: a.location ?? null,
      bpm: a.bpm ?? null,
      musicalKey: a.musicalKey ?? null,
      artistBio: a.artistBio ?? null,
      albumBio: a.albumBio ?? null,
      album: m.album ?? null,
      albumYear: m.albumYear ?? null,
      albumLabel: m.albumLabel ?? null,
      coverUrl: m.coverUrl ?? null,
      appleMusicUrl: m.appleMusicUrl ?? null,
      bandcampUrl: m.bandcampUrl ?? null,
      audioPreviewUrl: m.previewUrl ?? null,
      durationSec: m.durationSec ?? null,
    }).then((r) => (r.ok ? r.json() : null))

    if (!s?.release?.id) continue
    await patch(`/api/releases/${s.release.id}`, { status: 'PUBLISHED', publishedAt: iso })

    used.add(url)
    usedNames.add(nameKey)
    made++
    done = true
    console.log(`[${String(i + 1).padStart(3)}/${TARGET}] ${stamp} — ${m.artist} · ${m.title}${a.genre ? ` · ${a.genre}` : ''}`)
  }
  if (!done) {
    failed.push(stamp)
    console.log(`[${String(i + 1).padStart(3)}/${TARGET}] ${stamp} — FAILED after 25 draws`)
  }
  await new Promise((r) => setTimeout(r, 200))
}

console.log(`\nPressed ${made}/${TARGET}. ${failed.length ? `Failed: ${failed.join(', ')}` : ''}`)

// ---------- renumber chronologically ----------
{
  const { releases: all } = await fetch(`${BASE}/api/releases`).then((r) => r.json())
  all.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
  for (let i = 0; i < all.length; i++) {
    const want = i + 1
    if (all[i].issue !== want) {
      await patch(`/api/releases/${all[i].id}`, { issue: want })
    }
  }
  console.log(`Renumbered ${all.length} pressings chronologically — FT-001 is the oldest.`)
}
