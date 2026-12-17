import { format, parseISO } from 'date-fns'
import { useEffect, useState, type FormEvent } from 'react'
import { deleteTrip, deleteVisited, listAll, newId, saveTrip, saveVisited } from '../lib/store'
import type { Trip, VisitedCity } from '../types'
import { PlacePicker } from './PlacePicker'
import { Empty, Field, Segmented, Sheet, Toggle } from './ui'

type T = Trip & { sample?: boolean }
type V = VisitedCity & { sample?: boolean }

export default function TripsAdmin() {
  const [tab, setTab] = useState<'trips' | 'visited'>('trips')
  const [trips, setTrips] = useState<T[] | null>(null)
  const [visited, setVisited] = useState<V[] | null>(null)
  const [editTrip, setEditTrip] = useState<Trip | null>(null)
  const [editVisited, setEditVisited] = useState<VisitedCity | null>(null)

  const load = () => {
    listAll<Trip>('trips').then((r) => setTrips(r.sort((a, b) => a.start.localeCompare(b.start))))
    listAll<VisitedCity>('visited').then((r) => setVisited(r.sort((a, b) => b.lastVisited.localeCompare(a.lastVisited))))
  }
  useEffect(load, [])

  const today = format(new Date(), 'yyyy-MM-dd')

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <div className="flex-1"><Segmented value={tab} onChange={setTab} options={[{ value: 'trips', label: 'Trips' }, { value: 'visited', label: 'Visited' }]} /></div>
        <button className="btn-lime px-4 py-2.5" onClick={() => tab === 'trips'
          ? setEditTrip({ id: '', city: '', country: '', lat: 0, lng: 0, start: today, end: today, isPublic: true })
          : setEditVisited({ id: '', city: '', country: '', lat: 0, lng: 0, lastVisited: today })}>+ New</button>
      </div>

      {tab === 'trips' && (trips === null ? <Empty>Loading…</Empty> : trips.length === 0 ? <Empty>No trips yet.</Empty> : (
        <div className="space-y-2">
          {trips.map((t) => (
            <button key={t.id} onClick={() => setEditTrip(t)} className={`flex w-full items-center justify-between gap-3 rounded-2xl bg-surface-2 p-3 text-left ${t.end < today ? 'opacity-50' : ''}`}>
              <div className="min-w-0">
                <div className="truncate font-semibold">{t.city}, {t.country}{t.sample && <span className="ml-2 rounded bg-lime/15 px-1.5 text-[10px] font-bold text-lime">SAMPLE</span>}</div>
                <div className="text-sm text-muted">{format(parseISO(t.start), 'MMM d')} – {format(parseISO(t.end), 'MMM d, yyyy')}</div>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${t.isPublic ? 'bg-lime/15 text-lime' : 'bg-line text-muted'}`}>{t.isPublic ? 'Public' : 'Hidden'}</span>
            </button>
          ))}
        </div>
      ))}

      {tab === 'visited' && (visited === null ? <Empty>Loading…</Empty> : visited.length === 0 ? <Empty>No cities yet.</Empty> : (
        <div className="space-y-2">
          {visited.map((v) => (
            <button key={v.id} onClick={() => setEditVisited(v)} className="flex w-full items-center justify-between rounded-2xl bg-surface-2 p-3 text-left">
              <span className="font-semibold">{v.city}, {v.country}{v.sample && <span className="ml-2 rounded bg-lime/15 px-1.5 text-[10px] font-bold text-lime">SAMPLE</span>}</span>
              <span className="text-sm text-muted">{format(parseISO(v.lastVisited), 'MMM yyyy')}</span>
            </button>
          ))}
        </div>
      ))}

      {editTrip && <TripForm initial={editTrip} onClose={() => setEditTrip(null)} onSaved={() => { setEditTrip(null); load() }} />}
      {editVisited && <VisitedForm initial={editVisited} onClose={() => setEditVisited(null)} onSaved={() => { setEditVisited(null); load() }} />}
    </div>
  )
}

function TripForm({ initial, onClose, onSaved }: { initial: Trip; onClose: () => void; onSaved: () => void }) {
  const [t, setT] = useState(initial)
  const [err, setErr] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!t.city || (!t.lat && !t.lng)) return setErr('Search and pick a city.')
    if (t.end < t.start) return setErr('End date must be after start.')
    await saveTrip({ ...t, id: t.id || newId() })
    onSaved()
  }
  return (
    <Sheet title={t.id ? 'Edit trip' : 'New trip'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Destination"><PlacePicker value={t.city ? `${t.city}, ${t.country}` : ''} onPick={(p) => setT({ ...t, city: p.city, country: p.country, lat: p.lat, lng: p.lng })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><input type="date" className="input" value={t.start} onChange={(e) => setT({ ...t, start: e.target.value, end: e.target.value > t.end ? e.target.value : t.end })} /></Field>
          <Field label="To"><input type="date" className="input" value={t.end} min={t.start} onChange={(e) => setT({ ...t, end: e.target.value })} /></Field>
        </div>
        <Toggle label="Show on public map" checked={t.isPublic} onChange={(v) => setT({ ...t, isPublic: v })} />
        <Field label="Note (optional)"><input className="input" value={t.note ?? ''} onChange={(e) => setT({ ...t, note: e.target.value || undefined })} /></Field>
        {err && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{err}</p>}
        <div className="flex gap-3">
          {t.id && <button type="button" className="btn-ghost text-red-300" onClick={async () => { if (confirm('Delete this trip?')) { await deleteTrip(t.id); onSaved() } }}>Delete</button>}
          <button className="btn-lime flex-1">Save</button>
        </div>
      </form>
    </Sheet>
  )
}

function VisitedForm({ initial, onClose, onSaved }: { initial: VisitedCity; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState(initial)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!v.city) return
    await saveVisited({ ...v, id: v.id || newId() })
    onSaved()
  }
  return (
    <Sheet title={v.id ? 'Edit city' : 'Add visited city'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="City"><PlacePicker value={v.city ? `${v.city}, ${v.country}` : ''} onPick={(p) => setV({ ...v, city: p.city, country: p.country, lat: p.lat, lng: p.lng })} /></Field>
        <Field label="Last visited"><input type="date" className="input" value={v.lastVisited} onChange={(e) => setV({ ...v, lastVisited: e.target.value })} /></Field>
        <div className="flex gap-3">
          {v.id && <button type="button" className="btn-ghost text-red-300" onClick={async () => { if (confirm('Remove this city?')) { await deleteVisited(v.id); onSaved() } }}>Delete</button>}
          <button className="btn-lime flex-1">Save</button>
        </div>
      </form>
    </Sheet>
  )
}
