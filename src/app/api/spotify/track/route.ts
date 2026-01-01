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
    return NextResponse.json({ title, artist, raw: data })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
