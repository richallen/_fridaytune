import { NextRequest, NextResponse } from 'next/server'
import { getAppToken } from '@/lib/spotify'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim()
  if (!q) return NextResponse.json({ results: [] })

  const token = await getAppToken()
  if (!token) {
    return NextResponse.json({ error: 'Spotify credentials not configured' }, { status: 500 })
  }

  const res = await fetch(
    `https://api.spotify.com/v1/search?type=track&limit=6&market=GB&q=${encodeURIComponent(q)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (!res.ok) {
    return NextResponse.json({ error: `Spotify search failed: ${res.status}` }, { status: res.status })
  }
  const data = await res.json()

  const results = (data?.tracks?.items ?? []).map((t: any) => ({
    id: t.id,
    title: t.name,
    artist: t.artists?.[0]?.name ?? '',
    album: t.album?.name ?? '',
    year: t.album?.release_date?.slice(0, 4) ?? '',
    coverUrl: t.album?.images?.[2]?.url ?? t.album?.images?.[0]?.url ?? null,
    spotifyUrl: `https://open.spotify.com/track/${t.id}`,
    durationSec: t.duration_ms ? Math.round(t.duration_ms / 1000) : null,
  }))

  return NextResponse.json({ results })
}
