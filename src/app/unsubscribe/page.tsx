import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Unsubscribe | Friday Tune" };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const done = params.done === "1";
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[560px] flex-col items-center px-5 pb-24 pt-16 text-center">
        <p className="kicker">{done ? "Off the list" : "Unsubscribe"}</p>
        <h1 className="mt-3 font-bricolage text-[30px] font-bold uppercase leading-[1.05] tracking-[-0.02em]">
          {done ? "You're unsubscribed." : "That link didn't work."}
        </h1>
        <p className="mt-4 text-[15px] leading-[1.8] text-muted">
          {done
            ? "No more Friday emails — the site stays exactly where it is if you change your mind."
            : "The unsubscribe link was missing or malformed — try the one at the foot of the email."}
        </p>
        <Link href="/" className="u-link mt-8">
          Back to this week's tune →
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
