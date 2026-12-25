import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const [countScheduled, countPublished, countFailed, lastPublished, countSubscribers] = await Promise.all([
      prisma.release.count({ where: { status: 'SCHEDULED' } }),
      prisma.release.count({ where: { status: 'PUBLISHED' } }),
      prisma.release.count({ where: { status: 'FAILED' } }),
      prisma.release.findFirst({ where: { status: 'PUBLISHED' }, orderBy: { publishedAt: 'desc' }, select: { publishedAt: true } }),
      prisma.subscriber.count({ where: { active: true } }),
    ])
    const cutoff = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000)
    const last4Weeks = await prisma.release.count({ where: { status: 'PUBLISHED', publishedAt: { gte: cutoff } } })

    const env = {
      hasClientId: !!process.env.SPOTIFY_CLIENT_ID,
      hasClientSecret: !!process.env.SPOTIFY_CLIENT_SECRET,
      hasRefreshToken: !!process.env.SPOTIFY_REFRESH_TOKEN,
      hasAccessToken: !!process.env.SPOTIFY_ACCESS_TOKEN,
      playlistId: process.env.SPOTIFY_PLAYLIST_ID ? 'set' : '',
      hasTursoUrl: !!process.env.TURSO_DATABASE_URL,
      hasTursoToken: !!process.env.TURSO_AUTH_TOKEN,
      hasIgUserId: !!process.env.IG_USER_ID,
      hasIgToken: !!process.env.IG_ACCESS_TOKEN,
      hasResendKey: !!process.env.RESEND_API_KEY,
    }

    return NextResponse.json({
      counts: {
        scheduled: countScheduled,
        published: countPublished,
        failed: countFailed,
        last4Weeks,
        subscribers: countSubscribers,
      },
      lastPublishedAt: lastPublished?.publishedAt ?? null,
      env,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Health error' }, { status: 500 })
  }
}
