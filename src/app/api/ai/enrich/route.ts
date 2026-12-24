import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const PROMPT = `You write for Friday Tune, a weekly music curation that presses one single every Friday. The voice is dry, observant British English — never hype, never AI clichés.

Given a track, return ONLY a JSON object with:
- "genre": file the record on exactly one of the club's eight shelves — Ambient, Dub, Techno, Electronic, Jazz, Singer-Songwriter, Pop, Global. Return the shelf name verbatim, never anything else.
- "dek": one line summarising the record (max 120 chars)
- "notes": liner notes, exactly 2 sentences, dry and observant. Describe how the record SOUNDS — its texture, rhythm, mood. NEVER invent or state recording history, dates, places, equipment or circumstances. If a fact isn't universally verifiable, leave it out.
- "artistBio": 2–3 sentences about the artist — who they are, where they're from, what they're known for. Only state widely established facts; if the artist is obscure, say so plainly rather than inventing detail.
- "albumBio": 3–4 sentences (around 90 words) about the named album — when it came out, how it was made or received, what it's known for. Only state widely established facts; if unsure, return null rather than inventing detail. Return null when no album is named.
- "location": the city most associated with the artist or label (e.g. "Berlin"), or null
- "bpm": estimated BPM as an integer, or null if unsure
- "musicalKey": estimated musical key like "G MINOR", or null if unsure

Track: "%s" by %s%s`

export async function POST(req: NextRequest) {
  try {
    const key = process.env.GEMINI_API_KEY
    if (!key) return NextResponse.json({ error: 'GEMINI_API_KEY not configured' }, { status: 500 })

    const { title, artist, album } = await req.json()
    if (!title || !artist) {
      return NextResponse.json({ error: 'title and artist required' }, { status: 400 })
    }

    const prompt = PROMPT
      .replace('%s', title)
      .replace('%s', artist)
      .replace('%s', album ? ` (from the album "${album}")` : '')

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7,
          },
        }),
      }
    )
    if (!res.ok) {
      const txt = await res.text()
      return NextResponse.json({ error: `Gemini failed: ${res.status} ${txt.slice(0, 200)}` }, { status: res.status })
    }
    const data = await res.json()
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) return NextResponse.json({ error: 'Empty Gemini response' }, { status: 502 })

    const parsed = JSON.parse(text)
    return NextResponse.json({
      genre: parsed.genre ?? null,
      dek: parsed.dek ?? null,
      notes: parsed.notes ?? null,
      artistBio: parsed.artistBio ?? null,
      albumBio: parsed.albumBio ?? null,
      location: parsed.location ?? null,
      bpm: typeof parsed.bpm === 'number' ? parsed.bpm : null,
      musicalKey: parsed.musicalKey ?? null,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 })
  }
}
