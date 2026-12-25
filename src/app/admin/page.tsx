"use client"

import { Fragment, useEffect, useState } from 'react'
import Link from 'next/link'
import { toEmbedUrl } from '@/lib/spotify'
import { SHELVES, SHELF_COLOURS, PRESS_COLOURS } from '@/lib/editions'
import LogoMark from '@/components/LogoMark'

const PLAYLIST_URL = 'https://open.spotify.com/playlist/6LEOCLuY9RHwaiPuAxXCm0?si=5e45b4e671424bd5'

const PRODUCT_IDEAS: { name: string; line: string; spec: string }[] = [
  { name: 'The riso print', line: 'A favourite pressing card reprinted at A3 in two-colour riso, on the stock it was pressed on.', spec: 'A3 · two-colour riso · uncoated 240gsm' },
  { name: 'The slipmat', line: 'The ft monogram in cream on orange felt — for the turntable the tunes get played on.', spec: 'Felt · 295mm · 16oz' },
  { name: 'Vinyl dividers', line: 'Shelf tabs carrying the eight collections, letterpressed on coloured stock.', spec: '8 tabs · letterpress · press-stock colours' },
  { name: 'The tote', line: 'Natural canvas, ft block in orange. Fits fourteen records, verified empirically.', spec: '12oz canvas · screen print' },
  { name: 'Sticker sheet', line: 'The wordmark, the icon and all six press stocks as a die-cut sheet.', spec: 'A6 · vinyl · matte laminate' },
  { name: 'A patron pressing', line: "Back a week's pressing and your name goes on the card — 'pressed for NAME'.", spec: 'Per pressing · name on the sleeve' },
]

type Submission = {
  id: string
  spotifyUrl: string
  name?: string | null
  note?: string | null
  status: string
  createdAt: string
}

type Fetched = {
  title?: string
  artist?: string
  album?: string
  albumYear?: string | null
  albumLabel?: string | null
  albumUrl?: string | null
  spotifyUrl?: string
  coverUrl?: string | null
  appleMusicUrl?: string | null
  bandcampUrl?: string | null
  previewUrl?: string | null
  durationSec?: number | null
}

type SearchResult = {
  id: string
  title: string
  artist: string
  album: string
  year: string
  coverUrl: string | null
  spotifyUrl: string
  durationSec: number | null
}

