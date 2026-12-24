export const PLAYLIST_URL =
  process.env.NEXT_PUBLIC_SPOTIFY_PLAYLIST_URL ??
  'https://open.spotify.com/playlist/6LEOCLuY9RHwaiPuAxXCm0'

export function normalizeSpotifyUrl(spotifyUrl: string): string | null {
  try {
    const url = new URL(spotifyUrl)
    if (url.hostname !== 'open.spotify.com') return null
    const parts = url.pathname.split('/').filter(Boolean)
    if (!parts.length) return null
    // Handle locale prefix like intl-en or en
    let idx = 0
    if (parts[0] && (parts[0].startsWith('intl-') || parts[0].length === 2)) {
      idx = 1
    }
    const kind = parts[idx]
    const id = parts[idx + 1]
    if (!id) return null
    if (kind !== 'track' && kind !== 'playlist') return null
    return `https://open.spotify.com/${kind}/${id}`
  } catch {
    return null
  }
}

export function toEmbedUrl(spotifyUrl: string): string | null {
  const canonical = normalizeSpotifyUrl(spotifyUrl)
  if (!canonical) return null
  try {
    const url = new URL(canonical)
    const parts = url.pathname.split('/').filter(Boolean)
    const kind = parts[0]
    const id = parts[1]
    if (!id || !kind) return null
    const base = kind === 'playlist' ? 'https://open.spotify.com/embed/playlist/' : 'https://open.spotify.com/embed/track/'
    const embed = new URL(`${base}${id}`)
    return embed.toString()
  } catch {
    return null
  }
}

let appToken: { token: string; exp: number } | null = null

/** Client-credentials token for read-only API calls (search, track lookup). */
export async function getAppToken(): Promise<string | null> {
  if (appToken && appToken.exp > Date.now()) return appToken.token
  const id = process.env.SPOTIFY_CLIENT_ID
  const secret = process.env.SPOTIFY_CLIENT_SECRET
  if (!id || !secret) return null
  const creds = Buffer.from(`${id}:${secret}`).toString('base64')
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${creds}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  if (!res.ok) return null
  const data = await res.json()
  appToken = {
    token: data.access_token,
    exp: Date.now() + (data.expires_in - 60) * 1000,
  }
  return appToken.token
}

export function getTrackId(spotifyUrl: string): string | null {
  const canonical = normalizeSpotifyUrl(spotifyUrl)
  if (!canonical) return null
  try {
    const url = new URL(canonical)
    const parts = url.pathname.split('/').filter(Boolean)
    const id = parts[1]
    return id || null
  } catch {
    return null
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN
  if (!clientId || !clientSecret || !refreshToken) return null
  const body = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken })
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  })
  if (!res.ok) return null
  const data: any = await res.json()
  return data.access_token || null
}

async function getBearerToken(): Promise<string | null> {
  if (process.env.SPOTIFY_ACCESS_TOKEN) return process.env.SPOTIFY_ACCESS_TOKEN
  return await refreshAccessToken()
}

export async function addTrackToPlaylist(trackId: string): Promise<{ ok: boolean; reason?: string }> {
  const playlistId = process.env.SPOTIFY_PLAYLIST_ID
  if (!playlistId) return { ok: false, reason: 'No playlist id' }
  const token = await getBearerToken()
  if (!token) return { ok: false, reason: 'No Spotify token' }
  try {
    const uri = `spotify:track:${trackId}`
    const url = `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/tracks?uris=${encodeURIComponent(uri)}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    })
    if (!res.ok) {
      const txt = await res.text()
      return { ok: false, reason: `HTTP ${res.status}: ${txt}` }
    }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, reason: e?.message || 'Unknown error' }
  }
}
