import Link from "next/link";
import { getEditions, SHELVES, shelfSlug } from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const revalidate = 300;

export const metadata = {
  title: "Collections — Friday Tune",
  description: "Collections of Friday tunes",
};

export default async function CollectionsPage() {
  const editions = await getEditions();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[880px] px-5 pb-16 pt-10 sm:px-8">
        <p className="kicker text-center text-[9.5px]">Collections</p>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SHELVES.map((shelf) => {
            const items = editions.filter((e) => e.genre === shelf);
            return (
              <Link
                key={shelf}
                href={`/collections/${shelfSlug(shelf)}`}
                className="card group p-5 transition-colors hover:border-ink"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-bricolage text-[19px] font-bold uppercase leading-none tracking-[-0.02em]">
                    {shelf}
                  </h2>
                  <span className="kicker shrink-0 text-[9px]">
                    {items.length} {items.length === 1 ? "single" : "singles"}
                  </span>
                </div>

                {items.length ? (
                  <div className="mt-4 flex items-center">
                    {items.slice(0, 5).map((e, i) => (
                      <span
                        key={e.id}
                        aria-hidden="true"
                        className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[2px] border border-line bg-frame"
                        style={{ marginLeft: i === 0 ? 0 : -14, zIndex: i }}
                      >
                        {e.coverUrl ? (
                          <img src={e.coverUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="block h-full w-full" style={{ background: e.press }} />
                        )}
                      </span>
                    ))}
                    {items.length > 5 && (
                      <span className="kicker ml-3 text-[8.5px]">+{items.length - 5}</span>
                    )}
                  </div>
                ) : (
                  <p className="kicker mt-4 text-[9px] text-faint">Nothing filed yet</p>
                )}
              </Link>
            );
          })}
        </div>

        {/* songs of the year */}
        {(() => {
          const years = [...new Set(editions.map((e) => new Date(e.date).getUTCFullYear()))].sort((a, b) => b - a);
          if (!years.length) return null;
          return (
            <>
              <p className="kicker mt-14 text-center text-[9.5px]">Songs of the year</p>
              <div className="mt-6 grid grid-cols-1 gap-4">
                {years.map((y) => {
                  const items = editions.filter((e) => new Date(e.date).getUTCFullYear() === y);
                  return (
                    <div key={y}>
                    <Link
                      href={`/collections/${y}`}
                      className="card group flex items-center gap-5 overflow-hidden p-5 transition-colors hover:border-ink"
                    >
                      <span className="font-bricolage text-[46px] font-bold leading-none tracking-[-0.04em] transition-colors group-hover:text-vermilion sm:text-[58px]">
                        {y}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="kicker block text-[9px]">
                          {items.length} {items.length === 1 ? "single" : "singles"}
                        </span>
                        <span className="mt-2.5 flex items-center">
                          {items.slice(0, 6).map((e, i) => (
                            <span
                              key={e.id}
                              aria-hidden="true"
                              className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[2px] border border-line bg-frame"
                              style={{ marginLeft: i === 0 ? 0 : -12, zIndex: i }}
                            >
                              {e.coverUrl ? (
                                <img src={e.coverUrl} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <span className="block h-full w-full" style={{ background: e.press }} />
                              )}
                            </span>
                          ))}
                          {items.length > 6 && (
                            <span className="kicker ml-3 text-[8.5px]">+{items.length - 6}</span>
                          )}
                        </span>
                      </span>
                      <svg width="9" height="14" viewBox="0 0 8 12" aria-hidden="true" className="shrink-0 text-faint transition group-hover:text-vermilion">
                        <path d="M1 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </Link>
                    <p className="mt-2 text-right">
                      <Link href={`/zine/${y}`} className="kicker text-[8.5px] transition-colors hover:text-vermilion">
                        The annual {y} — print edition →
                      </Link>
                    </p>
                    </div>
                  );
                })}
              </div>
            </>
          );
        })()}
      </main>
      <SiteFooter />
    </div>
  );
}
