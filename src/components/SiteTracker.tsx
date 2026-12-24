"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const send = (type: string, path: string | null, target: string | null) => {
  try {
    const body = JSON.stringify({ type, path, target });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
    }
  } catch {}
};

/** Fires the analytics beacon: one `view` per page per session, a `play` for
 *  anything marked data-track, and a `click` for outbound streaming links.
 *  The press office is excluded from its own stats. */
export default function SiteTracker() {
  const pathname = usePathname();
  const admin = !!pathname?.startsWith("/admin");

  useEffect(() => {
    if (admin) return;
    try {
      const key = `ft-v:${pathname}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    send("view", pathname, null);
  }, [pathname, admin]);

  useEffect(() => {
    if (admin) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest?.("[data-track]") as HTMLElement | null;
      if (el) {
        send(el.dataset.track!, pathname, el.dataset.target ?? null);
        return;
      }
      const a = (e.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null;
      if (a && /open\.spotify\.com|music\.apple\.com|bandcamp\.com/.test(a.hostname)) {
        send("click", pathname, a.hostname);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, admin]);

  return null;
}
