import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { subscribeEmail } from '@/lib/newsletter'

export const dynamic = 'force-dynamic'

export async function GET() {
  const subscribers = await prisma.subscriber.findMany({
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ subscribers })
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const r = await subscribeEmail(String(body?.email ?? ''))
  return r.ok
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: r.error }, { status: 400 })
}
