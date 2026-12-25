import { prisma } from '@/lib/prisma'
import { publishToYouTube } from '@/lib/publisher/youtube'
import { publishToInstagram } from '@/lib/publisher/instagram'
import { addTrackToPlaylist, getTrackId } from '@/lib/spotify'
import { sendNewsletter } from '@/lib/newsletter'

/** Take a release live: fan out to the publishers, mark PUBLISHED, and
 *  best-effort add it to the Spotify playlist. Throws before the status
 *  flip if a publisher fails — callers mark the release FAILED. */
export async function publishRelease(r: {
  id: string
  title: string
  artist?: string | null
  description: string | null
  dek?: string | null
  coverUrl?: string | null
  issue?: number | null
  spotifyUrl: string
}) {
  const catalogue = r.issue ? `FT-${String(r.issue).padStart(3, '0')}` : undefined
  await publishToYouTube({ title: r.title, description: r.description ?? undefined, spotifyUrl: r.spotifyUrl })
  await publishToInstagram({
    title: r.title,
    artist: r.artist ?? undefined,
    description: r.description ?? undefined,
    spotifyUrl: r.spotifyUrl,
    catalogue,
    dek: r.dek,
    coverUrl: r.coverUrl,
  })

  const updated = await prisma.release.update({
    where: { id: r.id },
    data: { status: 'PUBLISHED', publishedAt: new Date() },
  })

  const trackId = getTrackId(r.spotifyUrl)
  if (trackId) addTrackToPlaylist(trackId).catch(() => {})

  // Weekly dispatch — awaited so the function lives long enough to send,
  // caught so email trouble never fails a pressing.
  try {
    await sendNewsletter(updated)
  } catch (e) {
    console.error('newsletter send failed', e)
  }

  return updated
}
