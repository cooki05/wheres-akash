import { differenceInSeconds } from 'date-fns'
import { useEffect, useState } from 'react'

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export function Countdown({ target, compact = false }: { target: Date; compact?: boolean }) {
  const now = useNow()
  const total = Math.max(0, differenceInSeconds(target, now))
  const parts = [
    { v: Math.floor(total / 86400), l: 'days' },
    { v: Math.floor((total % 86400) / 3600), l: 'hrs' },
    { v: Math.floor((total % 3600) / 60), l: 'min' },
    { v: total % 60, l: 'sec' },
  ]
  if (compact) {
    return <span className="font-display tabular-nums">{parts[0].v}d {parts[1].v}h {parts[2].v}m</span>
  }
  return (
    <div className="grid grid-cols-4 gap-2">
      {parts.map((p) => (
        <div key={p.l} className="rounded-2xl bg-ink/60 py-3 text-center">
          <div className="font-display text-3xl font-bold tabular-nums text-lime">{String(p.v).padStart(2, '0')}</div>
          <div className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">{p.l}</div>
        </div>
      ))}
    </div>
  )
}
