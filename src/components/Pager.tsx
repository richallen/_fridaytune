import Link from "next/link";

/** Numbered page links — 01 · 02 · 03 — flanked by newer/older.
 *  Renders nothing for a single page. */
export default function Pager({
  page,
  total,
  perPage = 24,
  basePath = "/",
}: {
  page: number;
  total: number;
  perPage?: number;
  basePath?: string;
}) {
  const pages = Math.ceil(total / perPage);
  if (pages <= 1) return null;
  const href = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`);

  return (
    <nav className="mt-8 flex items-center justify-center gap-6">
      <span className="w-16 text-left">
        {page > 1 && (
          <Link href={href(page - 1)} className="u-link">
            ← Newer
          </Link>
        )}
      </span>
      <span className="kicker flex items-center gap-3 text-[10px]">
        {Array.from({ length: pages }, (_, i) => i + 1).map((p) =>
          p === page ? (
            <span key={p} className="text-vermilion">
              {String(p).padStart(2, "0")}
            </span>
          ) : (
            <Link
              key={p}
              href={href(p)}
              className="text-faint transition-colors hover:text-ink"
            >
              {String(p).padStart(2, "0")}
            </Link>
          )
        )}
      </span>
      <span className="w-16 text-right">
        {page < pages && (
          <Link href={href(page + 1)} className="u-link">
            Older →
          </Link>
        )}
      </span>
    </nav>
  );
}
