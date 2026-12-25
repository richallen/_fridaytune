import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getEditions, PRESS_COLOURS, type Edition } from "@/lib/editions";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PrintButton from "@/components/PrintButton";

export const revalidate = 300;

type Params = { params: Promise<{ year: string }> };

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

async function yearItems(year: number) {
  const editions = await getEditions();
  return editions
    .filter((e) => new Date(e.date).getUTCFullYear() === year)
    .sort((a, b) => (a.issue ?? 0) - (b.issue ?? 0));
}

export async function generateStaticParams() {
  const editions = await getEditions();
  const years = [...new Set(editions.map((e) => new Date(e.date).getUTCFullYear()))];
  return years.map((y) => ({ year: String(y) }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year } = await params;
  return { title: `The Annual ${year} | Friday Tune` };
}

/** A leaf of the book — cream sheet, running head, folio in the foot. */
function Sheet({ folio, running, children }: { folio?: number; running?: string; children: ReactNode }) {
  return (
    <section className="zine-sheet">
      <div className="zine-inner flex h-full flex-col">
        <div className="flex items-baseline justify-between gap-4 border-b border-[rgba(19,19,17,0.14)] pb-2">
          <p className="kicker text-[7.5px]">{running ?? "Friday Tune · The Annual"}</p>
        </div>
        <div className="min-h-0 flex-1 pt-4">{children}</div>
        {folio != null && (
          <div className="flex items-baseline justify-between gap-4 border-t border-[rgba(19,19,17,0.14)] pt-2">
            <p className="kicker text-[7.5px] text-[#8a8477]">FT</p>
            <p className="kicker text-[7.5px] text-[#8a8477]">{String(folio).padStart(3, "0")}</p>
          </div>
        )}
      </div>
    </section>
  );
}

export default async function AnnualPage({ params }: Params) {
  const { year } = await params;
  if (!/^\d{4}$/.test(year)) notFound();
  const items = await yearItems(Number(year));
  if (!items.length) notFound();

  const byMonth = new Map<number, Edition[]>();
  for (const e of items) {
    const m = new Date(e.date).getUTCMonth();
    byMonth.set(m, [...(byMonth.get(m) ?? []), e]);
  }
  const months = [...byMonth.keys()].sort((a, b) => a - b);

  let folio = 0;
  const f = () => ++folio;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[760px] px-5 pb-16 pt-10">
        {/* screen-only toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="kicker text-[9.5px]">
            <Link href="/admin" className="transition-colors hover:text-ink">
              Press office
            </Link>
            {" · "}The annual {year}
          </p>
          <PrintButton />
        </div>
        <p className="kicker mt-2 text-[8.5px] text-faint print:hidden">
          A5 · case-bound preview · one leaf per sheet · set paper to A5 when printing
        </p>

        <div className="zine-doc mt-8 space-y-8 print:mt-0 print:space-y-0">
          {/* the clothbound cover — debossed cream type on near-black */}
          <section className="zine-sheet zine-cover">
            <div className="zine-inner relative flex h-full flex-col p-7">
              <div
                className="pointer-events-none absolute inset-3 border border-[rgba(243,239,231,0.22)]"
                aria-hidden="true"
              />
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <p className="kicker text-[8px] !text-[rgba(243,239,231,0.6)]">Worldwide pressings · weekly</p>
                <p className="mt-3 font-bricolage text-[58px] font-bold leading-[0.9] tracking-[-0.03em] text-[#f3efe7]">
                  FRIDAY
                  <br />
                  TUNE
                </p>
                <div className="mt-4 h-px w-14 bg-[rgba(243,239,231,0.35)]" />
                <p className="kicker mt-4 text-[9px] !text-[rgba(243,239,231,0.75)]">The annual</p>
                <p className="mt-1 font-bricolage text-[30px] font-bold tracking-[-0.02em] text-[#FF4F1F]">
                  {year}
                </p>
              </div>
              <p className="kicker text-center text-[7.5px] !text-[rgba(243,239,231,0.5)]">
                {items.length} pressings · one for every Friday
              </p>
            </div>
          </section>

          {/* title page */}
          <Sheet folio={f()} running={`The Annual ${year}`}>
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-bricolage text-[26px] font-bold uppercase tracking-[-0.02em]">
                The Annual {year}
              </p>
              <p className="kicker mt-3 text-[8.5px]">Songs of the year · a pressing a week</p>
              <p className="mt-8 text-[11.5px] leading-[1.8] text-[#45403a]">
                Friday Tune Press
                <br />
                {year}
              </p>
            </div>
          </Sheet>

          {/* the log — the year as an index, Lockdown-FM style */}
          <Sheet folio={f()} running={`Contents · ${year}`}>
            <p className="kicker text-[9px]">Contents — every pressing in order</p>
            <ul className="mt-4 columns-2 gap-5 [column-rule:1px_solid_rgba(19,19,17,0.12)]">
              {items.map((e) => (
                <li key={e.id} className="mb-1.5 break-inside-avoid text-[9.5px] leading-snug">
                  <span className="kicker text-[7.5px] text-[#625e56]">{e.catalogue}</span>{" "}
                  <span className="font-semibold">{e.title}</span>
                  <span className="text-[#625e56]"> — {e.artist}</span>
                </li>
              ))}
            </ul>
          </Sheet>

          {/* months, then the pressings inside each */}
          {months.map((m, mi) => (
            <div key={m} className="contents">
              {/* month divider — a full-bleed stock-colour plate */}
              {void f() /* consumes a folio — dividers print unnumbered */}
              <section
                className="zine-sheet zine-bleed"
                style={{ background: PRESS_COLOURS[m % PRESS_COLOURS.length], color: "#f3efe7" }}
              >
                <div className="zine-inner flex h-full flex-col">
                  <p className="kicker text-[7.5px] !text-[rgba(243,239,231,0.65)]">
                    {year} · part {String(mi + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-5 font-bricolage text-[56px] font-bold uppercase leading-[0.9] tracking-[-0.03em]">
                    {MONTH_NAMES[m]}
                  </p>
                  <p className="kicker mt-3 text-[8.5px] !text-[rgba(243,239,231,0.75)]">
                    {byMonth.get(m)!.length} {byMonth.get(m)!.length === 1 ? "pressing" : "pressings"}
                  </p>
                  <ul className="mt-7 space-y-2 border-t border-[rgba(243,239,231,0.3)] pt-4">
                    {byMonth.get(m)!.map((e) => (
                      <li key={e.id} className="flex items-baseline gap-3 text-[11px]">
                        <span className="kicker shrink-0 whitespace-nowrap text-[8px] !text-[rgba(243,239,231,0.6)]">{e.catalogue}</span>
                        <span className="min-w-0 truncate font-semibold">{e.title}</span>
                        <span className="min-w-0 flex-1 truncate text-right !text-[rgba(243,239,231,0.65)]">{e.artist}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="kicker mt-auto text-[8px] !text-[rgba(243,239,231,0.55)]">
                    {byMonth.get(m)![0].dateLabel} — {byMonth.get(m)![byMonth.get(m)!.length - 1].dateLabel}
                  </p>
                </div>
              </section>

              {/* one leaf per pressing */}
              {byMonth.get(m)!.map((e) => (
                <Sheet key={e.id} folio={f()} running={`${e.dateLabel} · ${e.catalogue}`}>
                  {/* the catalogue numeral bleeding off the leaf */}
                  {e.issue != null && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-8 -right-4 select-none font-bricolage text-[180px] font-bold leading-none tracking-[-0.05em] text-[rgba(19,19,17,0.055)]"
                    >
                      {String(e.issue).padStart(3, "0")}
                    </span>
                  )}
                  {/* vertical margin line */}
                  <p
                    aria-hidden="true"
                    className="kicker absolute right-[7px] top-5 text-[6.5px] tracking-[0.3em] text-[#8a8477] [writing-mode:vertical-rl]"
                  >
                    Friday Tune · {year}
                  </p>
                  <div className="flex h-full flex-col">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5" style={{ background: e.press }} />
                      <p className="kicker text-[8.5px]">
                        {e.catalogue}
                        {e.genre ? ` · ${e.genre}` : ""}
                      </p>
                    </div>

                    <div className="mt-4 text-center">
                      <h2 className="font-bricolage text-[24px] font-bold leading-[1.05] tracking-[-0.02em]">
                        {e.title}
                      </h2>
                      <p className="kicker mt-1.5 text-[9.5px]">{e.artist}</p>
                    </div>

                    {e.coverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={e.coverUrl}
                        alt={`${e.title} sleeve`}
                        className="mx-auto mt-4 aspect-square w-[56%] border border-[rgba(19,19,17,0.14)] object-cover"
                      />
                    )}

                    {e.dek && (
                      <p className="mt-3 font-bricolage text-[14px] font-medium leading-snug text-[#45403a]">
                        {e.dek}
                      </p>
                    )}
                    {e.notes && (
                      <p className="mt-2.5 text-[12px] leading-[1.75] text-[#45403a]">{e.notes}</p>
                    )}

                    <dl className="kicker mt-3.5 flex flex-wrap gap-x-3.5 gap-y-1 text-[8px] text-[#625e56]">
                      {e.durationLabel && <span>{e.durationLabel}</span>}
                      {e.bpm && <span>{e.bpm} BPM</span>}
                      {e.key && <span>{e.key}</span>}
                      {e.location && <span>Rec. {e.location}</span>}
                    </dl>

                    {(e.album || e.artistBio) && (
                      <div className="mt-auto border-t border-[rgba(19,19,17,0.14)] pt-3">
                        {e.album && (
                          <div className="mb-3">
                            <p className="kicker text-[8px]">The album</p>
                            <p className="mt-1 text-[12px] font-semibold">
                              {e.album}
                              {e.albumYear ? ` · ${e.albumYear}` : ""}
                              {e.albumLabel ? ` · ${e.albumLabel}` : ""}
                            </p>
                            {e.albumBio && (
                              <p className="mt-1 text-[11.5px] leading-[1.7] text-[#45403a]">
                                {e.albumBio}
                              </p>
                            )}
                          </div>
                        )}
                        {e.artistBio && (
                          <div>
                            <p className="kicker text-[8px]">The artist</p>
                            <p className="mt-1 text-[11.5px] leading-[1.7] text-[#45403a]">
                              {e.artistBio}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </Sheet>
              ))}
            </div>
          ))}

          {/* colophon */}
          <Sheet folio={f()} running="Colophon">
            <div className="flex h-full flex-col">
              <p className="kicker text-[9px]">Colophon</p>
              <p className="mt-5 max-w-[46ch] text-[12px] leading-[1.85] text-[#45403a]">
                The Annual {year} — every pressing from a year of Friday Tune,
                gathered month by month in the order it left the press. Typeset
                in Bricolage Grotesque, JetBrains Mono and Plus Jakarta Sans.
                One single, every Friday — first pressed {items[0]?.dateLabel}.
              </p>
              <p className="mt-auto font-bricolage text-[20px] font-bold uppercase tracking-[-0.02em]">
                Friday Tune<span className="text-[#FF4F1F]">.</span>
              </p>
            </div>
          </Sheet>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
