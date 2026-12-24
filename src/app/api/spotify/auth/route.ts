import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** One-time OAuth: authorise playlist writes for the site owner.
 *  Add http://localhost:3000/api/spotify/callback (and the prod URL) to the
 *  app's redirect URIs in the Spotify dashboard first. */
export async function GET(req: NextRequest) {
  const clientId = process.env.SPOTIFY_CLIENT_ID
  if (!clientId) {
    return NextResponse.json({ error: 'SPOTIFY_CLIENT_ID not configured' }, { status: 500 })
  }
  const redirectUri = `${req.nextUrl.origin}/api/spotify/callback`
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: 'playlist-modify-public playlist-modify-private',
    show_dialog: 'true',
  })
  return NextResponse.redirect(`https://accounts.spotify.com/authorize?${params}`)
}
