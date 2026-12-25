import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'
import { PRESS_COLOURS } from '@/lib/editions'

const SITE = 'https://fridaytune.vercel.app'
const FROM = process.env.NEWSLETTER_FROM ?? 'Friday Tune <onboarding@resend.dev>'

/** Add an address to the list. Idempotent — resubscribing reactivates. */
export async function subscribeEmail(raw: string) {
  const email = raw.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false as const, error: 'not a valid address' }
  }
  const existing = await prisma.subscriber.findUnique({ where: { email } })
  if (existing) {
    if (!existing.active) {
      await prisma.subscriber.update({ where: { email }, data: { active: true } })
    }
    return { ok: true as const }
  }
  await prisma.subscriber.create({ data: { email } })
  return { ok: true as const }
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n).trimEnd() + '…' : s)

/** The weekly email — a miniature of the pressing card. */
function emailHtml(r: {
  issue?: number | null
  title: string
  artist?: string | null
  dek?: string | null
  description?: string | null
  album?: string | null
  albumYear?: string | null
  albumLabel?: string | null
  artistBio?: string | null
  coverUrl?: string | null
  spotifyUrl: string
  publishedAt?: Date | null
}, token: string) {
  const catalogue = r.issue ? `FT-${String(r.issue).padStart(3, '0')}` : 'FRIDAY TUNE'
  const press = PRESS_COLOURS[(r.issue ?? 0) % PRESS_COLOURS.length]
  const date = (r.publishedAt ?? new Date()).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).toUpperCase()
  const singleUrl = r.issue ? `${SITE}/singles/${r.issue}` : SITE
  const mono = "font-family:'Courier New',monospace;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#8a8375;"

  return `<!doctype html><html><body style="margin:0;padding:0;background:#f2eee4;">
<div style="max-width:560px;margin:0 auto;padding:36px 18px;">
  <p style="${mono}margin:0 0 14px;">FRIDAY TUNE · THIS WEEK'S SINGLE</p>
  <div style="background:#faf8f3;border:1px solid #ddd6c6;border-top:6px solid ${press};padding:28px 26px 24px;">
    <table style="width:100%;border-collapse:collapse;"><tr>
      <td style="${mono}">${catalogue}</td>
      <td style="${mono}text-align:right;">${date}</td>
    </tr></table>
    <div style="border-top:2px solid #23201b;border-bottom:1px solid #23201b;height:3px;margin:12px 0 22px;"></div>
    <h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:bold;letter-spacing:-.02em;text-transform:uppercase;color:#23201b;line-height:1.05;">${esc(r.title)}</h1>
    <p style="${mono}margin:10px 0 0;color:#57503f;">— ${esc(r.artist ?? '')}</p>
    ${r.coverUrl ? `<img src="${esc(r.coverUrl)}" alt="" width="240" style="display:block;width:240px;max-width:100%;margin:22px 0 0;border:1px solid #ddd6c6;" />` : ''}
    ${r.dek ? `<p style="margin:20px 0 0;font-family:Georgia,serif;font-style:italic;font-size:15px;color:#57503f;">${esc(r.dek)}</p>` : ''}
    ${r.description ? `<p style="margin:16px 0 0;font-family:Georgia,serif;font-size:14px;line-height:1.7;color:#3a3529;">${esc(clip(r.description, 420))}</p>` : ''}
    ${r.album ? `<p style="${mono}margin:22px 0 4px;">THE ALBUM</p><p style="margin:0;font-family:Georgia,serif;font-size:14px;color:#3a3529;">${esc(r.album)}${r.albumYear ? ` · ${esc(r.albumYear)}` : ''}${r.albumLabel ? ` · ${esc(r.albumLabel)}` : ''}</p>` : ''}
    ${r.artistBio ? `<p style="${mono}margin:22px 0 4px;">THE ARTIST</p><p style="margin:0;font-family:Georgia,serif;font-size:14px;line-height:1.7;color:#3a3529;">${esc(clip(r.artistBio, 320))}</p>` : ''}
    <div style="margin:26px 0 0;">
      <a href="${esc(r.spotifyUrl)}" style="display:inline-block;background:${press};color:#f5f1e8;font-family:'Courier New',monospace;font-size:10px;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;padding:11px 18px;border-radius:999px;">Listen on Spotify</a>
      <a href="${singleUrl}" style="display:inline-block;margin-left:14px;font-family:'Courier New',monospace;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#23201b;">Read about the single →</a>
    </div>
  </div>
  <p style="${mono}margin:18px 0 0;text-align:center;">
    One single. Every Friday. · <a href="${SITE}/unsubscribe?t=${token}" style="color:#8a8375;">Unsubscribe</a>
  </p>
</div></body></html>`
}

/** Send the weekly email to one address — for testing, never the list. */
export async function sendTestNewsletter(
  r: Parameters<typeof emailHtml>[0],
  to: string,
) {
  if (!process.env.RESEND_API_KEY) return { ok: false as const, reason: 'no RESEND_API_KEY' }
  const resend = new Resend(process.env.RESEND_API_KEY)
  const catalogue = r.issue ? `FT-${String(r.issue).padStart(3, '0')}` : 'Friday Tune'
  const result = await resend.emails.send({
    from: FROM,
    to,
    subject: `[TEST] ${catalogue} — “${r.title}” · ${r.artist ?? ''}`,
    html: emailHtml(r, 'test'),
  })
  return result.error
    ? { ok: false as const, reason: result.error.message }
    : { ok: true as const, id: result.data?.id }
}

/** Fan the pressing out to every active subscriber via Resend.
 *  No-ops without RESEND_API_KEY — local dev stays quiet. */
export async function sendNewsletter(r: Parameters<typeof emailHtml>[0]) {
  if (!process.env.RESEND_API_KEY) return { ok: false as const, reason: 'no RESEND_API_KEY' }
  const subs = await prisma.subscriber.findMany({ where: { active: true } })
  if (!subs.length) return { ok: true as const, sent: 0 }

  const resend = new Resend(process.env.RESEND_API_KEY)
  const catalogue = r.issue ? `FT-${String(r.issue).padStart(3, '0')}` : 'Friday Tune'
  const subject = `${catalogue} — “${r.title}” · ${r.artist ?? ''}`

  let sent = 0
  const CHUNK = 50
  for (let i = 0; i < subs.length; i += CHUNK) {
    const results = await Promise.allSettled(
      subs.slice(i, i + CHUNK).map((s) =>
        resend.emails.send({ from: FROM, to: s.email, subject, html: emailHtml(r, s.unsubToken) }),
      ),
    )
    sent += results.filter((x) => x.status === 'fulfilled').length
  }
  return { ok: true as const, sent, total: subs.length }
}
