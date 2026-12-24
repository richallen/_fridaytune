import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import LogoMark from "@/components/LogoMark";

export default function SiteHeader() {
  return (
    <header className="mx-auto w-full max-w-[1160px] px-5 pt-7 sm:px-8">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="text-ink transition-colors hover:text-vermilion">
          <LogoMark size={14} />
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/archives"
            className="kicker text-[9.5px] transition-colors hover:text-vermilion"
          >
            The archives
          </Link>
          <Link
            href="/collections"
            className="kicker text-[9.5px] transition-colors hover:text-vermilion"
          >
            Collections
          </Link>
          <Link
            href="/submit"
            className="kicker text-[9.5px] transition-colors hover:text-vermilion"
          >
            Suggest a tune
          </Link>
          <ThemeToggle />
        </div>
      </div>
      <div className="rule-double mt-5" aria-hidden="true" />
    </header>
  );
}
