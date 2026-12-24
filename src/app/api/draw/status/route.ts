import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAppToken } from '@/lib/spotify'
import { SOURCE_PLAYLISTS } from '@/lib/draw'

export const dynamic = 'force-dynamic'

/** Status of the Friday draw — the source playlists, whatever's already
 *  queued (which suppresses the draw), and when the next draw runs. */
export async function GET() {
  try {
    const token = await getAppToken()
    const playlists = await Promise.all(
      SOURCE_PLAYLISTS.map(async (id) => {
        const url = `https://open.spotify.com/playlist/${id}`
        if (!token) return { id, url, name: null, total: null }
        const p = await fetch(`https://api.spotify.com/v1/playlists/${id}?fields=name,tracks.total`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => (r.ok ? r.json() : null))
        return { id, url, name: p?.name ?? null, total: p?.tracks?.total ?? null }
      })
    )

    const queued = await prisma.release.findFirst({
      where: { status: 'SCHEDULED' },
      orderBy: { scheduledAt: 'asc' },
    })

    // Next Friday 05:30 UTC — the draw cron's slot.
    const d = new Date()
    d.setUTCDate(d.getUTCDate() + ((5 - d.getUTCDay() + 7) % 7 || 7))
    d.setUTCHours(5, 30, 0, 0)
    if (d <= new Date()) d.setUTCDate(d.getUTCDate() + 7)

    return NextResponse.json({ playlists, queued, nextDrawAt: d.toISOString() })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
