import { prisma } from '@/lib/prisma'
import { toEmbedUrl } from '@/lib/spotify'
import ShareButtons from '@/components/ShareButtons'

export default async function PastTunesPage() {
  const cutoff = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000)
  const releases = await prisma.release.findMany({
    where: { status: 'PUBLISHED', publishedAt: { gte: cutoff } },
    orderBy: [{ publishedAt: 'desc' }],
  })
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
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="text-2xl font-semibold mb-2">Past Tunes</h1>
        <p className="text-sm text-zinc-500 mb-6">Previously published Friday tracks from the last 4 weeks.</p>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {releases.map((r: any) => {
            const embed = toEmbedUrl(r.spotifyUrl)
            return (
              <div key={r.id} className="rounded-xl border bg-white p-6 shadow-sm">
                {r.publishedAt && (
                  <p className="text-xs text-zinc-500 mb-3">{formatFridayDate(new Date(r.publishedAt))}</p>
                )}
                {embed ? (
                  <div className="aspect-video w-full overflow-hidden rounded-md">
                    <iframe
                      src={embed}
                      className="h-full w-full"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="aspect-video w-full overflow-hidden rounded-md bg-zinc-50" />
                )}
                <div className="mt-4">
                  <h2 className="text-base font-semibold">{r.title}</h2>
                  <p className="text-sm text-zinc-700">{r.artist}</p>
                  {r.description && <p className="text-sm text-zinc-600 mt-2">{r.description}</p>}
                  <div className="mt-3">
                    <ShareButtons url={r.spotifyUrl} title={`${r.title} — ${r.artist}`} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <section className="mt-12">
          <h2 className="text-lg font-semibold">FridayTune Playlist</h2>
          <p className="text-sm text-zinc-500">Follow the playlist to get new tunes every week.</p>
          {toEmbedUrl('https://open.spotify.com/playlist/6LEOCLuY9RHwaiPuAxXCm0?si=5e45b4e671424bd5') && (
            <div className="mt-4 overflow-hidden rounded-md">
              <iframe
                src={toEmbedUrl('https://open.spotify.com/playlist/6LEOCLuY9RHwaiPuAxXCm0?si=5e45b4e671424bd5') as string}
                width="100%"
                height="380"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

function formatFridayDate(d: Date) {
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'long' })
  const day = String(d.getDate()).padStart(2, '0')
  const month = d.toLocaleDateString('en-GB', { month: 'long' })
  const year = d.getFullYear()
  return `${weekday} ${day} of ${month}, ${year}`
}
