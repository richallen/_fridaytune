function SpotifyGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.4 14.59a.75.75 0 0 1-1.04.26c-2.86-1.75-6.46-2.15-10.71-1.19a.75.75 0 1 1-.33-1.46c4.6-1.06 8.6-.6 11.77 1.31.36.22.47.7.26 1.08zm1.49-3.08a.9.9 0 0 1-1.24.31c-3.27-2-8.25-2.6-12.11-1.43a.9.9 0 1 1-.52-1.73c4.35-1.31 9.77-.65 13.4 1.56.43.26.57.82.28 1.29zm.13-3.17a1.05 1.05 0 0 1-1.44.36c-3.74-2.23-10.01-2.43-13.59-1.34a1.05 1.05 0 1 1-.6-2.02c4.07-1.21 11.01-.97 15.29 1.57.49.29.66.93.34 1.43z"
      />
    </svg>
  );
}

function AppleGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.73c.87-1.36 2.42-2.21 4.1-2.24 1.28-.02 2.49.86 3.27.86.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"
      />
    </svg>
  );
}

function BandcampGlyph() {
  return (
    <svg width="13" height="12" viewBox="0 0 24 18" aria-hidden="true">
      <path fill="currentColor" d="M0 18h13.7L24 0H10.3L0 18z" />
    </svg>
  );
}

export default function StreamLinks({
  spotifyUrl,
  appleMusicUrl,
  bandcampUrl,
}: {
  spotifyUrl: string | null;
  appleMusicUrl: string | null;
  bandcampUrl: string | null;
}) {
  const links = [
    { url: spotifyUrl, label: "Spotify", glyph: <SpotifyGlyph /> },
    { url: appleMusicUrl, label: "Apple Music", glyph: <AppleGlyph /> },
    { url: bandcampUrl, label: "Bandcamp", glyph: <BandcampGlyph /> },
  ].filter((l) => l.url);

  if (!links.length) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.url!}
          target="_blank"
          rel="noopener noreferrer"
          className="u-link inline-flex items-center gap-2"
        >
          {l.glyph}
          {l.label} ↗
        </a>
      ))}
    </div>
  );
}
