"use client"

import { useEffect, useState } from 'react'
import { toEmbedUrl } from '@/lib/spotify'

export default function AdminPage() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [artist, setArtist] = useState("")
  const [spotifyUrl, setSpotifyUrl] = useState("")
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
    // date like YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const [y, m, d] = value.split('-').map(Number)
    const dt = new Date(y, (m || 1) - 1, d || 1)
    return dt.getFullYear() === y && dt.getMonth() === (m - 1) && dt.getDate() === d
  }

  async function maybeAutoFillTitle(url: string) {
    if (!isValidSpotifyTrackUrl(url)) return
    try {
      const res = await fetch(`/api/spotify/oembed?url=${encodeURIComponent(url)}`)
      if (!res.ok) return
      const data = await res.json()
      if (data?.title && !title) setTitle(data.title)
      if (!artist) {
        if (data?.author_name) setArtist(data.author_name)
        else if (data?.derived_author) setArtist(data.derived_author)
      }
      // Fallback to Web API if either field still missing and credentials are configured
      if ((!artist || !title) && typeof window !== 'undefined') {
        try {
          const res2 = await fetch(`/api/spotify/track?url=${encodeURIComponent(url)}`)
          if (res2.ok) {
            const d2 = await res2.json()
            if (d2?.title && !title) setTitle(d2.title)
            if (d2?.artist && !artist) setArtist(d2.artist)
          }
        } catch {}
      }
    } catch {}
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

  useEffect(() => {
    loadUpcoming()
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
    // Compose local 02:00 time from selected date, then convert to ISO UTC
    const [yy, mm, dd] = scheduledDate.split('-').map(Number)
    const local02 = new Date(yy, (mm || 1) - 1, dd || 1, 2, 0, 0)
    const scheduledAt = local02.toISOString()
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, artist, description, spotifyUrl, scheduledAt }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to schedule')
      setMessage('Scheduled successfully')
      setShowToast(true)
      setTitle("")
      setArtist("")
      setDescription("")
      setSpotifyUrl("")
      // keep selected date; no reset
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
    <div className="min-h-screen bg-gradient-to-b from-white to-zinc-50 text-zinc-900">
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <a className="text-lg font-semibold hover:opacity-80" href="/">FridayTune</a>
          <nav className="flex items-center gap-4 text-sm">
            <a className="hover:underline" href="/past-tunes">Past Tunes</a>
            <a
              className="flex items-center gap-2 rounded-full bg-black px-4 py-2 text-white hover:opacity-90"
              href="https://open.spotify.com/playlist/6LEOCLuY9RHwaiPuAxXCm0?si=5e45b4e671424bd5"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
                <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.4 14.59a.75.75 0 0 1-1.04.26c-2.86-1.75-6.46-2.15-10.71-1.19a.75.75 0 1 1-.33-1.46c4.6-1.06 8.6-.6 11.77 1.31.36.22.47.7.26 1.08zm1.49-3.08a.9.9 0 0 1-1.24.31c-3.27-2-8.25-2.6-12.11-1.43a.9.9 0 1 1-.52-1.73c4.35-1.31 9.77-.65 13.4 1.56.43.26.57.82.28 1.29zm.13-3.17a1.05 1.05 0 0 1-1.44.36c-3.74-2.23-10.01-2.43-13.59-1.34a1.05 1.05 0 1 1-.6-2.02c4.07-1.21 11.01-.97 15.29 1.57.49.29.66.93.34 1.43z"/>
              </svg>
              Playlist
            </a>
          </nav>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-xl border bg-white p-6 shadow-sm">
              <h1 className="text-xl font-semibold">Schedule a Track</h1>
              <p className="text-sm text-zinc-500 mb-6 mt-1">Add a Spotify track link and schedule a Friday release.</p>
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <input className="w-full rounded border p-2" value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Artist</label>
                  <input className="w-full rounded border p-2" value={artist} onChange={(e) => setArtist(e.target.value)} required />
                  {errors.artist && <p className="mt-1 text-xs text-red-600">{errors.artist}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea className="w-full rounded border p-2" value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Spotify Track URL</label>
                  <input
                    className="w-full rounded border p-2"
                    value={spotifyUrl}
                    onChange={async (e) => {
                      const v = e.target.value
                      setSpotifyUrl(v)
                      await maybeAutoFillTitle(v)
                    }}
                    onBlur={async (e) => {
                      const v = e.target.value
                      if (v) await maybeAutoFillTitle(v)
                    }}
                    placeholder="https://open.spotify.com/track/..."
                    required
                  />
                  {errors.spotifyUrl && <p className="mt-1 text-xs text-red-600">{errors.spotifyUrl}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Scheduled Date</label>
                  <input
                    type="date"
                    className="w-full rounded border p-2"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    required
                  />
                  <p className="mt-1 text-xs text-zinc-500">Publishes at 02:00 local time (converted to UTC).</p>
                  {errors.scheduledAt && <p className="mt-1 text-xs text-red-600">{errors.scheduledAt}</p>}
                </div>
                <button disabled={loading} className="rounded bg-black text-white px-4 py-2 disabled:opacity-50">{loading ? 'Scheduling...' : 'Schedule'}</button>
              </form>
              {message && <p className="mt-4 text-sm">{message}</p>}
              <div className="mt-6 text-sm">
                <a className="text-blue-600 underline" href="/past-tunes">View past tunes</a>
              </div>
            </div>
            <div className="rounded-xl border bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold">Preview</h2>
              <p className="text-sm text-zinc-500 mt-1">A live preview of your Spotify track link.</p>
              {toEmbedUrl(spotifyUrl) ? (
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
              ) : (
                <div className="mt-4 rounded-md border bg-zinc-50 p-6 text-sm text-zinc-500">Enter a valid Spotify track URL to see the embed preview.</div>
              )}
              <div className="mt-4 text-sm">
                <div className="text-zinc-900">{title || 'Untitled'}</div>
                {artist && <div className="text-zinc-600">{artist}</div>}
              </div>
              <div className="mt-6">
                <div className="h-3 w-2/3 rounded bg-zinc-200" />
                <div className="mt-2 h-3 w-1/2 rounded bg-zinc-200" />
              </div>
              <UpcomingList items={upcoming} />
            </div>
          </div>
        </section>
      </main>
      <section className="border-t bg-white">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-base font-semibold">Health</h2>
          <p className="text-sm text-zinc-500 mb-4">Stats and configuration.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <HealthCard label="Scheduled" value={health?.counts?.scheduled ?? '-'} />
            <HealthCard label="Published" value={health?.counts?.published ?? '-'} />
            <HealthCard label="Failed" value={health?.counts?.failed ?? '-'} />
            <HealthCard label="Last 4 weeks" value={health?.counts?.last4Weeks ?? '-'} />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded border p-4">
              <div className="text-sm font-medium">Last published at</div>
              <div className="text-sm text-zinc-600 mt-1">{health?.lastPublishedAt ? new Date(health.lastPublishedAt).toLocaleString() : '-'}</div>
            </div>
            <div className="rounded border p-4">
              <div className="text-sm font-medium">Spotify config</div>
              <ul className="mt-1 text-sm text-zinc-600 space-y-1">
                <li>Client ID: {health?.env?.hasClientId ? 'set' : 'missing'}</li>
                <li>Client Secret: {health?.env?.hasClientSecret ? 'set' : 'missing'}</li>
                <li>Access Token: {health?.env?.hasAccessToken ? 'set' : 'missing'}</li>
                <li>Refresh Token: {health?.env?.hasRefreshToken ? 'set' : 'missing'}</li>
                <li>Playlist ID: {health?.env?.playlistId || 'missing'}</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
      <section className="border-t bg-white">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-base font-semibold">All Tracks</h2>
          <p className="text-sm text-zinc-500 mb-4">Released and upcoming tracks.</p>
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <input
                className="w-64 rounded border p-2 text-sm"
                placeholder="Search title/description/link"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                className="rounded border p-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
              >
                <option value="ALL">All</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="PUBLISHED">Published</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="rounded border px-3 py-2 text-sm hover:bg-zinc-50"
                onClick={() => exportCSV(filterItems(releasesAll, query, statusFilter))}
              >Export CSV</button>
            </div>
          </div>
          <ReleasesTable items={filterItems(releasesAll, query, statusFilter)} onChange={loadUpcoming} />
        </div>
      </section>
      {showToast && (
        <div className="fixed right-4 top-20 z-20 rounded-md border bg-white px-4 py-3 text-sm shadow">Scheduled! It will publish automatically.</div>
      )}
    </div>
  )
}

function HealthCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border p-4">
      <div className="text-sm text-zinc-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-zinc-900">{value}</div>
    </div>
  )
}

