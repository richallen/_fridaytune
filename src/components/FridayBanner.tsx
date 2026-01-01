"use client"

import { useEffect, useMemo, useState } from "react"

type Latest = {
  title: string
  status: string
  spotifyUrl: string
  scheduledAt?: string | null
  publishedAt?: string | null
}

export default function FridayBanner({ latest }: { latest: Latest | null }) {
  const [dismissed, setDismissed] = useState(false)

  const todayKey = useMemo(() => {
    const d = new Date()
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    return `fridayBannerDismissed-${yyyy}-${dd}`
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    const v = localStorage.getItem(todayKey)
    if (v === "1") setDismissed(true)
  }, [todayKey])

  function onDismiss() {
    setDismissed(true)
    if (typeof window !== "undefined") localStorage.setItem(todayKey, "1")
  }

  const isFriday = useMemo(() => {
    const d = new Date()
    return d.getDay() === 5 // 5 = Friday
  }, [])

  const isToday = (iso?: string | null) => {
    if (!iso) return false
    const d = new Date(iso)
    const now = new Date()
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  }

  const show = isFriday && !dismissed && latest && (latest.status === "PUBLISHED" ? isToday(latest.publishedAt) : isToday(latest.scheduledAt))

  if (!show) return null

  return (
    <div className="border-b bg-green-50">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3 text-sm text-green-900">
        <div className="flex items-center gap-2">
          <span>🔥</span>
          <span>
            {latest.status === "PUBLISHED" ? "New drop is live: " : "Today’s drop: "}
            <a className="font-medium underline" href={latest.spotifyUrl} target="_blank" rel="noopener noreferrer">
              {latest.title}
            </a>
          </span>
        </div>
        <button onClick={onDismiss} className="rounded px-2 py-1 text-green-900 hover:bg-green-100">Dismiss</button>
      </div>
    </div>
  )
}