export default function AdminPage() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [artist, setArtist] = useState("")
  const [spotifyUrl, setSpotifyUrl] = useState("")
  const [mood, setMood] = useState("")
  const [dek, setDek] = useState("")
  const [location, setLocation] = useState("")
  const [artistBio, setArtistBio] = useState("")
  const [albumBio, setAlbumBio] = useState("")
  const [meta, setMeta] = useState<Fetched | null>(null)
  const [fetching, setFetching] = useState(false)
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  })
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ artist?: string; spotifyUrl?: string; scheduledAt?: string }>({})
  const [upcoming, setUpcoming] = useState<any[]>([])
  const [releasesAll, setReleasesAll] = useState<any[]>([])
  const [showToast, setShowToast] = useState(false)
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"ALL" | "SCHEDULED" | "PUBLISHED" | "FAILED">("ALL")
  const [health, setHealth] = useState<any | null>(null)
  const [draw, setDraw] = useState<any | null>(null)
  const [drawPreview, setDrawPreview] = useState<any | null>(null)
  const [drawLoading, setDrawLoading] = useState(false)
  const [stats, setStats] = useState<any | null>(null)
  const [subs, setSubs] = useState<Submission[]>([])
  const [sq, setSq] = useState("")
  const [sresults, setSresults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [colls, setColls] = useState<Record<string, string>>({})
  const [collSaving, setCollSaving] = useState<string | null>(null)
  const [subscribers, setSubscribers] = useState<any[]>([])
  const [newSubEmail, setNewSubEmail] = useState('')
  const [subSaving, setSubSaving] = useState(false)
  const [tab, setTab] = useState<'press' | 'suggestions' | 'collections' | 'subscribers' | 'catalogue' | 'pressroom' | 'brand'>('press')

  const TABS = [
    { id: 'press', label: 'Press' },
    { id: 'suggestions', label: 'Suggestions', badge: subs.length },
    { id: 'collections', label: 'Collections' },
    { id: 'subscribers', label: 'Subscribers', badge: subscribers.filter((s) => s.active).length },
    { id: 'catalogue', label: 'Catalogue', badge: releasesAll.length },
    { id: 'pressroom', label: 'Pressroom' },
    { id: 'brand', label: 'Brand' },
  ] as const

  const published = releasesAll.filter((r: any) => r.status === 'PUBLISHED')
  const annualYear = published.length
    ? Math.max(...published.map((r: any) => new Date(r.publishedAt ?? r.scheduledAt ?? 0).getUTCFullYear()))
    : 0
  const annualCount = published.filter(
    (r: any) => new Date(r.publishedAt ?? r.scheduledAt ?? 0).getUTCFullYear() === annualYear
  ).length
  type TabId = (typeof TABS)[number]['id']

  function go(t: TabId) {
    setTab(t)
    if (typeof window !== 'undefined') history.replaceState(null, '', `#${t}`)
  }

  function isValidSpotifyTrackUrl(url: string) {
    try {
      const u = new URL(url)
      if (u.hostname !== 'open.spotify.com') return false
      const parts = u.pathname.split('/').filter(Boolean)
      return parts[0] === 'track' && !!parts[1]
    } catch {
      return false
    }
  }

  function isValidLocalDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const [y, m, d] = value.split('-').map(Number)
    const dt = new Date(y, (m || 1) - 1, d || 1)
    return dt.getFullYear() === y && dt.getMonth() === (m - 1) && dt.getDate() === d
  }

  async function autofill(url: string) {
    if (!isValidSpotifyTrackUrl(url)) return
    setFetching(true)
    try {
      const res = await fetch(`/api/spotify/track?url=${encodeURIComponent(url)}`)
      if (!res.ok) return
      const d: Fetched = await res.json()
      setMeta(d)
      if (d.title && !title) setTitle(d.title)
      if (d.artist && !artist) setArtist(d.artist)

      // Gemini fills the editorial layer — genre, dek, location, notes.
      try {
        const res2 = await fetch('/api/ai/enrich', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: d.title, artist: d.artist, album: d.album }),
        })
        if (res2.ok) {
          const a = await res2.json()
          if (a.genre && !mood) setMood(a.genre)
          if (a.dek && !dek) setDek(a.dek)
          if (a.location && !location) setLocation(a.location)
          if (a.notes && !description) setDescription(a.notes)
          if (a.artistBio && !artistBio) setArtistBio(a.artistBio)
          if (a.albumBio && !albumBio) setAlbumBio(a.albumBio)
        }
      } catch {}
    } catch {} finally {
      setFetching(false)
    }
  }

  async function loadUpcoming() {
    try {
      const res = await fetch('/api/releases')
      const data = await res.json()
      const all = (data?.releases ?? [])
      setReleasesAll(all)
      const items = all
        .filter((r: any) => r.status === 'SCHEDULED')
        .sort((a: any, b: any) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
        .slice(0, 5)
      setUpcoming(items)
    } catch {}
  }

  async function loadSubs() {
    try {
      const res = await fetch('/api/submissions')
      const data = await res.json()
      setSubs((data?.submissions ?? []).filter((s: Submission) => s.status === 'NEW'))
    } catch {}
  }

  async function pressSubmission(s: Submission) {
    setSpotifyUrl(s.spotifyUrl)
    void autofill(s.spotifyUrl)
    try {
      await fetch(`/api/submissions/${s.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'PRESSED' }),
      })
    } catch {}
    setSubs((prev) => prev.filter((x) => x.id !== s.id))
    go('press')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function loadColls() {
    try {
      const res = await fetch('/api/collections')
      const data = await res.json()
      const map: Record<string, string> = {}
      for (const c of data?.collections ?? []) map[c.name] = c.playlistUrl ?? ''
      setColls(map)
    } catch {}
  }

  async function loadSubscribers() {
    try {
      const res = await fetch('/api/admin/subscribers')
      const data = await res.json()
      setSubscribers(data?.subscribers ?? [])
    } catch {}
  }

  async function addSubscriber() {
    const email = newSubEmail.trim()
    if (!email) return
    setSubSaving(true)
    try {
      const res = await fetch('/api/admin/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) { alert('Not a valid address'); return }
      setNewSubEmail('')
      await loadSubscribers()
    } catch {} finally {
      setSubSaving(false)
    }
  }

  async function removeSubscriber(id: string) {
    try {
      await fetch(`/api/admin/subscribers/${id}`, { method: 'DELETE' })
      setSubscribers((prev) => prev.filter((s) => s.id !== id))
    } catch {}
  }

  async function saveColl(name: string) {
    setCollSaving(name)
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, playlistUrl: colls[name]?.trim() || null }),
      })
      if (!res.ok) alert('Failed to save playlist')
    } catch {} finally {
      setCollSaving(null)
    }
  }

  function resetForm() {
    setTitle(""); setArtist(""); setDescription(""); setSpotifyUrl("")
    setMood(""); setDek(""); setLocation(""); setArtistBio(""); setAlbumBio("")
    setMeta(null); setSq(""); setSresults([]); setErrors({})
    const d = new Date()
    setScheduledDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  }

  async function dismissSubmission(s: Submission) {
    try {
      await fetch(`/api/submissions/${s.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DISMISSED' }),
      })
    } catch {}
    setSubs((prev) => prev.filter((x) => x.id !== s.id))
  }

  // debounced catalogue search — pick a result and the rest fills itself in
  useEffect(() => {
    if (sq.trim().length < 3) { setSresults([]); return }
    const t = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(sq)}`)
        if (res.ok) setSresults((await res.json())?.results ?? [])
      } catch {} finally { setSearching(false) }
    }, 400)
    return () => clearTimeout(t)
  }, [sq])

  useEffect(() => {
    const h = window.location.hash.replace('#', '')
    if (TABS.some((t) => t.id === h)) setTab(h as TabId)
    loadUpcoming()
    void loadSubs()
    void loadColls()
    void loadSubscribers()
    ;(async () => {
      try {
        const res = await fetch('/api/admin/health')
        if (res.ok) setHealth(await res.json())
      } catch {}
    })()
    ;(async () => {
      try {
        const res = await fetch('/api/draw/status')
        if (res.ok) setDraw(await res.json())
      } catch {}
    })()
    ;(async () => {
      try {
        const res = await fetch('/api/admin/stats')
        if (res.ok) setStats(await res.json())
      } catch {}
    })()
  }, [])

  async function previewDraw() {
    setDrawLoading(true)
    setDrawPreview(null)
    try {
      const res = await fetch('/api/cron/draw?dry=1')
      const d = await res.json()
      setDrawPreview(d?.candidate ? d : { error: d?.error ?? 'No pick found' })
    } catch (e: any) {
      setDrawPreview({ error: e?.message ?? 'Draw failed' })
    } finally {
      setDrawLoading(false)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage(null)
    const nextErrors: { artist?: string; spotifyUrl?: string; scheduledAt?: string } = {}
    if (!artist.trim()) nextErrors.artist = 'Artist is required'
    if (!isValidSpotifyTrackUrl(spotifyUrl)) nextErrors.spotifyUrl = 'Enter a valid Spotify track URL'
    if (!isValidLocalDate(scheduledDate)) nextErrors.scheduledAt = 'Choose a valid date'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setLoading(false)
      return
    }
    const [yy, mm, dd] = scheduledDate.split('-').map(Number)
    const local02 = new Date(yy, (mm || 1) - 1, dd || 1, 2, 0, 0)
    const scheduledAt = local02.toISOString()
    const fields = {
      title, artist, description, spotifyUrl, scheduledAt,
      mood: mood || null,
      dek: dek || null,
      location: location || null,
      artistBio: artistBio || null,
      album: meta?.album || null,
      albumYear: meta?.albumYear || null,
      albumLabel: meta?.albumLabel || null,
      albumBio: albumBio || null,
      coverUrl: meta?.coverUrl ?? null,
      appleMusicUrl: meta?.appleMusicUrl ?? null,
      bandcampUrl: meta?.bandcampUrl ?? null,
      audioPreviewUrl: meta?.previewUrl ?? null,
      durationSec: meta?.durationSec ?? null,
    }
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to save')
      setMessage(`Scheduled — FT-${String(data.release?.issue ?? '?').padStart(3, '0')} lands ${scheduledDate}`)
      setShowToast(true)
      resetForm()
      void loadUpcoming()
      setTimeout(() => setShowToast(false), 3000)
    } catch (err: any) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      {/* masthead */}
      <header className="mx-auto w-full max-w-[1160px] px-5 pt-7 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="text-ink transition-colors hover:text-cobalt">
            <LogoMark />
          </Link>
          <div className="flex items-center gap-4">
            <span className="kicker text-[9.5px]">Press office</span>
            <a className="u-link" href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer">Playlist ↗</a>
            <button
              className="u-link"
              onClick={async () => {
                await fetch('/api/admin/logout', { method: 'POST' })
                window.location.href = '/admin/login'
              }}
            >
              Log out
            </button>
          </div>
        </div>
        <div className="rule-double mt-5" aria-hidden="true" />
      </header>

      <main className="mx-auto w-full max-w-[1160px] px-5 pb-16 pt-7 sm:px-8">
        {/* tab bar */}
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line pb-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="tab"
              data-active={tab === t.id}
              onClick={() => go(t.id)}
            >
              {t.label}
              {'badge' in t && t.badge ? (
                <span className="ml-1.5 text-vermilion">{t.badge}</span>
              ) : null}
            </button>
          ))}
        </nav>

        {tab === 'press' && (
        <div className="grid grid-cols-1 gap-6 pt-8 lg:grid-cols-[1fr_380px]">
          {/* form */}
          <section className="card p-6 sm:p-8">
            <h1 className="font-bricolage text-[22px] font-bold uppercase tracking-[-0.02em]">Press a single</h1>
            <p className="kicker mt-2 text-[9.5px]">Paste a link — the rest fills itself in</p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="kicker mb-1.5 block text-[9px]">Search the catalogue</label>
                <input
                  className="field"
                  value={sq}
                  onChange={(e) => setSq(e.target.value)}
                  placeholder="Title or artist — pick from the list"
                />
                {searching && <p className="kicker mt-1.5 text-[9px]">Searching…</p>}
                {sresults.length > 0 && (
                  <ul className="card mt-2 divide-y divide-line-soft overflow-hidden">
                    {sresults.map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-card-2"
                          onClick={() => {
                            setSpotifyUrl(r.spotifyUrl)
                            setSq("")
                            setSresults([])
                            void autofill(r.spotifyUrl)
                          }}
                        >
                          {r.coverUrl ? (
                            <img src={r.coverUrl} alt="" className="h-9 w-9 rounded-[2px] object-cover" />
                          ) : (
                            <span className="h-9 w-9 rounded-[2px] border border-line" />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium">{r.title}</span>
                            <span className="kicker block truncate text-[8.5px]">
                              {r.artist}{r.album ? ` · ${r.album}` : ''}{r.year ? ` (${r.year})` : ''}
                            </span>
                          </span>
                          <span className="kicker shrink-0 text-[8.5px]">
                            {r.durationSec ? `${Math.floor(r.durationSec / 60)}:${String(r.durationSec % 60).padStart(2, '0')}` : ''}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label className="kicker mb-1.5 block text-[9px]">Spotify track URL</label>
                <input
                  className="field"
                  value={spotifyUrl}
                  onChange={(e) => {
                    const v = e.target.value
                    setSpotifyUrl(v)
                    void autofill(v)
                  }}
                  onBlur={(e) => e.target.value && void autofill(e.target.value)}
                  placeholder="https://open.spotify.com/track/…"
                  required
                />
                {fetching && <p className="kicker mt-1.5 text-[9px]">Fetching the pressing details…</p>}
                {errors.spotifyUrl && <p className="mt-1.5 text-xs text-vermilion">{errors.spotifyUrl}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">Title</label>
                  <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">Artist</label>
                  <input className="field" value={artist} onChange={(e) => setArtist(e.target.value)} required />
                  {errors.artist && <p className="mt-1.5 text-xs text-vermilion">{errors.artist}</p>}
                </div>
              </div>

              <div>
                <label className="kicker mb-1.5 block text-[9px]">Liner notes</label>
                <textarea className="field" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Dry, observant. Two sentences at most." />
              </div>

              <div>
                <label className="kicker mb-1.5 block text-[9px]">About the artist</label>
                <textarea className="field" value={artistBio} onChange={(e) => setArtistBio(e.target.value)} placeholder="Who they are, where from, what they're known for — a short paragraph." style={{ minHeight: 84 }} />
              </div>

              <div>
                <label className="kicker mb-1.5 block text-[9px]">About the album</label>
                <textarea className="field" value={albumBio} onChange={(e) => setAlbumBio(e.target.value)} placeholder="What the record is, how it was made or received — a short paragraph." style={{ minHeight: 84 }} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">Collection</label>
                  <select className="field" value={mood} onChange={(e) => setMood(e.target.value)}>
                    <option value="">Unfiled</option>
                    {SHELVES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">Dek</label>
                  <input className="field" value={dek} onChange={(e) => setDek(e.target.value)} placeholder="One-line summary" />
                </div>
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">Recorded in</label>
                  <input className="field" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Berlin" />
                </div>
              </div>

              <div className="sm:max-w-[220px]">
                <label className="kicker mb-1.5 block text-[9px]">Pressing date</label>
                <input type="date" className="field" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} required />
                <p className="kicker mt-1.5 text-[8.5px]">Publishes 02:00 local</p>
                {errors.scheduledAt && <p className="mt-1.5 text-xs text-vermilion">{errors.scheduledAt}</p>}
              </div>

              <div className="flex items-center gap-4 pt-1">
                <button disabled={loading} className="btn btn-primary">
                  {loading ? 'Saving…' : 'Press the single'}
                </button>
                {message && <span className="text-[12.5px] text-muted">{message}</span>}
              </div>
            </form>
          </section>

          {/* preview + upcoming */}
          <div className="space-y-6">
            <section className="card p-6">
              <h2 className="kicker text-[10px]">The pressing</h2>
              {meta?.coverUrl ? (
                <img src={meta.coverUrl} alt={title || 'Cover'} className="mt-4 aspect-square w-full rounded-[4px] border border-line object-cover" />
              ) : (
                <div className="mt-4 flex aspect-square w-full items-center justify-center rounded-[4px] border border-dashed border-line">
                  <span className="kicker text-[9px]">Sleeve lands here</span>
                </div>
              )}
              <div className="mt-4">
                <p className="font-bricolage text-[17px] font-bold uppercase leading-tight tracking-[-0.02em]">{title || 'Untitled'}</p>
                <p className="kicker mt-1.5 text-[9.5px]">{artist ? `— ${artist} —` : ''}</p>
                {meta?.durationSec ? (
                  <p className="kicker mt-1.5 text-[9px] text-vermilion">
                    {Math.floor(meta.durationSec / 60)}:{String(meta.durationSec % 60).padStart(2, '0')}
                    {meta.album ? ` · ${meta.album}` : ''}
                    {meta.albumYear ? ` (${meta.albumYear})` : ''}
                  </p>
                ) : null}
                {meta?.albumLabel && (
                  <p className="kicker mt-1 text-[8.5px] text-faint">on {meta.albumLabel}</p>
                )}
              </div>
              {(spotifyUrl || meta?.appleMusicUrl || meta?.bandcampUrl) && (
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line-soft pt-3">
                  {spotifyUrl && <a className="u-link" href={spotifyUrl} target="_blank" rel="noopener noreferrer">Spotify ↗</a>}
                  {meta?.appleMusicUrl && <a className="u-link" href={meta.appleMusicUrl} target="_blank" rel="noopener noreferrer">Apple Music ↗</a>}
                  {meta?.bandcampUrl && (
                    <a className="u-link" href={meta.bandcampUrl} target="_blank" rel="noopener noreferrer">Bandcamp ↗</a>
                  )}
                </div>
              )}
              {toEmbedUrl(spotifyUrl) && (
                <div className="mt-4 overflow-hidden rounded-md">
                  <iframe
                    src={toEmbedUrl(spotifyUrl) as string}
                    width="100%"
                    height="152"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                  />
                </div>
              )}
            </section>

            <UpcomingList items={upcoming} />
          </div>
        </div>
        )}

        {/* suggestion box */}
        {tab === 'suggestions' && (
        <section className="pt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bricolage text-[18px] font-bold uppercase tracking-[-0.02em]">The suggestion box</h2>
            <span className="kicker text-[9px]">
              {subs.length} {subs.length === 1 ? 'demo' : 'demos'} waiting
            </span>
          </div>
          <div className="rule-double mt-3" aria-hidden="true" />
          {subs.length === 0 ? (
            <div className="card mt-5 p-6 text-[13px] text-muted">
              The box is empty. Listeners can file a demo at /submit.
            </div>
          ) : (
            <ul className="mt-5 space-y-2">
              {subs.map((s) => (
                <li key={s.id} className="card flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
                  <a
                    href={s.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="u-link max-w-[280px] truncate font-jakarta text-[12.5px]"
                  >
                    {s.spotifyUrl.replace('https://open.spotify.com/track/', 'spotify:')}
                  </a>
                  {s.name && (
                    <span className="kicker text-[9px] text-faint">— {s.name}</span>
                  )}
                  {s.note && (
                    <span className="min-w-0 flex-1 truncate text-[14px] italic text-muted">
                      “{s.note}”
                    </span>
                  )}
                  <span className="kicker text-[8.5px] text-faint">
                    {new Date(s.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    {s.spotifyUrl.includes('open.spotify.com/track/') ? (
                      <button className="btn btn-primary !px-3 !py-1.5 text-[10px]" onClick={() => void pressSubmission(s)}>
                        Press it
                      </button>
                    ) : (
                      <span className="kicker text-[8.5px] text-faint">find on Spotify to press</span>
                    )}
                    <button className="u-link text-[10px]" onClick={() => void dismissSubmission(s)}>
                      Dismiss
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {/* health */}
        {tab === 'pressroom' && (
        <section className="pt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bricolage text-[18px] font-bold uppercase tracking-[-0.02em]">Pressroom</h2>
            <span className="kicker text-[9px]">Stats & configuration</span>
          </div>
          <div className="rule-double mt-3" aria-hidden="true" />
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <HealthCard label="Scheduled" value={health?.counts?.scheduled ?? '—'} />
            <HealthCard label="Published" value={health?.counts?.published ?? '—'} />
            <HealthCard label="Failed" value={health?.counts?.failed ?? '—'} />
            <HealthCard label="Last 4 weeks" value={health?.counts?.last4Weeks ?? '—'} />
          </div>

          {/* signals — visits, plays, click-throughs */}
          <h3 className="kicker mt-6 text-[9px]">Signals</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <HealthCard label="Visits · 7d" value={stats?.views?.d7 ?? '—'} sub={`${stats?.views?.d30 ?? '—'} last 30d · ${stats?.views?.today ?? '—'} today`} />
            <HealthCard label="Plays · 7d" value={stats?.plays?.d7 ?? '—'} sub={`${stats?.plays?.d30 ?? '—'} last 30d`} />
            <HealthCard label="Click-throughs · 7d" value={stats?.clicks?.d7 ?? '—'} sub={`${stats?.clicks?.d30 ?? '—'} last 30d`} />
            <HealthCard label="CTR · 7d" value={stats ? `${stats.ctr}%` : '—'} sub="clicks per visit" />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TopList title="Most read" rows={stats?.topPages} />
            <TopList title="Most played" rows={stats?.topPlays} />
            <TopList title="Most clicked" rows={stats?.topClicks} />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="card p-4">
              <p className="kicker text-[9px]">Last published</p>
              <p className="mt-2 text-[13px] text-body">{health?.lastPublishedAt ? new Date(health.lastPublishedAt).toLocaleString() : '—'}</p>
            </div>
            <div className="card p-4">
              <p className="kicker text-[9px]">Spotify</p>
              <ul className="mt-2 space-y-1 text-[12px] text-body">
                <li>Client ID — {health?.env?.hasClientId ? 'set' : 'missing'}</li>
                <li>Client Secret — {health?.env?.hasClientSecret ? 'set' : 'missing'}</li>
                <li>Playlist — {health?.env?.playlistId || 'missing'}</li>
                <li>
                  Playlist access —{' '}
                  {health?.env?.hasRefreshToken || health?.env?.hasAccessToken
                    ? 'connected'
                    : 'not connected'}
                  {!health?.env?.hasRefreshToken && !health?.env?.hasAccessToken && (
                    <a href="/api/spotify/auth" className="u-link ml-2">Connect ↗</a>
                  )}
                </li>
              </ul>
            </div>
            <div className="card p-4">
              <p className="kicker text-[9px]">Instagram</p>
              <ul className="mt-2 space-y-1 text-[12px] text-body">
                <li>Account — <a className="u-link" href="https://instagram.com/_fridaytune" target="_blank" rel="noopener noreferrer">@_fridaytune ↗</a></li>
                <li>User ID — {health?.env?.hasIgUserId ? 'set' : 'missing'}</li>
                <li>Access token — {health?.env?.hasIgToken ? 'set' : 'missing'}</li>
                <li>
                  Auto-post —{' '}
                  {health?.env?.hasIgUserId && health?.env?.hasIgToken ? 'on' : 'off'}
                </li>
              </ul>
            </div>
            <div className="card p-4">
              <p className="kicker text-[9px]">Newsletter</p>
              <ul className="mt-2 space-y-1 text-[12px] text-body">
                <li>Subscribers — {health?.counts?.subscribers ?? '—'}</li>
                <li>Resend key — {health?.env?.hasResendKey ? 'set' : 'missing'}</li>
                <li>Weekly send — {health?.env?.hasResendKey ? 'on' : 'off'}</li>
              </ul>
            </div>
          </div>

          {/* the Friday draw */}
          <div className="card mt-3 p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="kicker text-[9px]">The Friday draw</p>
              <span className="kicker text-[8.5px] text-faint">
                {draw?.nextDrawAt
                  ? `next run ${new Date(draw.nextDrawAt).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })} · 05:30 UTC`
                  : '—'}
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-[12px] text-body">
              {(draw?.playlists ?? []).map((p: any) => (
                <li key={p.id} className="flex items-baseline justify-between gap-3">
                  <a className="u-link min-w-0 truncate" href={p.url} target="_blank" rel="noopener noreferrer">
                    {p.name ?? p.id}
                  </a>
                  <span className="kicker shrink-0 text-[8.5px] text-faint">
                    {p.total ? `${p.total.toLocaleString()} tracks` : ''}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-line-soft pt-3 text-[12px] text-body">
              {draw?.queued ? (
                <>
                  <p>
                    On the presses — <span className="font-medium">{draw.queued.title}</span>
                    <span className="text-muted"> · {draw.queued.artist}</span>
                    <span className="kicker ml-2 text-[8.5px] text-faint">
                      {draw.queued.issue ? `FT-${String(draw.queued.issue).padStart(3, '0')} · ` : ''}
                      lands {new Date(draw.queued.scheduledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                    </span>
                  </p>
                  <p className="kicker mt-1 text-[8.5px] text-faint">Something queued — the draw sits this one out.</p>
                </>
              ) : (
                <p className="text-muted">Nothing queued — the draw picks at random on Friday.</p>
              )}
            </div>
            <div className="mt-3 flex items-center gap-4">
              <button
                className="btn !px-3 !py-1.5 text-[9px]"
                disabled={drawLoading}
                onClick={() => void previewDraw()}
              >
                {drawLoading ? 'Drawing…' : 'Preview a draw'}
              </button>
              {drawPreview?.candidate && (
                <span className="min-w-0 truncate text-[12px] text-muted">
                  {drawPreview.candidate.artist} · {drawPreview.candidate.title}
                  {drawPreview.ai?.genre ? ` — ${drawPreview.ai.genre}` : ''}
                </span>
              )}
              {drawPreview?.error && (
                <span className="text-[12px] text-vermilion">{drawPreview.error}</span>
              )}
            </div>
          </div>
        </section>
        )}

        {/* collections */}
        {tab === 'collections' && (
        <section className="pt-8">
          <h2 className="font-bricolage text-[18px] font-bold uppercase tracking-[-0.02em]">Collections</h2>
          <p className="kicker mt-2 text-[9.5px]">Link each collection to its Spotify playlist</p>
          <div className="rule-double mt-3" aria-hidden="true" />
          <ul className="mt-2 divide-y divide-line-soft">
            {SHELVES.map((s) => {
              const count = releasesAll.filter((r: any) => r.mood === s).length
              return (
                <li key={s} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <span className="w-40 font-bricolage text-[14px] font-bold uppercase">{s}</span>
                  <span className="kicker w-20 text-[8.5px]">{count} {count === 1 ? 'single' : 'singles'}</span>
                  <span className="min-w-[220px] flex-1">
                    <input
                      className="field !py-1.5 text-[12px]"
                      placeholder="https://open.spotify.com/playlist/…"
                      value={colls[s] ?? ''}
                      onChange={(e) => setColls((prev) => ({ ...prev, [s]: e.target.value }))}
                    />
                  </span>
                  <button
                    className="btn !px-3 !py-1.5 text-[9px]"
                    disabled={collSaving === s}
                    onClick={() => void saveColl(s)}
                  >
                    {collSaving === s ? 'Saving…' : 'Save'}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        )}

        {/* subscribers */}
        {tab === 'subscribers' && (
        <section className="pt-8">
          <h2 className="font-bricolage text-[18px] font-bold uppercase tracking-[-0.02em]">Subscribers</h2>
          <p className="kicker mt-2 text-[9.5px]">The weekly email list — {subscribers.filter((s) => s.active).length} on it</p>
          <div className="rule-double mt-3" aria-hidden="true" />
          <div className="mt-4 flex gap-2">
            <input
              type="email"
              className="field max-w-[300px]"
              placeholder="add someone — you@somewhere.com"
              value={newSubEmail}
              onChange={(e) => setNewSubEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void addSubscriber() }}
            />
            <button className="btn" disabled={subSaving} onClick={() => void addSubscriber()}>
              {subSaving ? 'Adding…' : 'Add'}
            </button>
          </div>
          <ul className="mt-2 divide-y divide-line-soft">
            {subscribers.map((s) => (
              <li key={s.id} className="flex items-center gap-4 py-2.5">
                <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{s.email}</span>
                <span className="kicker text-[8.5px]">
                  {new Date(s.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
                <span className={`kicker w-16 text-[8.5px] ${s.active ? 'text-ink' : 'text-faint'}`}>
                  {s.active ? 'active' : 'off'}
                </span>
                <button className="btn btn-danger !px-3 !py-1 text-[9px]" onClick={() => void removeSubscriber(s.id)}>
                  Remove
                </button>
              </li>
            ))}
            {subscribers.length === 0 && (
              <li className="kicker py-6 text-center text-[9.5px]">Nobody on the list yet — the signup sits in the footer.</li>
            )}
          </ul>
        </section>
        )}

        {/* catalogue */}
        {tab === 'catalogue' && (
        <section className="pt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bricolage text-[18px] font-bold uppercase tracking-[-0.02em]">The catalogue</h2>
            <button className="btn" onClick={() => exportCSV(filterItems(releasesAll, query, statusFilter))}>Export CSV</button>
          </div>
          <div className="rule-double mt-3" aria-hidden="true" />
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <input className="field max-w-[260px]" placeholder="Search title, notes, link…" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="field max-w-[160px]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
              <option value="ALL">All</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="PUBLISHED">Published</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
          <div className="mt-4">
            <ReleasesTable items={filterItems(releasesAll, query, statusFilter)} onChange={loadUpcoming} />
          </div>
        </section>
        )}

        {/* brand kit */}
        {tab === 'brand' && (
        <section className="pt-8">
          <h2 className="font-bricolage text-[18px] font-bold uppercase tracking-[-0.02em]">Brand kit</h2>
          <p className="kicker mt-2 text-[9.5px]">Logo, icon, colour and type — everything for Shopify assets</p>
          <div className="rule-double mt-3" aria-hidden="true" />

          {/* wordmark */}
          <p className="kicker mt-6 text-[9px]">The wordmark</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="card flex h-28 items-center justify-center">
              <LogoMark />
            </div>
            <div className="card flex h-28 items-center justify-center" style={{ background: '#131311', ['--ink' as any]: '#faf8f3' }}>
              <LogoMark />
            </div>
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5">
            <li><a className="u-link" href="/brand/logo.svg" download>logo.svg ↓</a></li>
            <li><a className="u-link" href="/brand/logo-1600.png" download>logo-1600.png ↓</a></li>
            <li><a className="u-link" href="/brand/logo-reverse.svg" download>logo-reverse.svg ↓</a></li>
            <li><a className="u-link" href="/brand/logo-reverse-1600.png" download>logo-reverse-1600.png ↓</a></li>
          </ul>

          {/* icon */}
          <p className="kicker mt-8 text-[9px]">The icon</p>
          <div className="mt-3 flex items-end gap-5">
            <img src="/icon.svg" alt="ft icon" className="h-20 w-20 rounded-[3px] border border-line" />
            <img src="/brand/icon-1024.png" alt="ft icon 1024" className="h-12 w-12 rounded-[3px] border border-line" />
            <img src="/icon.svg" alt="ft icon small" className="h-7 w-7 rounded-[3px] border border-line" />
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5">
            <li><a className="u-link" href="/brand/icon.svg" download>icon.svg ↓</a></li>
            <li><a className="u-link" href="/brand/icon-1024.png" download>icon-1024.png ↓</a></li>
          </ul>

          {/* palette */}
          <p className="kicker mt-8 text-[9px]">Palette — click a swatch to copy the hex</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            <Swatch name="Canvas" hex="#f3efe7" />
            <Swatch name="Ink" hex="#131311" />
            <Swatch name="Accent" hex="#c93b2b" />
            <Swatch name="Orange" hex="#FF4F1F" />
            <Swatch name="Cream" hex="#f3efe7" />
          </div>
          <p className="kicker mt-6 text-[9px]">Press stock</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {PRESS_COLOURS.map((hex, i) => (
              <Swatch key={hex} name={['Cobalt', 'Vermilion', 'Sage', 'Ochre', 'Plum', 'Petrol'][i] ?? hex} hex={hex} />
            ))}
          </div>
          <p className="kicker mt-6 text-[9px]">Collections</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {SHELVES.map((s) => (
              <Swatch key={s} name={s} hex={SHELF_COLOURS[s]} />
            ))}
          </div>

          {/* type */}
          <p className="kicker mt-8 text-[9px]">Type</p>
          <div className="mt-3 divide-y divide-line-soft">
            <div className="flex items-baseline justify-between gap-4 py-3">
              <span className="font-bricolage text-[24px] font-bold uppercase leading-none tracking-[-0.02em]">Bricolage Grotesque</span>
              <span className="kicker shrink-0 text-[8.5px]">display — titles</span>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <span className="font-jetbrains text-[11px] uppercase tracking-[0.22em]">JetBrains Mono</span>
              <span className="kicker shrink-0 text-[8.5px]">kickers — labels</span>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <span className="font-jakarta text-[15px]">Plus Jakarta Sans</span>
              <span className="kicker shrink-0 text-[8.5px]">body — notes</span>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <span style={{ fontFamily: 'var(--next-inter-tight), sans-serif', fontWeight: 900 }} className="text-[24px] leading-none tracking-[-0.04em]">Inter Tight 900</span>
              <span className="kicker shrink-0 text-[8.5px]">wordmark only</span>
            </div>
          </div>

          {/* rules */}
          <p className="kicker mt-8 text-[9px]">House rules</p>
          <ul className="mt-3 space-y-1.5 text-[12.5px] text-body">
            <li>· Cream ink on colour, ink on paper — never the reverse.</li>
            <li>· The tune block is orange on paper; on a press band it wears the pressing's colour.</li>
            <li>· Square corners, double rules, no gradients, no shadows, no full stops.</li>
            <li>· Kickers are always uppercase mono with wide tracking.</li>
          </ul>

          {/* product line — merch ideas for Shopify */}
          <div className="rule-double mt-10" aria-hidden="true" />
          <p className="kicker mt-6 text-[9px]">Product line</p>
          <p className="mt-2 max-w-[60ch] text-[12.5px] leading-[1.7] text-body">
            Ideas for the Shopify shop — the annual is print-ready now, the rest are concepts waiting on demand.
          </p>

          {/* the annual */}
          {annualYear > 0 && (
            <a
              href={`/zine/${annualYear}`}
              target="_blank"
              rel="noopener noreferrer"
              className="card group mt-4 grid grid-cols-1 gap-5 p-5 transition-colors hover:border-ink sm:grid-cols-[minmax(0,150px)_1fr] sm:items-center"
            >
              <div className="aspect-[148/210] w-full overflow-hidden rounded-[3px] border border-line bg-frame">
                <div className="flex h-full flex-col p-3">
                  <span className="h-1.5 w-full" style={{ background: '#FF4F1F' }} />
                  <p className="kicker mt-2.5 text-[7px]">Friday Tune</p>
                  <p className="mt-0.5 font-bricolage text-[34px] font-bold leading-none tracking-[-0.04em]">{annualYear}</p>
                  <p className="kicker mt-auto text-[7px]">The annual</p>
                </div>
              </div>
              <div>
                <div className="flex items-baseline gap-3">
                  <p className="font-bricolage text-[19px] font-bold uppercase tracking-[-0.01em] group-hover:text-vermilion">The Annual {annualYear}</p>
                  <span className="kicker shrink-0 text-[8px] text-vermilion">print-ready</span>
                </div>
                <p className="mt-2.5 text-[12.5px] leading-[1.7] text-body">
                  Every pressing of the year, one A5 page each — tune, liner notes, artist, the record it came from.
                </p>
                <p className="kicker mt-3 text-[8.5px] text-muted">
                  A5 · {annualCount + 2} pages · open the print preview →
                </p>
              </div>
            </a>
          )}

          {/* concepts */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCT_IDEAS.map((p) => (
              <div key={p.name} className="card flex flex-col p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-bricolage text-[14px] font-bold uppercase leading-tight">{p.name}</p>
                  <span className="kicker shrink-0 text-[8px] text-faint">concept</span>
                </div>
                <p className="mt-2.5 flex-1 text-[12px] leading-[1.65] text-body">{p.line}</p>
                <p className="kicker mt-3 text-[8px] text-muted">{p.spec}</p>
              </div>
            ))}
          </div>
        </section>
        )}
      </main>

      {showToast && (
        <div className="card fixed right-4 top-20 z-20 px-4 py-3 text-[12.5px]">Pressed — it publishes automatically.</div>
      )}
    </div>
  )
}

function Swatch({ name, hex }: { name: string; hex: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      title="Copy hex"
      className="card flex items-center gap-2.5 p-2.5 text-left transition-colors hover:border-ink"
      onClick={async () => {
        try { await navigator.clipboard.writeText(hex) } catch { return }
        setCopied(true)
        setTimeout(() => setCopied(false), 1200)
      }}
    >
      <span className="h-8 w-8 shrink-0 rounded-[2px] border border-line" style={{ background: hex }} />
      <span className="min-w-0">
        <span className="block font-bricolage text-[12px] font-bold uppercase leading-tight">{name}</span>
        <span className="kicker text-[8.5px]">{copied ? 'copied' : hex}</span>
      </span>
    </button>
  )
}

function HealthCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="kicker text-[9px]">{label}</p>
      <p className="mt-2 font-bricolage text-[26px] font-bold leading-none">{value}</p>
      {sub && <p className="kicker mt-1.5 text-[8px] text-faint">{sub}</p>}
    </div>
  )
}

function TopList({ title, rows }: { title: string; rows?: { key: string; count: number }[] }) {
  return (
    <div className="card p-4">
      <p className="kicker text-[9px]">{title}</p>
      <ul className="mt-2.5 space-y-1.5">
        {(rows ?? []).length === 0 && <li className="text-[12px] text-faint">No signal yet.</li>}
        {(rows ?? []).map((r) => (
          <li key={r.key} className="flex items-baseline justify-between gap-3 text-[12px]">
            <span className="min-w-0 truncate text-body">{r.key}</span>
            <span className="kicker shrink-0 text-[8.5px] text-faint">{r.count}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function UpcomingList({ items }: { items: any[] }) {
  if (!items.length) return null
  return (
    <section className="card p-6">
      <h3 className="kicker text-[10px]">On the presses</h3>
      <ul className="mt-3 space-y-2">
        {items.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 border-b border-line-soft pb-2 text-[13px] last:border-0">
            <span className="min-w-0 truncate">
              <span className="font-medium">{r.title}</span>
              {r.artist ? <span className="ml-2 text-muted">· {r.artist}</span> : null}
            </span>
            <span className="kicker shrink-0 text-[8.5px]">
              {r.issue ? `FT-${String(r.issue).padStart(3, '0')} · ` : ''}
              {new Date(r.scheduledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ReleasesTable({ items, onChange }: { items: any[]; onChange: () => void }) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingLocal, setEditingLocal] = useState<string>("")
  const [editId, setEditId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  if (!items?.length) {
    return <div className="card p-6 text-[13px] text-muted">Nothing in the catalogue yet. Press your first single above.</div>
  }
  const byStatus = {
    PUBLISHED: items
      .filter((r) => r.status === 'PUBLISHED')
      .sort((a, b) => new Date(b.publishedAt ?? 0).getTime() - new Date(a.publishedAt ?? 0).getTime()),
    SCHEDULED: items
      .filter((r) => r.status === 'SCHEDULED')
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
    FAILED: items
      .filter((r) => r.status === 'FAILED')
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
  } as const

  const PER_PAGE = 20
  const sorted = [...byStatus.SCHEDULED, ...byStatus.PUBLISHED, ...byStatus.FAILED]
  const pages = Math.max(1, Math.ceil(sorted.length / PER_PAGE))
  const current = Math.min(page, pages)
  const slice = sorted.slice((current - 1) * PER_PAGE, current * PER_PAGE)

  return (
    <div className="card overflow-x-auto">
      <table className="min-w-full text-[13px]">
        <thead>
          <tr className="border-b border-line">
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Cat.</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Single</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Collection</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Status</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Scheduled</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Link</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Actions</th>
          </tr>
        </thead>
        <tbody>
          {slice.map((r) => (
            <Fragment key={r.id}>
            <tr className="border-b border-line-soft last:border-0">
              <td className="kicker px-4 py-3 text-[9px] text-faint">
                {r.issue ? `FT-${String(r.issue).padStart(3, '0')}` : '—'}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  {r.coverUrl ? (
                    <img src={r.coverUrl} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-[2px] border border-line object-cover" />
                  ) : (
                    <span className="h-9 w-9 shrink-0 rounded-[2px] border border-dashed border-line" />
                  )}
                  <div className="min-w-0">
                    <div className="max-w-[240px] truncate font-medium">{r.title}</div>
                    <div className="max-w-[240px] truncate text-xs text-muted">{r.artist}</div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3">
                {r.mood ? (
                  <span className="kicker inline-block rounded-full border border-line px-2 py-0.5 text-[8.5px]">{r.mood}</span>
                ) : (
                  <span className="kicker text-[8.5px] text-faint">—</span>
                )}
              </td>
              <td className="px-4 py-3"><span className="status-chip" data-s={r.status}>{r.status}</span></td>
              <td className="px-4 py-3 text-body">
                {editingId === r.id ? (
                  <input type="date" className="field !p-1.5 text-xs" value={editingLocal} onChange={(e) => setEditingLocal(e.target.value)} />
                ) : (
                  <span>{r.scheduledAt ? new Date(r.scheduledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
                )}
              </td>
              <td className="px-4 py-3">
                <a className="u-link" href={r.spotifyUrl} target="_blank" rel="noopener noreferrer">Spotify ↗</a>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1.5">
                  {editingId === r.id ? (
                    <>
                      <button
                        className="btn !px-2 !py-1 text-[8.5px]"
                        onClick={async () => {
                          if (!/^\d{4}-\d{2}-\d{2}$/.test(editingLocal)) return alert('Invalid date')
                          const [yy, mm, dd] = editingLocal.split('-').map(Number)
                          const local02 = new Date(yy, (mm || 1) - 1, dd || 1, 2, 0, 0)
                          const iso = local02.toISOString()
                          const res = await fetch(`/api/releases/${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scheduledAt: iso, status: 'SCHEDULED' }) })
                          if (!res.ok) return alert('Failed to update')
                          setEditingId(null)
                          onChange()
                        }}
                      >Save</button>
                      <button className="btn !px-2 !py-1 text-[8.5px]" onClick={() => setEditingId(null)}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn !px-2 !py-1 text-[8.5px]"
                        onClick={() => setEditId(editId === r.id ? null : r.id)}
                      >{editId === r.id ? 'Close' : 'Edit'}</button>
                      <button
                        className="btn !px-2 !py-1 text-[8.5px]"
                        onClick={() => {
                          const current = r.scheduledAt ? new Date(r.scheduledAt) : new Date()
                          const pad = (n: number) => String(n).padStart(2, '0')
                          const local = `${current.getFullYear()}-${pad(current.getMonth() + 1)}-${pad(current.getDate())}`
                          setEditingLocal(local)
                          setEditingId(r.id)
                        }}
                      >Edit date</button>
                    </>
                  )}
                  {r.status === 'FAILED' && (
                    <button
                      className="btn !px-2 !py-1 text-[8.5px]"
                      onClick={async () => {
                        const res = await fetch(`/api/releases/${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'SCHEDULED' }) })
                        if (!res.ok) return alert('Failed to retry')
                        onChange()
                      }}
                    >Retry</button>
                  )}
                  {r.status !== 'PUBLISHED' && (
                    <button
                      className="btn !px-2 !py-1 text-[8.5px]"
                      onClick={async () => {
                        const res = await fetch(`/api/releases/${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'PUBLISHED', publishedAt: new Date().toISOString() }) })
                        if (!res.ok) return alert('Failed to mark published')
                        onChange()
                      }}
                    >Mark live</button>
                  )}
                  <button
                    className="btn btn-danger !px-2 !py-1 text-[8.5px]"
                    onClick={async () => {
                      if (!confirm('Delete this release?')) return
                      const res = await fetch(`/api/releases/${r.id}`, { method: 'DELETE' })
                      if (!res.ok) return alert('Failed to delete')
                      onChange()
                    }}
                  >Delete</button>
                </div>
              </td>
            </tr>
            {editId === r.id && (
              <tr className="border-b border-line-soft last:border-0">
                <td colSpan={7} className="bg-card-2 px-4 py-5">
                  <EditPanel
                    r={r}
                    onClose={() => setEditId(null)}
                    onSaved={() => { setEditId(null); onChange() }}
                  />
                </td>
              </tr>
            )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-6 border-t border-line px-4 py-3">
          <span className="w-16 text-left">
            {current > 1 && (
              <button className="u-link" onClick={() => setPage(current - 1)}>← Prev</button>
            )}
          </span>
          <span className="kicker flex items-center gap-3 text-[10px]">
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) =>
              p === current ? (
                <span key={p} className="text-vermilion">{String(p).padStart(2, '0')}</span>
              ) : (
                <button
                  key={p}
                  className="text-faint transition-colors hover:text-ink"
                  onClick={() => setPage(p)}
                >
                  {String(p).padStart(2, '0')}
                </button>
              )
            )}
          </span>
          <span className="w-16 text-right">
            {current < pages && (
              <button className="u-link" onClick={() => setPage(current + 1)}>Next →</button>
            )}
          </span>
        </div>
      )}
    </div>
  )
}

