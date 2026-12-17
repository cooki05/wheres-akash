import { useState } from 'react'
import { searchCity, type Place } from './geocode'

export function PlacePicker({ value, onPick }: { value: string; onPick: (p: Place) => void }) {
  const [q, setQ] = useState(value)
  const [results, setResults] = useState<Place[]>([])
  const [loading, setLoading] = useState(false)
  const go = async () => {
    if (q.trim().length < 2) return
    setLoading(true)
    setResults(await searchCity(q).catch(() => []))
    setLoading(false)
  }
  return (
    <div>
      <div className="flex gap-2">
        <input className="input" placeholder="Search a city" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go() } }} />
        <button type="button" onClick={go} className="btn-ghost shrink-0 px-4">{loading ? '…' : 'Find'}</button>
      </div>
      {results.length > 0 && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-line">
          {results.map((r, i) => (
            <button type="button" key={i} onClick={() => { onPick(r); setQ(`${r.city}, ${r.country}`); setResults([]) }} className="block w-full border-b border-line px-4 py-2.5 text-left text-sm last:border-0 hover:bg-surface-2">
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
