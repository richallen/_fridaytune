import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import LogoMark from "@/components/LogoMark";

export default function SiteHeader() {
  return (
    <header className="mx-auto w-full max-w-[1160px] px-5 pt-7 sm:px-8 print:hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
        <Link href="/" className="text-ink transition-colors hover:text-vermilion">
          <LogoMark />
        </Link>
        <nav className="order-3 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:order-none sm:w-auto sm:flex-nowrap sm:flex-1 sm:justify-end sm:gap-4">
          <Link
            href="/archives"
            className="kicker whitespace-nowrap py-1.5 text-[9.5px] transition-colors hover:text-vermilion"
          >
            The archives
          </Link>
          <Link
            href="/collections"
            className="kicker whitespace-nowrap py-1.5 text-[9.5px] transition-colors hover:text-vermilion"
          >
            Collections
          </Link>
          <Link
            href="/submit"
            className="kicker whitespace-nowrap py-1.5 text-[9.5px] transition-colors hover:text-vermilion"
          >
            Suggest a tune
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-3 sm:ml-0 sm:gap-4">
          <a
            href="https://instagram.com/_fridaytune"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Friday Tune on Instagram"
            title="@_fridaytune"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-muted transition hover:border-vermilion hover:text-vermilion"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
            </svg>
          </a>
          <ThemeToggle />
        </div>
      </div>
      <div className="rule-double mt-5" aria-hidden="true" />
    </header>
  );
}
