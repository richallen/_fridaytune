"use client"

import { useCallback, useState } from 'react'

export default function ShareButtons({ url, title }: { url: string; title?: string }) {
  const [copied, setCopied] = useState(false)

  const doShare = useCallback(async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: title || 'FridayTune', url })
        return
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }, [url, title])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }, [url])

  return (
    <div className="flex gap-2">
      <button onClick={doShare} className="rounded border px-3 py-1 text-xs hover:bg-zinc-50">Share</button>
      <button onClick={copy} className="rounded border px-3 py-1 text-xs hover:bg-zinc-50">
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  )
}
