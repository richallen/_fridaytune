import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendTestNewsletter } from '@/lib/newsletter'

export const dynamic = 'force-dynamic'

/** POST { email } — sends the latest published pressing's email to a
 *  single address. For testing; never touches the subscriber list. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const to = String(body?.email ?? '').trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return NextResponse.json({ error: 'not a valid address' }, { status: 400 })
  }
  const release = await prisma.release.findFirst({
    where: { status: 'PUBLISHED' },
    orderBy: { publishedAt: 'desc' },
  })
  if (!release) return NextResponse.json({ error: 'no published release' }, { status: 404 })
  const r = await sendTestNewsletter(release, to)
  return r.ok
    ? NextResponse.json({ ok: true, id: r.id, release: release.title })
    : NextResponse.json({ error: r.reason }, { status: 502 })
}