function UpcomingList({ items }: { items: any[] }) {
  if (!items.length) return null
  return (
    <div className="mt-8">
      <h3 className="text-sm font-semibold">Upcoming</h3>
      <ul className="mt-2 space-y-2 text-sm">
        {items.map((r) => (
          <li key={r.id} className="flex items-center justify-between rounded border p-2">
            <span className="truncate pr-3">
              <span className="font-medium">{r.title}</span>
              {r.artist ? <span className="ml-2 text-zinc-600">• {r.artist}</span> : null}
            </span>
            <span className="text-xs text-zinc-500">{new Date(r.scheduledAt).toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ReleasesTable({ items, onChange }: { items: any[]; onChange: () => void }) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingLocal, setEditingLocal] = useState<string>("")
  if (!items?.length) {
    return <div className="rounded border p-4 text-sm text-zinc-500">No tracks yet. Schedule your first release.</div>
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
    <div className="overflow-x-auto rounded-lg border">
      <table className="min-w-full text-sm">
        <thead className="bg-zinc-50 text-zinc-600">
          <tr>
            <th className="px-4 py-3 text-left font-medium">Title</th>
            <th className="px-4 py-3 text-left font-medium">Artist</th>
            <th className="px-4 py-3 text-left font-medium">Status</th>
            <th className="px-4 py-3 text-left font-medium">Scheduled</th>
            <th className="px-4 py-3 text-left font-medium">Published</th>
            <th className="px-4 py-3 text-left font-medium">Link</th>
            <th className="px-4 py-3 text-left font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {[...byStatus.SCHEDULED, ...byStatus.PUBLISHED, ...byStatus.FAILED].map((r) => (
            <tr key={r.id} className="border-t">
              <td className="px-4 py-3">
                <div className="max-w-xs truncate font-medium">{r.title}</div>
                {r.description && (
                  <div className="max-w-xs truncate text-xs text-zinc-500">{r.description}</div>
                )}
              </td>
              <td className="px-4 py-3 text-zinc-800">
                <div className="max-w-xs truncate">{r.artist}</div>
              </td>
              <td className="px-4 py-3">
                {(() => {
                  const label = r.status as 'PUBLISHED' | 'FAILED' | 'SCHEDULED'
                  const cls = label === 'PUBLISHED'
                    ? 'bg-green-100 text-green-800'
                    : label === 'FAILED'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-zinc-100 text-zinc-800'
                  return <span className={`rounded px-2 py-1 text-xs ${cls}`}>{label}</span>
                })()}
              </td>
              <td className="px-4 py-3 text-zinc-600">
                {editingId === r.id ? (
                  <input
                    type="date"
                    className="rounded border p-1 text-sm"
                    value={editingLocal}
                    onChange={(e) => setEditingLocal(e.target.value)}
                  />
                ) : (
                  <span>{r.scheduledAt ? new Date(r.scheduledAt).toLocaleString() : '-'}</span>
                )}
              </td>
              <td className="px-4 py-3 text-zinc-600">
                {r.publishedAt ? new Date(r.publishedAt).toLocaleString() : '-'}
              </td>
              <td className="px-4 py-3">
                <a
                  className="text-green-700 underline"
                  href={r.spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Spotify
                </a>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  {editingId === r.id ? (
                    <>
                      <button
                        className="rounded border px-2 py-1 hover:bg-zinc-50"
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
                      <button
                        className="rounded border px-2 py-1 hover:bg-zinc-50"
                        onClick={() => setEditingId(null)}
                      >Cancel</button>
                    </>
                  ) : (
                    <button
                      className="rounded border px-2 py-1 hover:bg-zinc-50"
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
                      className="rounded border px-2 py-1 hover:bg-zinc-50"
                      onClick={async () => {
                        const res = await fetch(`/api/releases/${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'SCHEDULED' }) })
                        if (!res.ok) return alert('Failed to retry')
                        onChange()
                      }}
                    >Retry</button>
                  )}
                  {r.status !== 'PUBLISHED' && (
                    <button
                      className="rounded border px-2 py-1 hover:bg-zinc-50"
                      onClick={async () => {
                        const res = await fetch(`/api/releases/${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'PUBLISHED', publishedAt: new Date().toISOString() }) })
                        if (!res.ok) return alert('Failed to mark published')
                        onChange()
                      }}
                    >Mark published</button>
                  )}
                  {r.status !== 'FAILED' && (
                    <button
                      className="rounded border px-2 py-1 hover:bg-zinc-50"
                      onClick={async () => {
                        const res = await fetch(`/api/releases/${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'FAILED' }) })
                        if (!res.ok) return alert('Failed to mark failed')
                        onChange()
                      }}
                    >Mark failed</button>
                  )}
                  <button
                    className="rounded border px-2 py-1 text-red-700 hover:bg-red-50"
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
    escapeCSV(r.artist ?? ''),
    escapeCSV(r.description ?? ''),
    r.status,
    r.scheduledAt ? new Date(r.scheduledAt).toISOString() : '',
    r.publishedAt ? new Date(r.publishedAt).toISOString() : '',
    r.spotifyUrl,
  ])
  const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'fridaytune_releases.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function escapeCSV(val: string) {
  if (val.includes('"') || val.includes(',') || val.includes('\n')) {
    return '"' + val.replace(/"/g, '""') + '"'
  }
  return val
}
