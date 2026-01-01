import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { title, artist, description, spotifyUrl, scheduledAt } = body ?? {}

    if (!title || !artist || !spotifyUrl || !scheduledAt) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const release = await prisma.release.create({
      data: {
        title,
        artist,
        description,
        spotifyUrl,
        scheduledAt: new Date(scheduledAt),
      },
    })

    return NextResponse.json({ release })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
