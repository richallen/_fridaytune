import { NextRequest, NextResponse } from 'next/server'
import { getTrackId } from '@/lib/spotify'

export const dynamic = 'force-dynamic'

async function getAccessToken() {
  const id = process.env.SPOTIFY_CLIENT_ID
  const secret = process.env.SPOTIFY_CLIENT_SECRET
  if (!id || !secret) return null
  const creds = Buffer.from(`${id}:${secret}`).toString('base64')
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${creds}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials'
  })
  if (!res.ok) return null
  const data = await res.json()
  return data.access_token as string
}

async function itunesSearch(term: string) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=1&country=GB`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  return data?.results?.[0] ?? null
}

const hiRes = (a?: string | null) => (a ? a.replace('100x100bb', '600x600bb') : null)

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const urlParam = searchParams.get('url')
    const idParam = searchParams.get('id')
    const id = idParam || (urlParam ? getTrackId(urlParam) : null)
    if (!id) return NextResponse.json({ error: 'Missing or invalid track id/url' }, { status: 400 })

    const token = await getAccessToken()
    if (!token) return NextResponse.json({ error: 'Spotify credentials not configured' }, { status: 500 })

    const res = await fetch(`https://api.spotify.com/v1/tracks/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return NextResponse.json({ error: 'Spotify track fetch failed' }, { status: res.status })
    const data = await res.json()

    const title = data?.name as string | undefined
    const artist = Array.isArray(data?.artists) && data.artists[0]?.name ? data.artists[0].name as string : undefined

    // iTunes supplies hi-res artwork, the Apple Music link and a 30s preview.
    const it = title && artist ? await itunesSearch(`${artist} ${title}`) : null

    return NextResponse.json({
      title,
      artist,
      album: data?.album?.name,
      spotifyUrl: `https://open.spotify.com/track/${id}`,
      coverUrl: hiRes(it?.artworkUrl100) ?? data?.album?.images?.[0]?.url ?? null,
      appleMusicUrl: it?.trackViewUrl ?? null,
      previewUrl: it?.previewUrl ?? data?.preview_url ?? null,
      durationSec: data?.duration_ms ? Math.round(data.duration_ms / 1000) : null,
      bandcampUrl: artist ? `https://bandcamp.com/search?q=${encodeURIComponent(artist)}` : null,
      raw: data,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
