"use client";

import { useRouter } from "next/navigation";

/** The jukebox's lucky dip — pulls a random pressing from the crate. */
export default function SurpriseButton({ hrefs }: { hrefs: string[] }) {
  const router = useRouter();
  if (!hrefs.length) return null;

  return (
    <button
      type="button"
      className="u-link"
      onClick={() =>
        router.push(hrefs[Math.floor(Math.random() * hrefs.length)])
      }
    >
      Surprise me ↺
    </button>
  );
}
