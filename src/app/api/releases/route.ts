import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const releases = await prisma.release.findMany({ orderBy: { scheduledAt: 'desc' } })
  return NextResponse.json({ releases })
}
