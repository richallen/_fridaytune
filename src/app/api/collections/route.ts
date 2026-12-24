import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { SHELVES } from '@/lib/editions'

export const dynamic = 'force-dynamic'

export async function GET() {
  const rows = await prisma.collection.findMany()
  return NextResponse.json({
    collections: SHELVES.map((name) => ({
      name,
      playlistUrl: rows.find((r) => r.name === name)?.playlistUrl ?? null,
    })),
  })
}

export async function POST(req: NextRequest) {
  try {
    const { name, playlistUrl } = await req.json()
    if (!name || !SHELVES.includes(name)) {
      return NextResponse.json({ error: 'Unknown collection' }, { status: 400 })
    }
    if (playlistUrl && !/^https?:\/\//.test(playlistUrl)) {
      return NextResponse.json({ error: 'Playlist URL must be http(s)' }, { status: 400 })
    }
    const collection = await prisma.collection.upsert({
      where: { name },
      create: { name, playlistUrl: playlistUrl || null },
      update: { playlistUrl: playlistUrl || null },
    })
    return NextResponse.json({ collection })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
