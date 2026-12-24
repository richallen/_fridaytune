import { NextRequest, NextResponse } from 'next/server'
import { aiEnrich } from '@/lib/draw'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { title, artist, album } = await req.json()
    const out = await aiEnrich({ title, artist, album })
    if ('error' in out) return NextResponse.json({ error: out.error }, { status: 500 })
    return NextResponse.json(out)
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
