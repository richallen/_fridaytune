import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { publishRelease } from '@/lib/publish'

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
        const updated = await publishRelease(r)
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
