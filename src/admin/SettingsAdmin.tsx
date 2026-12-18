import { useEffect, useState } from 'react'
import { DEFAULT_CATEGORIES } from '../lib/categories'
import { sampleEvents, sampleTrips, sampleVisited } from '../lib/sampleData'
import { listAll, removeSampleData, republishAllEvents, saveCategory, seedSampleData } from '../lib/store'
import type { Category } from '../types'

export default function SettingsAdmin({ onCategoriesChanged }: { onCategoriesChanged: () => void }) {
  const [cats, setCats] = useState<Category[]>(DEFAULT_CATEGORIES)
  const [msg, setMsg] = useState<string | null>(null)
  const [working, setWorking] = useState(false)

  useEffect(() => {
    listAll<Category & { order?: number }>('categories').then((rows) => {
      if (!rows.length) return
      const byId = Object.fromEntries(rows.map((r) => [r.id, r]))
      setCats(DEFAULT_CATEGORIES.map((c) => ({ ...c, ...byId[c.id], id: c.id })))
    })
  }, [])

  const saveCats = async () => {
    setWorking(true)
    await Promise.all(cats.map((c, i) => saveCategory(c, i)))
    setWorking(false)
    setMsg('Categories saved.')
    onCategoriesChanged()
  }

  const seed = async () => {
    setWorking(true)
    await seedSampleData({ events: sampleEvents, trips: sampleTrips, visited: sampleVisited })
    setWorking(false)
    setMsg('Sample data added. It’s tagged SAMPLE everywhere.')
  }

  const remove = async () => {
    if (!confirm('Delete every item tagged SAMPLE? Your own events are not touched.')) return
    setWorking(true)
    const n = await removeSampleData()
    setWorking(false)
    setMsg(`Removed ${n} sample items.`)
  }

  const republish = async () => {
    setWorking(true)
    const n = await republishAllEvents()
    setWorking(false)
    setMsg(`Public calendar rebuilt from ${n} events.`)
  }

  return (
    <div className="space-y-8">
      {msg && <p className="rounded-2xl bg-lime/10 px-4 py-3 text-sm text-lime">{msg}</p>}

      <section>
        <h3 className="mb-3 font-display text-lg font-semibold">Categories</h3>
        <div className="space-y-2">
          {cats.map((c, i) => (
            <div key={c.id} className="flex items-center gap-2 rounded-2xl bg-surface-2 p-2">
              <input className="w-12 rounded-xl bg-surface px-2 py-2 text-center text-lg" value={c.emoji} onChange={(e) => setCats(cats.map((x, j) => (j === i ? { ...x, emoji: e.target.value } : x)))} aria-label="Emoji" />
              <input className="min-w-0 flex-1 rounded-xl bg-surface px-3 py-2" value={c.label} onChange={(e) => setCats(cats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label="Label" />
              <input type="color" className="h-10 w-12 cursor-pointer rounded-xl border-0 bg-transparent" value={c.color} onChange={(e) => setCats(cats.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)))} aria-label="Color" />
            </div>
          ))}
        </div>
        <button className="btn-lime mt-3 w-full" disabled={working} onClick={saveCats}>Save categories</button>
      </section>

      <section>
        <h3 className="mb-1 font-display text-lg font-semibold">Google Calendar</h3>
        <p className="text-sm text-muted">Sync arrives in the next update. Synced events will stay private until you choose to share them.</p>
      </section>

      <section>
        <h3 className="mb-1 font-display text-lg font-semibold">Public calendar</h3>
        <p className="mb-3 text-sm text-muted">Rebuild what visitors see from your events. Use it once after an update changes what’s shared.</p>
        <button className="btn-ghost w-full" disabled={working} onClick={republish}>Rebuild public calendar</button>
      </section>

      <section>
        <h3 className="mb-1 font-display text-lg font-semibold">Sample data</h3>
        <p className="mb-3 text-sm text-muted">Fill the site with fake events for testing, then remove them all in one tap before launch.</p>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-ghost" disabled={working} onClick={seed}>Add samples</button>
          <button className="btn-ghost text-red-300" disabled={working} onClick={remove}>Remove samples</button>
        </div>
      </section>
    </div>
  )
}
