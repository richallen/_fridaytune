import { NextRequest, NextResponse } from 'next/server'
import { normalizeSpotifyUrl } from '@/lib/spotify'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const url = searchParams.get('url')
    if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 })

    const canonical = normalizeSpotifyUrl(url)
    if (!canonical) return NextResponse.json({ error: 'Invalid or unsupported Spotify URL' }, { status: 400 })

    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(canonical)}`)
    if (!res.ok) return NextResponse.json({ error: 'oEmbed fetch failed' }, { status: res.status })
    const data = await res.json()
    // Derive artist from title if author_name missing. Common formats: "Track — Artist" or "Artist – Track".
    let derived_author = undefined as string | undefined
    if (!data?.author_name && typeof data?.title === 'string') {
      const t: string = data.title
      const emDash = t.split(' — ')
      const enDash = t.split(' – ')
      if (emDash.length === 2) {
        // Prefer right part as artist when title-first
        derived_author = emDash[1].trim()
      } else if (enDash.length === 2) {
        // Ambiguous; if left looks like artist name with spaces, pick left
        const left = enDash[0].trim()
        const right = enDash[1].trim()
        // Heuristic: if right contains parentheses like (feat.), treat left as artist; otherwise prefer right as artist
        derived_author = /\(.*\)/.test(right) ? left : right
      }
    }
    return NextResponse.json({ ...data, derived_author })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
