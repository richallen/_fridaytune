import { NextRequest, NextResponse } from 'next/server'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const dynamic = 'force-dynamic'

function html(title: string, body: string) {
  return new NextResponse(
    `<!doctype html><html><body style="font-family:monospace;background:#111;color:#eee;padding:48px;max-width:640px;margin:auto;line-height:1.7">
      <h2>${title}</h2><pre style="white-space:pre-wrap;background:#1d1d1a;padding:16px;border-radius:8px">${body}</pre>
      <p><a href="/admin" style="color:#7e93ec">Back to the press office</a></p>
    </body></html>`,
    { headers: { 'Content-Type': 'text/html' } }
  )
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')
  const error = req.nextUrl.searchParams.get('error')
  if (error) return html('Spotify said no', String(error))
  if (!code) return html('Missing code', 'No authorisation code received.')

  const clientId = process.env.SPOTIFY_CLIENT_ID
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    return html('Not configured', 'SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET missing from .env')
  }

  const redirectUri = `${req.nextUrl.origin}/api/spotify/callback`
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    }),
  })
  const data = await res.json()
  if (!res.ok || !data.refresh_token) {
    return html('Token exchange failed', JSON.stringify(data, null, 2))
  }

  // Persist the refresh token into .env
  const envPath = join(process.cwd(), '.env')
  try {
    const env = readFileSync(envPath, 'utf8')
    const line = `SPOTIFY_REFRESH_TOKEN=${data.refresh_token}`
    const next = /^SPOTIFY_REFRESH_TOKEN=/m.test(env)
      ? env.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line)
      : env.replace(/\s*$/, '') + `\n${line}\n`
    writeFileSync(envPath, next)
    return html(
      'Connected.',
      `SPOTIFY_REFRESH_TOKEN written to .env.\n\nRestart the dev server, then every publish\nwill add the single to the playlist automatically.`
    )
  } catch (e: any) {
    // Can't write the file (e.g. production) — show the token so it can be
    // pasted into hosting env vars manually.
    return html(
      'Almost — copy this',
      `Couldn't write .env (${e?.message}).\n\nSet this env var manually:\n\nSPOTIFY_REFRESH_TOKEN=${data.refresh_token}`
    )
  }
}
