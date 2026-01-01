import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { addTrackToPlaylist, getTrackId } from '@/lib/spotify'

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const body = await req.json()
    const { title, artist, description, spotifyUrl, scheduledAt, status, publishedAt } = body ?? {}

    const data: any = {}
    if (title !== undefined) data.title = title
    if (artist !== undefined) data.artist = artist
    if (description !== undefined) data.description = description
    if (spotifyUrl !== undefined) data.spotifyUrl = spotifyUrl
    if (scheduledAt !== undefined) data.scheduledAt = new Date(scheduledAt)
    if (publishedAt !== undefined) data.publishedAt = new Date(publishedAt)
    if (status !== undefined) {
      data.status = status
    } else if (scheduledAt !== undefined) {
      // If we are rescheduling and status wasn't provided, move it back to SCHEDULED (unless already published)
      const current = await prisma.release.findUnique({ where: { id } })
      if (current && current.status !== 'PUBLISHED') {
        data.status = 'SCHEDULED'
      }
    }

    const prev = await prisma.release.findUnique({ where: { id } })
    const updated = await prisma.release.update({ where: { id }, data })
    // If transitioned to PUBLISHED, try to add to Spotify playlist
    if (prev?.status !== 'PUBLISHED' && updated.status === 'PUBLISHED') {
      const trackId = getTrackId(updated.spotifyUrl)
      if (trackId) {
        // fire-and-forget; do not block response
        addTrackToPlaylist(trackId).catch(() => {})
      }
    }
    return NextResponse.json({ release: updated })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    await prisma.release.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
