"use client";

import { useState } from "react";

/** Email signup for the weekly dispatch — sits in the footer. */
export default function SubscribeForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  if (state === "done") {
    return (
      <p className="kicker text-[10px] text-vermilion">
        You're on the list — see you Friday.
      </p>
    );
  }

  return (
    <form
      className="flex w-full max-w-[380px] gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const res = await fetch("/api/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        setState(res.ok ? "done" : "error");
      }}
    >
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="field min-w-0 flex-1"
        placeholder="you@somewhere.com"
        aria-label="Email address"
      />
      <button type="submit" className="btn btn-primary" disabled={state === "sending"}>
        {state === "sending" ? "…" : "Join"}
      </button>
      {state === "error" && (
        <span className="kicker self-center text-[9.5px] text-vermilion">Try again</span>
      )}
    </form>
  );
}
