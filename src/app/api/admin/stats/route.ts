import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/** Pressroom signal board — counts for the last 7 and 30 days, plus the
 *  most-viewed pages, most-played pressings and most-clicked destinations. */
export async function GET() {
  try {
    const d30 = new Date(Date.now() - 30 * 86400e3)
    const d7 = new Date(Date.now() - 7 * 86400e3)
    const d1 = new Date(Date.now() - 86400e3)

    const count = (type: string, since: Date) =>
      prisma.event.count({ where: { type, createdAt: { gte: since } } })

    const top = (type: string, field: 'path' | 'target', since: Date, take = 6) =>
      prisma.event
        .groupBy({
          by: [field],
          where: { type, createdAt: { gte: since }, [field]: { not: null } },
          _count: { _all: true },
          orderBy: { _count: { [field]: 'desc' } },
          take,
        })
        .then((rows) => rows.map((r: any) => ({ key: r[field], count: r._count._all })))

    const [views7, views30, viewsToday, plays7, plays30, clicks7, clicks30, topPages, topPlays, topClicks] =
      await Promise.all([
        count('view', d7),
        count('view', d30),
        count('view', d1),
        count('play', d7),
        count('play', d30),
        count('click', d7),
        count('click', d30),
        top('view', 'path', d30),
        top('play', 'target', d30),
        top('click', 'target', d30),
      ])

    return NextResponse.json({
      views: { today: viewsToday, d7: views7, d30: views30 },
      plays: { d7: plays7, d30: plays30 },
      clicks: { d7: clicks7, d30: clicks30 },
      ctr: views7 ? Math.round((clicks7 / views7) * 100) : 0,
      topPages,
      topPlays,
      topClicks,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
