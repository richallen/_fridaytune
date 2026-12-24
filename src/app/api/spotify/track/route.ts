import { NextRequest, NextResponse } from 'next/server'
import { getTrackId } from '@/lib/spotify'
import { fetchTrackMeta } from '@/lib/draw'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const urlParam = searchParams.get('url')
    const idParam = searchParams.get('id')
    const id = idParam || (urlParam ? getTrackId(urlParam) : null)
    if (!id) return NextResponse.json({ error: 'Missing or invalid track id/url' }, { status: 400 })

    const meta = await fetchTrackMeta(id)
    if (!meta) return NextResponse.json({ error: 'Spotify track fetch failed' }, { status: 502 })
    return NextResponse.json(meta)
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
