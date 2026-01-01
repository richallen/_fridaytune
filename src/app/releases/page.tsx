import { prisma } from '@/lib/prisma'
import { toEmbedUrl } from '@/lib/spotify'

export default async function ReleasesPage() {
  const releases = await prisma.release.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: [{ publishedAt: 'desc' }],
  })
  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold mb-4">FridayTune Releases</h1>
      <p className="text-sm text-gray-500 mb-6">Published releases.</p>
      <ul className="space-y-4">
        {releases.map((r: any) => (
          <li key={r.id} className="rounded border p-4">
            <div>
              <h2 className="text-lg font-medium">{r.title}</h2>
              <p className="text-sm text-gray-700">{r.artist}</p>
              {r.description && <p className="text-sm text-gray-600 mt-1">{r.description}</p>}
              {r.publishedAt && <p className="text-xs text-gray-500 mt-2">Published: {new Date(r.publishedAt).toUTCString()}</p>}
            </div>
            <div className="mt-3">
              <a className="text-green-700 underline text-sm" href={r.spotifyUrl} target="_blank" rel="noopener noreferrer">Open on Spotify</a>
              {toEmbedUrl(r.spotifyUrl) && (
                <div className="mt-3 overflow-hidden rounded-md">
                  <iframe
                    src={toEmbedUrl(r.spotifyUrl) as string}
                    width="100%"
                    height="152"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
