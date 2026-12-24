import Link from "next/link";

/** Quiet mono genre tabs — filter the jukebox, not the page. */
export default function GenreTabs({
  genres,
  active,
  basePath = "/",
  currentParams,
}: {
  genres: string[];
  active: string | null;
  basePath?: string;
  currentParams?: Record<string, string | null>;
}) {
  if (!genres.length) return null;

  const href = (genre: string | null) => {
    const q = new URLSearchParams();
    if (genre) q.set("genre", genre);
    if (!genre && currentParams?.e) q.set("e", currentParams.e);
    const s = q.toString();
    return `${basePath}${s ? `?${s}` : ""}`;
  };

  return (
    <nav className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <Link href={href(null)} className="tab" data-active={!active}>
        All
      </Link>
      {genres.map((g) => (
        <Link
          key={g}
          href={href(g)}
          className="tab"
          data-active={active === g}
        >
          {g}
        </Link>
      ))}
    </nav>
  );
}
