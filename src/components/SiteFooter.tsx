import SubscribeForm from "@/components/SubscribeForm";

export default function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[1160px] px-5 pb-10 sm:px-8 print:hidden">
      <div className="mx-auto mt-14 flex max-w-[560px] flex-col items-center gap-3 text-center">
        <p className="kicker">The tune by email</p>
        <p className="text-[14px] leading-[1.7] text-muted">
          One single in your inbox every Friday morning — the track, the liner
          notes, nothing else.
        </p>
        <SubscribeForm />
      </div>
      <div className="rule-double mt-10 pt-8" />
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
        <span className="kicker text-[9.5px]">
          © 2026 Friday Tune — One single. Every Friday.
        </span>
        <span className="kicker text-[9.5px]">
          From the people behind{" "}
          <a
            href="https://sundaydispatch.co.uk"
            target="_blank"
            rel="noopener noreferrer"
            className="font-jakarta text-[12px] font-semibold normal-case tracking-normal text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-vermilion"
          >
            Sunday Dispatch
          </a>
          <span className="text-vermilion">.</span>
        </span>
      </div>
    </footer>
  );
}
