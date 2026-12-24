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