function filterItems(items: any[], query: string, status: "ALL" | "SCHEDULED" | "PUBLISHED" | "FAILED") {
  const q = query.trim().toLowerCase()
  return items.filter((r) => {
    if (status !== 'ALL' && r.status !== status) return false
    if (!q) return true
    const hay = `${r.title} ${r.description ?? ''} ${r.spotifyUrl}`.toLowerCase()
    return hay.includes(q)
  })
}

function exportCSV(items: any[]) {
  const headers = ['Title','Artist','Description','Status','ScheduledAt','PublishedAt','SpotifyUrl']
  const rows = items.map((r) => [
    escapeCSV(r.title),
    escapeCSV(r.artist),
    escapeCSV(r.description ?? ''),
    r.status,
    r.scheduledAt ?? '',
    r.publishedAt ?? '',
    r.spotifyUrl ?? '',
  ])
  const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'fridaytune-catalogue.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function escapeCSV(s: string) {
  const v = String(s ?? '')
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

function EditPanel({ r, onClose, onSaved }: { r: any; onClose: () => void; onSaved: () => void }) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const d0 = r.scheduledAt ? new Date(r.scheduledAt) : new Date()
  const [f, setF] = useState({
    title: r.title ?? '',
    artist: r.artist ?? '',
    spotifyUrl: r.spotifyUrl ?? '',
    appleMusicUrl: r.appleMusicUrl ?? '',
    bandcampUrl: r.bandcampUrl ?? '',
    description: r.description ?? '',
    artistBio: r.artistBio ?? '',
    albumBio: r.albumBio ?? '',
    mood: r.mood ?? '',
    dek: r.dek ?? '',
    location: r.location ?? '',
    album: r.album ?? '',
    albumYear: r.albumYear ?? '',
    albumLabel: r.albumLabel ?? '',
    date: `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`,
  })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }))

  async function save() {
    setSaving(true)
    setMsg(null)
    const [yy, mm, dd] = f.date.split('-').map(Number)
    const iso = new Date(yy, (mm || 1) - 1, dd || 1, 2, 0, 0).toISOString()
    const nul = (v: string) => v.trim() || null
    try {
      const res = await fetch(`/api/releases/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: f.title.trim(),
          artist: f.artist.trim(),
          spotifyUrl: f.spotifyUrl.trim(),
          appleMusicUrl: nul(f.appleMusicUrl),
          bandcampUrl: nul(f.bandcampUrl),
          description: nul(f.description),
          artistBio: nul(f.artistBio),
          albumBio: nul(f.albumBio),
          mood: nul(f.mood),
          dek: nul(f.dek),
          location: nul(f.location),
          album: nul(f.album),
          albumYear: nul(f.albumYear),
          albumLabel: nul(f.albumLabel),
          scheduledAt: iso,
          status: r.status,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to save')
      onSaved()
    } catch (e: any) {
      setMsg(e.message)
    } finally {
      setSaving(false)
    }
  }

  const label = 'kicker mb-1.5 block text-[9px]'
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex items-baseline justify-between">
        <p className="kicker text-[9.5px]">
          Editing {r.issue ? `FT-${String(r.issue).padStart(3, '0')}` : 'pressing'}
        </p>
        <button className="u-link text-[10px]" onClick={onClose}>Close</button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>Title</label>
          <input className="field" value={f.title} onChange={set('title')} />
        </div>
        <div>
          <label className={label}>Artist</label>
          <input className="field" value={f.artist} onChange={set('artist')} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className={label}>Spotify URL</label>
          <input className="field" value={f.spotifyUrl} onChange={set('spotifyUrl')} />
        </div>
        <div>
          <label className={label}>Apple Music URL</label>
          <input className="field" value={f.appleMusicUrl} onChange={set('appleMusicUrl')} placeholder="—" />
        </div>
        <div>
          <label className={label}>Bandcamp URL</label>
          <input className="field" value={f.bandcampUrl} onChange={set('bandcampUrl')} placeholder="—" />
        </div>
      </div>
      <div>
        <label className={label}>Liner notes</label>
        <textarea className="field" value={f.description} onChange={set('description')} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>About the artist</label>
          <textarea className="field" style={{ minHeight: 84 }} value={f.artistBio} onChange={set('artistBio')} />
        </div>
        <div>
          <label className={label}>About the album</label>
          <textarea className="field" style={{ minHeight: 84 }} value={f.albumBio} onChange={set('albumBio')} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className={label}>Collection</label>
          <select className="field" value={f.mood} onChange={set('mood')}>
            <option value="">Unfiled</option>
            {SHELVES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Dek</label>
          <input className="field" value={f.dek} onChange={set('dek')} />
        </div>
        <div>
          <label className={label}>Recorded in</label>
          <input className="field" value={f.location} onChange={set('location')} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className={label}>Album</label>
          <input className="field" value={f.album} onChange={set('album')} />
        </div>
        <div>
          <label className={label}>Year</label>
          <input className="field" value={f.albumYear} onChange={set('albumYear')} placeholder="2007" />
        </div>
        <div>
          <label className={label}>Pressing date</label>
          <input type="date" className="field" value={f.date} onChange={set('date')} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className={label}>Label</label>
          <input className="field" value={f.albumLabel} onChange={set('albumLabel')} placeholder="Hyperdub" />
        </div>
      </div>
      <div className="flex items-center gap-4 pt-1">
        <button className="btn btn-primary" disabled={saving} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <button className="btn" onClick={onClose}>Cancel</button>
        {msg && <span className="text-[12.5px] text-vermilion">{msg}</span>}
      </div>
    </div>
  )
}
