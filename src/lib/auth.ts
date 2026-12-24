export const ADMIN_COOKIE = 'ft_admin'

/** Derived from ADMIN_PASSWORD via Web Crypto — works in edge middleware
 *  and node route handlers alike. Returns null when no password is set
 *  (local dev stays unprotected). */
export async function expectedAdminToken(): Promise<string | null> {
  const pw = process.env.ADMIN_PASSWORD
  if (!pw) return null
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`ft-admin:${pw}`)
  )
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
