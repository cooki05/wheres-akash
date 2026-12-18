import { format, parseISO } from 'date-fns'
import { useEffect, useState, type FormEvent } from 'react'
import { BUSY_COLOR, categoryMap } from '../lib/categories'
import { deleteEvent, listAll, newId, saveEvent } from '../lib/store'
import type { CalendarEvent, Category, Recurrence, Visibility } from '../types'
import { Empty, Field, Segmented, Sheet, Toggle } from './ui'

type Row = CalendarEvent & { sample?: boolean }

const toLocalInput = (iso: string) => format(parseISO(iso), "yyyy-MM-dd'T'HH:mm")
const visLabel: Record<Visibility, string> = { public: 'Public', busy: 'Busy only', private: 'Private' }

export function blankEvent(categories: Category[], preset?: Partial<CalendarEvent>): CalendarEvent {
  const now = new Date()
  now.setMinutes(0, 0, 0)
  now.setHours(now.getHours() + 1)
  const end = new Date(now.getTime() + 3600_000)
  return { id: '', title: '', category: categories[0]?.id ?? 'social', start: now.toISOString(), end: end.toISOString(), allDay: false, visibility: 'public', ...preset }
}

export default function EventsAdmin({ categories, openEventId, onOpened }: { categories: Category[]; openEventId?: string | null; onOpened?: () => void }) {
  const cats = categoryMap(categories)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [show, setShow] = useState<'upcoming' | 'past'>('upcoming')

  const load = () => listAll<CalendarEvent>('events').then((r) => setRows(r.sort((a, b) => a.start.localeCompare(b.start))))
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!openEventId || !rows) return
    const target = rows.find((r) => r.id === openEventId)
    if (target) setEditing(target)
    onOpened?.()
  }, [openEventId, rows]) // eslint-disable-line react-hooks/exhaustive-deps

  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const list = (rows ?? []).filter((e) => {
    const endDay = e.recurrence?.until ?? e.end.slice(0, 10)
    const upcoming = endDay >= todayStr || (e.recurrence && !e.recurrence.until)
    return show === 'upcoming' ? upcoming : !upcoming
  })

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <div className="flex-1"><Segmented value={show} onChange={setShow} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }]} /></div>
        <button className="btn-lime px-4 py-2.5" onClick={() => setEditing(blankEvent(categories))}>+ New</button>
      </div>
      {rows === null ? <Empty>Loading…</Empty> : list.length === 0 ? <Empty>No {show} events yet.</Empty> : (
        <div className="space-y-2">
          {list.map((e) => {
            const c = cats[e.category]
            return (
              <button key={e.id} onClick={() => setEditing(e)} className="flex w-full items-center gap-3 rounded-2xl bg-surface-2 p-3 text-left">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg" style={{ background: `${e.visibility === 'busy' ? BUSY_COLOR : c?.color}22` }}>{c?.emoji}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{e.title}{e.sample && <span className="ml-2 rounded bg-lime/15 px-1.5 text-[10px] font-bold text-lime">SAMPLE</span>}{e.source && <span className="ml-2 rounded bg-line px-1.5 text-[10px] font-bold text-muted">GOOGLE</span>}</div>
                  <div className="truncate text-sm text-muted">
                    {e.allDay ? format(parseISO(e.start), 'MMM d') + (e.end !== e.start ? ` – ${format(parseISO(e.end), 'MMM d')}` : '') : format(parseISO(e.start), 'MMM d, h:mm a')}
                    {e.recurrence ? ` · repeats ${e.recurrence.freq}` : ''}
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${e.visibility === 'public' ? 'bg-lime/15 text-lime' : 'bg-line text-muted'}`}>{visLabel[e.visibility]}</span>
              </button>
            )
          })}
        </div>
      )}
      {editing && <EventForm initial={editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
    </div>
  )
}

function EventForm({ initial, categories, onClose, onSaved }: { initial: CalendarEvent; categories: Category[]; onClose: () => void; onSaved: () => void }) {
  const [e, setE] = useState<CalendarEvent>(initial)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (patch: Partial<CalendarEvent>) => setE((p) => ({ ...p, ...patch }))

  const setAllDay = (allDay: boolean) =>
    allDay
      ? set({ allDay, start: e.start.slice(0, 10), end: e.end.slice(0, 10) })
      : set({ allDay, start: new Date(`${e.start.slice(0, 10)}T12:00`).toISOString(), end: new Date(`${e.end.slice(0, 10)}T13:00`).toISOString() })

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!e.title.trim()) return setErr('Add a title.')
    if (e.end < e.start) return setErr('End must be after start.')
    setBusy(true)
    try {
      await saveEvent({ ...e, title: e.title.trim(), id: e.id || newId() })
      onSaved()
    } catch (x) {
      setErr(String(x))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Delete "${e.title}"?`)) return
    await deleteEvent(e.id)
    onSaved()
  }

  const synced = !!e.source
  const rec = e.recurrence
  const setRec = (r: Recurrence | undefined) => set({ recurrence: r })

  return (
    <Sheet title={e.id ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {synced && (
          <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-muted">
            📅 From Google Calendar{e.source?.calendarName ? ` (${e.source.calendarName})` : ''}. Title, time and details follow Google; you choose the category and who can see it.
          </p>
        )}
        <fieldset disabled={synced} className="contents">
        <Field label="Title"><input className="input" value={e.title} onChange={(x) => set({ title: x.target.value })} autoFocus={!synced} /></Field>
        </fieldset>
        <Field label="Category">
          <div className="grid grid-cols-2 gap-2">
            {categories.map((c) => (
              <button type="button" key={c.id} onClick={() => set({ category: c.id })} className="flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm" style={e.category === c.id ? { borderColor: c.color, background: `${c.color}22` } : { borderColor: 'var(--color-line)' }}>
                <span>{c.emoji}</span><span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>
        </Field>
        <Field label="Who can see it">
          <Segmented value={e.visibility} onChange={(v) => set({ visibility: v })} options={[{ value: 'public', label: 'Public' }, { value: 'busy', label: 'Busy only' }, { value: 'private', label: 'Private' }]} />
        </Field>
        <p className="-mt-2 text-xs text-muted">
          {e.visibility === 'public' ? 'Visitors see all details.' : e.visibility === 'busy' ? 'Visitors see “Busy” at this time, with no details.' : 'Hidden from visitors completely.'}
        </p>
        <fieldset disabled={synced} className={`space-y-4 ${synced ? 'opacity-60' : ''}`}>
        <Toggle label="All day" checked={e.allDay} onChange={setAllDay} />
        <div className="grid grid-cols-2 gap-3">
          {e.allDay ? (
            <>
              <Field label="Start date"><input type="date" className="input" value={e.start} onChange={(x) => set({ start: x.target.value, end: x.target.value > e.end ? x.target.value : e.end })} /></Field>
              <Field label="End date"><input type="date" className="input" value={e.end} min={e.start} onChange={(x) => set({ end: x.target.value })} /></Field>
            </>
          ) : (
            <>
              <Field label="Starts"><input type="datetime-local" className="input" value={toLocalInput(e.start)} onChange={(x) => {
                const s = new Date(x.target.value); const dur = parseISO(e.end).getTime() - parseISO(e.start).getTime()
                set({ start: s.toISOString(), end: new Date(s.getTime() + Math.max(dur, 0)).toISOString() })
              }} /></Field>
              <Field label="Ends"><input type="datetime-local" className="input" value={toLocalInput(e.end)} onChange={(x) => set({ end: new Date(x.target.value).toISOString() })} /></Field>
            </>
          )}
        </div>
        <Field label="Repeats">
          <select className="input" value={rec?.freq ?? ''} onChange={(x) => setRec(x.target.value ? { ...rec, freq: x.target.value as Recurrence['freq'] } : undefined)}>
            <option value="">Doesn’t repeat</option>
            <option value="daily">Every day</option>
            <option value="weekly">Every week</option>
            <option value="monthly">Every month</option>
            <option value="yearly">Every year</option>
          </select>
        </Field>
        {rec && <Field label="Repeat until (optional)"><input type="date" className="input" value={rec.until ?? ''} onChange={(x) => setRec({ ...rec, until: x.target.value || undefined })} /></Field>}
        <Field label="Location (optional)"><input className="input" value={e.location ?? ''} onChange={(x) => set({ location: x.target.value || undefined })} /></Field>
        <Field label="Notes (optional)"><textarea className="input min-h-20" value={e.notes ?? ''} onChange={(x) => set({ notes: x.target.value || undefined })} /></Field>
        </fieldset>
        {err && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{err}</p>}
        <div className="flex gap-3 pt-1">
          {e.id && !synced && <button type="button" onClick={remove} className="btn-ghost text-red-300">Delete</button>}
          <button type="submit" disabled={busy} className="btn-lime flex-1">{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Sheet>
  )
}
