"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="kicker rounded-full border border-ink px-4 py-2 text-[10px] transition-colors hover:bg-ink hover:text-canvas"
    >
      Print / save as PDF
    </button>
  );
}
