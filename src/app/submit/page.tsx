"use client";

import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default function SubmitPage() {
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "dupe" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spotifyUrl, name, note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Something went wrong");
      setState(data?.duplicate ? "dupe" : "done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setState("error");
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[680px] px-5 pb-16 pt-10 sm:px-8">
        <p className="kicker text-center text-[9.5px]">The demo policy</p>

        <section className="card mt-8 p-6 sm:p-8">
          {state === "done" || state === "dupe" ? (
            <div className="py-6 text-center">
              <h1 className="font-bricolage text-[22px] font-bold uppercase tracking-[-0.02em]">
                {state === "dupe" ? "Already filed" : "Filed"}
              </h1>
              <p className="mt-3 text-[14px] text-muted">
                {state === "dupe"
                  ? "That one's already in the suggestion box. Good taste travels."
                  : "It's in the suggestion box. If it presses, it presses — we don't reply, we just listen."}
              </p>
              <button
                className="u-link mt-6"
                onClick={() => {
                  setSpotifyUrl("");
                  setName("");
                  setNote("");
                  setState("idle");
                }}
              >
                Send another ↺
              </button>
            </div>
          ) : (
            <>
              <h1 className="font-bricolage text-[22px] font-bold uppercase tracking-[-0.02em]">
                Suggest a tune
              </h1>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">
                One track, pressed every Friday. If you think something belongs in
                the catalogue, drop a link below — Spotify, Apple Music or
                Bandcamp all work. We listen to everything; we press almost
                nothing. That's the whole policy.
              </p>

              <form onSubmit={submit} className="mt-6 space-y-4">
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">
                    A link to the track
                  </label>
                  <input
                    className="field"
                    value={spotifyUrl}
                    onChange={(e) => setSpotifyUrl(e.target.value)}
                    placeholder="Spotify, Apple Music or Bandcamp"
                    required
                  />
                </div>
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">
                    Your name <span className="text-faint">(optional)</span>
                  </label>
                  <input
                    className="field"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="A. Listener"
                  />
                </div>
                <div>
                  <label className="kicker mb-1.5 block text-[9px]">
                    Why this one <span className="text-faint">(optional, keep it short)</span>
                  </label>
                  <textarea
                    className="field"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="A sentence will do."
                  />
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <button disabled={state === "sending"} className="btn btn-primary">
                    {state === "sending" ? "Filing…" : "File it"}
                  </button>
                  {state === "error" && (
                    <span className="text-[12.5px] text-vermilion">{error}</span>
                  )}
                </div>
              </form>
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
