import { prisma } from '@/lib/prisma'
import { toEmbedUrl } from '@/lib/spotify'
import ShareButtons from '@/components/ShareButtons'
import FridayBanner from '@/components/FridayBanner'

export default async function Home() {
  // Fetch latest published release only
  const latest = await prisma.release.findFirst({
    where: { status: 'PUBLISHED' },
    orderBy: { publishedAt: 'desc' },
  })
  const latestForBanner = latest
    ? {
        title: latest.title,
        status: latest.status,
        spotifyUrl: latest.spotifyUrl,
        scheduledAt: latest.scheduledAt?.toISOString?.() ?? null,
        publishedAt: latest.publishedAt?.toISOString?.() ?? null,
      }
    : null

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
      <FridayBanner latest={latestForBanner} />
      <main>
        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">A new song, every Friday.</h1>
              <p className="mt-4 text-lg text-zinc-600">Hand curated tunes every Friday.</p>
              <div className="mt-8 flex gap-3">
                <a href="/past-tunes" className="rounded-md bg-black px-5 py-3 text-sm font-medium text-white hover:opacity-90">View Past Tunes</a>
                <a href="https://open.spotify.com/playlist/6LEOCLuY9RHwaiPuAxXCm0?si=5e45b4e671424bd5" target="_blank" rel="noopener noreferrer" className="rounded-md border px-5 py-3 text-sm font-medium hover:bg-zinc-100">Follow playlist</a>
              </div>
              <div className="mt-6 text-xs text-zinc-500">A new song, every Fridays at 02:00UTC.</div>
            </div>
            <div className="rounded-xl border bg-white p-6 shadow-sm">
              {(() => {
                if (!latest) {
                  return (
                    <>
                      <div className="aspect-video w-full overflow-hidden rounded-md bg-zinc-50" />
                      <div className="mt-4 space-y-2">
                        <div className="h-4 w-2/3 rounded bg-zinc-200" />
                        <div className="h-3 w-1/2 rounded bg-zinc-200" />
                        <div className="h-3 w-1/3 rounded bg-zinc-200" />
                      </div>
                    </>
                  )
                }
                const embed = toEmbedUrl(latest.spotifyUrl)
                return (
                  <>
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
                    <div className="mt-3">
                      <ShareButtons url={latest.spotifyUrl} title={`${latest.title}`} />
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
        </section>
        {await LatestRelease()}
      </main>
      <footer className="border-t bg-white">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-zinc-500">© {new Date().getFullYear()} FridayTune</div>
      </footer>
    </div>
  )
}

async function LatestRelease() {
  // Prefer latest published, otherwise newest scheduled
  const latestPublished = await prisma.release.findFirst({
    where: { status: 'PUBLISHED' },
    orderBy: { publishedAt: 'desc' },
  })
  const latest = latestPublished ?? (await prisma.release.findFirst({ orderBy: { scheduledAt: 'desc' } }))
  if (!latest) return null
  const embed = toEmbedUrl(latest.spotifyUrl)
  return (
    <section className="border-t bg-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-xl font-semibold">Last week's tune</h2>
        <p className="mt-1 text-sm text-zinc-500">{latest.status === 'PUBLISHED' ? 'Now available' : 'Scheduled'} • {latest.title}</p>
        {latest.artist && <p className="text-sm text-zinc-700">{latest.artist}</p>}
        {embed && (
          <div className="mt-4 overflow-hidden rounded-md">
            <iframe
              src={embed}
              width="100%"
              height="152"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        )}
        <div className="mt-3">
          <ShareButtons url={latest.spotifyUrl} title={`${latest.title}${latest.artist ? ' — ' + latest.artist : ''}`} />
        </div>
      </div>
    </section>
  )
}
