export type PublishParams = {
  title: string
  artist?: string
  description?: string
  spotifyUrl: string
  catalogue?: string
  dek?: string | null
  coverUrl?: string | null
}

const GRAPH = 'https://graph.facebook.com/v21.0'

/** Posts the pressing to @_fridaytune via the Instagram Graph API.
 *  Requires an IG Business/Creator account linked to a Facebook Page, and
 *  a long-lived token with instagram_content_publish. Set IG_USER_ID +
 *  IG_ACCESS_TOKEN — until then this quietly no-ops. */
export async function publishToInstagram(params: PublishParams) {
  const userId = process.env.IG_USER_ID
  const token = process.env.IG_ACCESS_TOKEN
  if (!userId || !token) return { ok: false, error: 'Instagram not configured' }
  if (!params.coverUrl) return { ok: false, error: 'no cover image' }

  const lines = [
    params.catalogue ? `${params.catalogue} — “${params.title}”` : `“${params.title}”`,
    params.artist,
    '',
    params.dek || params.description || '',
    '',
    'One single, every Friday.',
    'fridaytune.vercel.app',
  ]
  const caption = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2200)

  // 1 — create the media container with the public cover URL
  const created = await fetch(`${GRAPH}/${userId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      image_url: params.coverUrl,
      caption,
      access_token: token,
    }),
  }).then((r) => r.json())
  if (created?.error || !created?.id) {
    throw new Error(`IG container failed: ${JSON.stringify(created?.error ?? created).slice(0, 300)}`)
  }

  // 2 — publish it
  const published = await fetch(`${GRAPH}/${userId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ creation_id: created.id, access_token: token }),
  }).then((r) => r.json())
  if (published?.error || !published?.id) {
    throw new Error(`IG publish failed: ${JSON.stringify(published?.error ?? published).slice(0, 300)}`)
  }

  return { ok: true, id: published.id }
}
