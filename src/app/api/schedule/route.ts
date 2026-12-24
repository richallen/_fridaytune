import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      title, artist, description, spotifyUrl, scheduledAt,
      issue, mood, coverUrl, appleMusicUrl, bandcampUrl,
      audioPreviewUrl, durationSec, dek, location, bpm, musicalKey, artistBio,
      album, albumYear, albumLabel, albumBio,
    } = body ?? {}

    if (!title || !artist || !spotifyUrl || !scheduledAt) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Assign the next catalogue number unless one was given.
    let issueNo = typeof issue === 'number' ? issue : null
    if (!issueNo) {
      const latest = await prisma.release.findFirst({
        where: { issue: { not: null } },
        orderBy: { issue: 'desc' },
      })
      issueNo = (latest?.issue ?? 0) + 1
    }

    const release = await prisma.release.create({
      data: {
        title,
        artist,
        description,
        spotifyUrl,
        scheduledAt: new Date(scheduledAt),
        issue: issueNo,
        mood: mood || null,
        coverUrl: coverUrl || null,
        appleMusicUrl: appleMusicUrl || null,
        bandcampUrl: bandcampUrl || null,
        audioPreviewUrl: audioPreviewUrl || null,
        durationSec: durationSec ?? null,
        dek: dek || null,
        location: location || null,
        bpm: bpm ?? null,
        musicalKey: musicalKey || null,
        artistBio: artistBio || null,
        album: album || null,
        albumYear: albumYear || null,
        albumLabel: albumLabel || null,
        albumBio: albumBio || null,
      },
    })

    return NextResponse.json({ release })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
