"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toEmbedUrl } from '@/lib/spotify'
import LogoMark from '@/components/LogoMark'

const PLAYLIST_URL = 'https://open.spotify.com/playlist/6LEOCLuY9RHwaiPuAxXCm0?si=5e45b4e671424bd5'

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
  spotifyUrl?: string
  coverUrl?: string | null
  appleMusicUrl?: string | null
  bandcampUrl?: string | null
  previewUrl?: string | null
  durationSec?: number | null
}

export default function AdminPage() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [artist, setArtist] = useState("")
  const [spotifyUrl, setSpotifyUrl] = useState("")
  const [mood, setMood] = useState("")
  const [dek, setDek] = useState("")
  const [location, setLocation] = useState("")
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
  const [subs, setSubs] = useState<Submission[]>([])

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
    window.scrollTo({ top: 0, behavior: 'smooth' })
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

  useEffect(() => {
    loadUpcoming()
    void loadSubs()
    ;(async () => {
      try {
        const res = await fetch('/api/admin/health')
        if (res.ok) setHealth(await res.json())
      } catch {}
    })()
  }, [])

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
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, artist, description, spotifyUrl, scheduledAt,
          mood: mood || undefined,
          dek: dek || undefined,
          location: location || undefined,
          coverUrl: meta?.coverUrl ?? undefined,
          appleMusicUrl: meta?.appleMusicUrl ?? undefined,
          bandcampUrl: meta?.bandcampUrl ?? undefined,
          audioPreviewUrl: meta?.previewUrl ?? undefined,
          durationSec: meta?.durationSec ?? undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to schedule')
      setMessage(`Scheduled — FT-${String(data.release?.issue ?? '?').padStart(3, '0')} lands ${scheduledDate}`)
      setShowToast(true)
      setTitle("")
      setArtist("")
      setDescription("")
      setSpotifyUrl("")
      setMood("")
      setDek("")
      setLocation("")
      setMeta(null)
      setErrors({})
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
            <LogoMark size={14} />
          </Link>
          <div className="flex items-center gap-4">
            <span className="kicker text-[9.5px]">Press office</span>
            <a className="u-link" href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer">Playlist ↗</a>
          </div>
        </div>
        <div className="rule-double mt-5" aria-hidden="true" />
      </header>

      <main className="mx-auto w-full max-w-[1160px] px-5 pb-16 pt-10 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* form */}
          <section className="card p-6 sm:p-8">
            <h1 className="font-bricolage text-[22px] font-bold uppercase tracking-[-0.02em]">Press a single</h1>
            <p className="kicker mt-2 text-[9.5px]">Paste a link — the rest fills itself in</p>

            <form onSubmit={submit} className="mt-6 space-y-4">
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

              <div className="grid gap-4 sm:grid-cols-2">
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

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">Genre tag</label>
                  <input className="field" value={mood} onChange={(e) => setMood(e.target.value)} placeholder="Dub Techno" />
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
                <button disabled={loading} className="btn btn-primary">{loading ? 'Pressing…' : 'Press the single'}</button>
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
                  </p>
                ) : null}
              </div>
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

        {/* suggestion box */}
        <section className="mt-12">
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
                    <button className="btn btn-primary !px-3 !py-1.5 text-[10px]" onClick={() => void pressSubmission(s)}>
                      Press it
                    </button>
                    <button className="u-link text-[10px]" onClick={() => void dismissSubmission(s)}>
                      Dismiss
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* health */}
        <section className="mt-12">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bricolage text-[18px] font-bold uppercase tracking-[-0.02em]">Pressroom</h2>
            <span className="kicker text-[9px]">Stats & configuration</span>
          </div>
          <div className="rule-double mt-3" aria-hidden="true" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <HealthCard label="Scheduled" value={health?.counts?.scheduled ?? '—'} />
            <HealthCard label="Published" value={health?.counts?.published ?? '—'} />
            <HealthCard label="Failed" value={health?.counts?.failed ?? '—'} />
            <HealthCard label="Last 4 weeks" value={health?.counts?.last4Weeks ?? '—'} />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
          </div>
        </section>

        {/* catalogue */}
        <section className="mt-12">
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
      </main>

      {showToast && (
        <div className="card fixed right-4 top-20 z-20 px-4 py-3 text-[12.5px]">Pressed — it publishes automatically.</div>
      )}
    </div>
  )
}

function HealthCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-4">
      <p className="kicker text-[9px]">{label}</p>
      <p className="mt-2 font-bricolage text-[26px] font-bold leading-none">{value}</p>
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

  return (
    <div className="card overflow-x-auto">
      <table className="min-w-full text-[13px]">
        <thead>
          <tr className="border-b border-line">
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Cat.</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Title</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Artist</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Status</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Scheduled</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Link</th>
            <th className="kicker px-4 py-3 text-left text-[9px] font-normal">Actions</th>
          </tr>
        </thead>
        <tbody>
          {[...byStatus.SCHEDULED, ...byStatus.PUBLISHED, ...byStatus.FAILED].map((r) => (
            <tr key={r.id} className="border-b border-line-soft last:border-0">
              <td className="kicker px-4 py-3 text-[9px] text-faint">
                {r.issue ? `FT-${String(r.issue).padStart(3, '0')}` : '—'}
              </td>
              <td className="px-4 py-3">
                <div className="max-w-[220px] truncate font-medium">{r.title}</div>
                {r.description && <div className="max-w-[220px] truncate text-xs text-muted">{r.description}</div>}
              </td>
              <td className="px-4 py-3"><div className="max-w-[160px] truncate text-body">{r.artist}</div></td>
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
          ))}
        </tbody>
      </table>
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
