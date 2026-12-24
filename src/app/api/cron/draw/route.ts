import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { drawCandidate } from '@/lib/draw'

export const dynamic = 'force-dynamic'

/** Friday draw — picks a random unpressed track from the source playlists,
 *  enriches it and schedules it for today. Runs before /api/cron/publish,
 *  which then presses it live. Skipped whenever a pressing is already
 *  queued, so a manual pick always wins. */
export async function GET(req: NextRequest) {
  try {
    const dry = new URL(req.url).searchParams.get('dry') === '1'
    const queued = await prisma.release.count({ where: { status: 'SCHEDULED' } })
    if (queued > 0 && !dry) {
      return NextResponse.json({ skipped: true, reason: 'a pressing is already queued' })
    }

    const drawn = await drawCandidate()
    if ('error' in drawn) return NextResponse.json({ error: drawn.error }, { status: 502 })
    const { meta, ai } = drawn
    if (dry) return NextResponse.json({ skipped: queued > 0, candidate: meta, ai })

    // Schedule for 02:00 today — already past by cron time, so the publish
    // run picks it up straight away.
    const now = new Date()
    const scheduledAt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 2, 0, 0)

    const latest = await prisma.release.findFirst({
      where: { issue: { not: null } },
      orderBy: { issue: 'desc' },
    })

    const release = await prisma.release.create({
      data: {
        title: meta.title!,
        artist: meta.artist!,
        spotifyUrl: meta.spotifyUrl!,
        scheduledAt,
        status: 'SCHEDULED',
        issue: (latest?.issue ?? 0) + 1,
        description: ai?.notes ?? null,
        mood: ai?.genre ?? null,
        dek: ai?.dek ?? null,
        location: ai?.location ?? null,
        bpm: ai?.bpm ?? null,
        musicalKey: ai?.musicalKey ?? null,
        artistBio: ai?.artistBio ?? null,
        albumBio: ai?.albumBio ?? null,
        album: meta.album ?? null,
        albumYear: meta.albumYear ?? null,
        albumLabel: meta.albumLabel ?? null,
        coverUrl: meta.coverUrl ?? null,
        appleMusicUrl: meta.appleMusicUrl ?? null,
        bandcampUrl: meta.bandcampUrl ?? null,
        audioPreviewUrl: meta.previewUrl ?? null,
        durationSec: meta.durationSec ?? null,
      },
    })

    return NextResponse.json({ skipped: false, release })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
