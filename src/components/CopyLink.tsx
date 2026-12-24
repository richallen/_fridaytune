"use client";

import { useState } from "react";

/** Copies this page's URL — for sending a pressing to a friend. */
export default function CopyLink() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="kicker transition-colors hover:text-vermilion"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
        } catch {
          return;
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}
