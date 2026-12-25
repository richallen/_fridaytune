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
      </main>
      <SiteFooter />
    </div>
  );
}
