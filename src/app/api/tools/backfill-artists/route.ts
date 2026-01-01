import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

async function fetchOEmbed(url: string): Promise<{ title?: string; author_name?: string } | null> {
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`)
    if (!res.ok) return null
    return (await res.json()) as any
  } catch {
    return null
  }
}

export async function POST() {
  try {
    const missing = await prisma.release.findMany({ where: { OR: [{ artist: '' }, { artist: null as any }] } })
    const results: any[] = []
    for (const r of missing) {
      const data = await fetchOEmbed(r.spotifyUrl)
      if (data?.author_name) {
        const updated = await prisma.release.update({ where: { id: r.id }, data: { artist: data.author_name } })
        results.push({ id: r.id, artist: updated.artist })
      } else {
        results.push({ id: r.id, artist: null })
      }
    }
    return NextResponse.json({ count: results.length, results })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
