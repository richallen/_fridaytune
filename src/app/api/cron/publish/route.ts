import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { publishToYouTube } from '@/lib/publisher/youtube'
import { publishToInstagram } from '@/lib/publisher/instagram'
import { addTrackToPlaylist, getTrackId } from '@/lib/spotify'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const now = new Date()
    const due = await prisma.release.findMany({
      where: {
        status: 'SCHEDULED',
        scheduledAt: { lte: now },
      },
    })

    const results: any[] = []

    for (const r of due) {
      try {
        await publishToYouTube({ title: r.title, description: r.description ?? undefined, spotifyUrl: r.spotifyUrl })
        await publishToInstagram({ title: r.title, description: r.description ?? undefined, spotifyUrl: r.spotifyUrl })

        const updated = await prisma.release.update({
          where: { id: r.id },
          data: { status: 'PUBLISHED', publishedAt: new Date() },
        })

        // Best-effort: add the single to the Spotify playlist.
        const trackId = getTrackId(r.spotifyUrl)
        if (trackId) addTrackToPlaylist(trackId).catch(() => {})

        results.push({ id: r.id, ok: true, status: updated.status })
      } catch (err: any) {
        await prisma.release.update({ where: { id: r.id }, data: { status: 'FAILED' } })
        results.push({ id: r.id, ok: false, error: err?.message ?? 'publish failed' })
      }
    }

    return NextResponse.json({ count: results.length, results })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
