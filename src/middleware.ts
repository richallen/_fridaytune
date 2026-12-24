import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_COOKIE, expectedAdminToken } from '@/lib/auth'

const unauthorised = () => NextResponse.json({ error: 'unauthorised' }, { status: 401 })

/** The press office is private: /admin and every admin/mutating API sit
 *  behind the admin cookie (set by /api/admin/login). Cron routes accept
 *  either the cookie (the admin preview buttons) or Vercel's
 *  `Authorization: Bearer ${CRON_SECRET}` header. With no ADMIN_PASSWORD
 *  configured everything stays open — local dev. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // public exceptions
  if (pathname === '/admin/login' || pathname === '/api/admin/login') return NextResponse.next()
  if (pathname === '/api/submissions' && req.method === 'POST') return NextResponse.next()

  const expected = await expectedAdminToken()
  if (!expected) return NextResponse.next()

  const authed = req.cookies.get(ADMIN_COOKIE)?.value === expected

  if (pathname.startsWith('/api/cron/')) {
    const secret = process.env.CRON_SECRET
    const bearerOk = !!secret && req.headers.get('authorization') === `Bearer ${secret}`
    return authed || bearerOk ? NextResponse.next() : unauthorised()
  }

  if (pathname.startsWith('/api/')) {
    return authed ? NextResponse.next() : unauthorised()
  }

  if (!authed) {
    const url = req.nextUrl.clone()
    url.pathname = '/admin/login'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/api/schedule/:path*',
    '/api/collections/:path*',
    '/api/releases/:path*',
    '/api/submissions/:path*',
    '/api/spotify/:path*',
    '/api/ai/:path*',
    '/api/draw/:path*',
    '/api/cron/:path*',
  ],
}
