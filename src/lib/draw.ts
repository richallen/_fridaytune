import { prisma } from '@/lib/prisma'
import { getAppToken } from '@/lib/spotify'

/** The two radio playlists the weekly draw dips into when nothing is queued —
 *  Cerys Matthews (BBC 6 Music) and FIP Radio (en live). */
export const SOURCE_PLAYLISTS = [
  '2LqTKQUJ6okXF9WQxxdhnx',
  '2E5Fg4jvkpQC0faE3wyn3E',
]

async function spotifyGet(token: string, url: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  return res.ok ? res.json() : null
}

/** One random track from a random source playlist. Returns null on a dead pick
 *  (local file, episode, removed track) so callers can draw again. */
export async function pickPlaylistTrack(token: string) {
  const playlist = SOURCE_PLAYLISTS[Math.floor(Math.random() * SOURCE_PLAYLISTS.length)]
  const head = await spotifyGet(token, `https://api.spotify.com/v1/playlists/${playlist}/tracks?limit=1&fields=total`)
  const total = head?.total ?? 0
  if (!total) return null
  const offset = Math.floor(Math.random() * total)
  const data = await spotifyGet(
    token,
    `https://api.spotify.com/v1/playlists/${playlist}/tracks?offset=${offset}&limit=1&fields=items(track(id,name,is_local,artists(name)))`
  )
  const t = data?.items?.[0]?.track
  if (!t?.id || t.is_local) return null
  return { id: t.id as string, name: t.name as string, artist: t.artists?.[0]?.name as string | undefined }
}

async function itunesSearch(term: string) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=1&country=GB`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  return data?.results?.[0] ?? null
}

/** Bandcamp bot-blocks every programmatic route (search page, internal API,
 *  DDG all challenge) — a prefilled search URL is the honest buy link. */
const bandcampSearchUrl = (artist: string, title: string) =>
  `https://bandcamp.com/search?q=${encodeURIComponent(`${artist} ${title}`)}`

const hiRes = (a?: string | null) => (a ? a.replace('100x100bb', '600x600bb') : null)

/** Full track metadata — Spotify track + album (label/year), iTunes for
 *  hi-res artwork, Apple link and the 30s preview. */
export async function fetchTrackMeta(id: string, token?: string | null) {
  const tok = token ?? (await getAppToken())
  if (!tok) return null

  const data = await spotifyGet(tok, `https://api.spotify.com/v1/tracks/${id}`)
  if (!data) return null

  const title = data?.name as string | undefined
  const artist = Array.isArray(data?.artists) && data.artists[0]?.name ? (data.artists[0].name as string) : undefined

  const [it, albumRes] = await Promise.all([
    title && artist ? itunesSearch(`${artist} ${title}`) : null,
    data?.album?.id ? spotifyGet(tok, `https://api.spotify.com/v1/albums/${data.album.id}`) : null,
  ])

  return {
    title,
    artist,
    album: data?.album?.name,
    albumYear: data?.album?.release_date?.slice(0, 4) ?? null,
    albumLabel: albumRes?.label ?? null,
    albumUrl: data?.album?.external_urls?.spotify ?? null,
    spotifyUrl: `https://open.spotify.com/track/${id}`,
    coverUrl: hiRes(it?.artworkUrl100) ?? data?.album?.images?.[0]?.url ?? null,
    appleMusicUrl: it?.trackViewUrl ?? null,
    previewUrl: it?.previewUrl ?? data?.preview_url ?? null,
    durationSec: data?.duration_ms ? Math.round(data.duration_ms / 1000) : null,
    bandcampUrl: artist && title ? bandcampSearchUrl(artist, title) : null,
    raw: data,
  }
}

const PROMPT = `You write for Friday Tune, a weekly music curation that presses one single every Friday. The voice is dry, observant British English — never hype, never AI clichés.

Given a track, return ONLY a JSON object with:
- "genre": file the record on exactly one of the club's eight shelves — Ambient, Dub, Techno, Electronic, Jazz, Singer-Songwriter, Pop, Global. Return the shelf name verbatim, never anything else.
- "dek": one line summarising the record (max 120 chars)
- "notes": liner notes, exactly 2 sentences, dry and observant. Describe how the record SOUNDS — its texture, rhythm, mood. NEVER invent or state recording history, dates, places, equipment or circumstances. If a fact isn't universally verifiable, leave it out.
- "artistBio": 2–3 sentences about the artist — who they are, where they're from, what they're known for. Only state widely established facts; if the artist is obscure, say so plainly rather than inventing detail.
- "albumBio": 3–4 sentences (around 90 words) about the named album — when it came out, how it was made or received, what it's known for. Only state widely established facts; if unsure, return null rather than inventing detail. Return null when no album is named.
- "location": the city most associated with the artist or label (e.g. "Berlin"), or null
- "bpm": estimated BPM as an integer, or null if unsure
- "musicalKey": estimated musical key like "G MINOR", or null if unsure

Track: "%s" by %s%s`

/** The editorial layer — shelf, dek, liner notes, bios — from Gemini. */
export async function aiEnrich(track: { title: string; artist: string; album?: string | null }) {
  const key = process.env.GEMINI_API_KEY
  if (!key) return { error: 'GEMINI_API_KEY not configured' } as const
  const { title, artist, album } = track
  if (!title || !artist) return { error: 'title and artist required' } as const

  const prompt = PROMPT.replace('%s', title).replace('%s', artist).replace('%s', album ? ` (from the album "${album}")` : '')

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      }),
    }
  )
  if (!res.ok) {
    const txt = await res.text()
    return { error: `Gemini failed: ${res.status} ${txt.slice(0, 200)}` } as const
  }
  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) return { error: 'Empty Gemini response' } as const

  const parsed = JSON.parse(text)
  return {
    genre: parsed.genre ?? null,
    dek: parsed.dek ?? null,
    notes: parsed.notes ?? null,
    artistBio: parsed.artistBio ?? null,
    albumBio: parsed.albumBio ?? null,
    location: parsed.location ?? null,
    bpm: typeof parsed.bpm === 'number' ? parsed.bpm : null,
    musicalKey: parsed.musicalKey ?? null,
  }
}

/** Draw a random track from the source playlists that hasn't been pressed
 *  yet, then layer on full metadata + editorial. Retries dead picks/dupes. */
export async function drawCandidate(attempts = 30) {
  const token = await getAppToken()
  if (!token) return { error: 'Spotify credentials not configured' } as const

  for (let i = 0; i < attempts; i++) {
    const pick = await pickPlaylistTrack(token)
    if (!pick) continue
    const existing = await prisma.release.findFirst({
      where: { spotifyUrl: `https://open.spotify.com/track/${pick.id}` },
      select: { id: true },
    })
    if (existing) continue
    const meta = await fetchTrackMeta(pick.id, token)
    if (!meta?.title || !meta?.artist) continue
    const ai = await aiEnrich({ title: meta.title, artist: meta.artist, album: meta.album })
    return { pick, meta, ai: 'error' in ai ? null : ai }
  }
  return { error: 'No unpressed track found' } as const
}
