import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const t = new URL(req.url).searchParams.get('t') ?? ''
  const sub = await prisma.subscriber.findUnique({ where: { unsubToken: t } })
  if (sub) {
    await prisma.subscriber.update({ where: { id: sub.id }, data: { active: false } })
  }
  return NextResponse.redirect(
    new URL(sub ? '/unsubscribe?done=1' : '/unsubscribe?error=1', req.url),
  )
}
