import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const TYPES = new Set(['view', 'play', 'click'])
const trim = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : null)

/** Analytics beacon — the SiteTracker component fires these on page views,
 *  preview plays and outbound clicks. Deliberately unauthenticated and
 *  field-limited. */
export async function POST(req: NextRequest) {
  try {
    const { type, path, target } = await req.json()
    if (!TYPES.has(type)) {
      return NextResponse.json({ error: 'bad type' }, { status: 400 })
    }
    await prisma.event.create({
      data: { type, path: trim(path, 200), target: trim(target, 200) },
    })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
