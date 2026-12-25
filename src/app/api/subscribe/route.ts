import { NextRequest, NextResponse } from 'next/server'
import { subscribeEmail } from '@/lib/newsletter'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const r = await subscribeEmail(String(body?.email ?? ''))
  return r.ok
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: r.error }, { status: 400 })
}
