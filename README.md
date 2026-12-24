# Friday Tunes.

One track, every Friday — the nocturnal sister publication of
[Sunday Dispatch.](https://sundaydispatch.co.uk)

Next.js 16 (App Router) + Tailwind v4 + Prisma/SQLite. Full tracks play via
outbound streaming links (Spotify, Apple Music, Bandcamp); a 30s preview plays
in place when an edition provides `audioPreviewUrl`.

## Publishing a Friday edition

Each edition is a single `Release` record:

| field | notes |
| --- | --- |
| `title`, `artist`, `description` | notes are written in the editorial voice |
| `issue`, `mood`, `bpm`, `musicalKey`, `durationSec`, `location`, `dek` | shown as `#042`, mood pill, spec line, sleeve-panel header |
| `spotifyUrl` | required — drives the existing admin/oEmbed flow |
| `appleMusicUrl`, `bandcampUrl`, `coverUrl`, `audioPreviewUrl` | optional |
| `scheduledAt` | Thursday pre-staging: schedule the record ahead of Friday |
| `status`, `publishedAt` | `SCHEDULED` → `PUBLISHED` by the cron |

The `/api/cron/publish` endpoint flips due records to `PUBLISHED` every Friday
(`vercel.json`: `0 12 * * 5`). The homepage is ISR (`revalidate = 300`), so a
new record is the whole deploy — no rebuild needed.

`/admin` schedules records; `scripts/seed-editions.mjs` backfills a full
archive with real artwork, Apple Music links and previews via the Spotify and
iTunes APIs.

## Develop

```bash
npx prisma db push   # ensure the sqlite schema is current
node scripts/seed-editions.mjs
npm run dev
```
