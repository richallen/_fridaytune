"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import LogoMark from '@/components/LogoMark'

export default function AdminLogin() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) {
      router.push('/admin')
      router.refresh()
    } else {
      setError('Wrong password')
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[380px] flex-col items-center justify-center px-6">
      <Link href="/" className="text-ink transition-colors hover:text-cobalt">
        <LogoMark size={14} />
      </Link>
      <p className="kicker mt-6 text-[9.5px]">Press office</p>
      <form onSubmit={submit} className="card mt-6 w-full space-y-4 p-6">
        <div>
          <label className="kicker mb-1.5 block text-[9px]">Password</label>
          <input
            type="password"
            className="field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            required
          />
        </div>
        {error && <p className="text-xs text-vermilion">{error}</p>}
        <button disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Unlocking…' : 'Unlock'}
        </button>
      </form>
    </main>
  )
}
