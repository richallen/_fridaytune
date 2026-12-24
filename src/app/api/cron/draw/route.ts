import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { drawCandidate } from '@/lib/draw'
import { publishRelease } from '@/lib/publish'

export const dynamic = 'force-dynamic'

/** Friday draw — picks a random unpressed track from the source playlists,
 *  enriches it and presses it live in one run (05:30 UTC Fridays). Skipped
 *  whenever a pressing is already queued, so a manual pick always wins. */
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

    // Scheduled for now — it goes live in the same run below.
    const scheduledAt = new Date()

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

    try {
      const published = await publishRelease(release)
      return NextResponse.json({ skipped: false, release: published })
    } catch (err: any) {
      await prisma.release.update({ where: { id: release.id }, data: { status: 'FAILED' } })
      return NextResponse.json({ skipped: false, release, publishError: err?.message ?? 'publish failed' }, { status: 502 })
    }
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
