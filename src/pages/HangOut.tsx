import { addDays, eachDayOfInterval, format, isSameDay, startOfDay } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Page } from '../components/Page'
import { dayStatus } from '../lib/availability'
import { usePublicData } from '../lib/data'
import { submitHangoutRequest, validate } from '../lib/hangouts'
import { expandEvents } from '../lib/recurrence'

const DAYS_AHEAD = 56

export default function HangOut() {
  const { events, profile } = usePublicData()
  const today = startOfDay(new Date())
  const days = useMemo(() => eachDayOfInterval({ start: today, end: addDays(today, DAYS_AHEAD - 1) }), []) // eslint-disable-line react-hooks/exhaustive-deps
  const occ = useMemo(() => expandEvents(events, today, addDays(today, DAYS_AHEAD)), [events]) // eslint-disable-line react-hooks/exhaustive-deps
  const statuses = useMemo(() => days.map((d) => dayStatus(occ, d)), [days, occ])

  const [date, setDate] = useState<Date | null>(null)
  const [form, setForm] = useState({ name: '', contact: '', plans: '', website: '' })
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const openedAt = useRef(Date.now())

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    // Spam traps: hidden "website" field must stay empty, and real people take a few seconds to fill the form.
    if (form.website || Date.now() - openedAt.current < 3000) {
      setSent(true)
      return
    }
    const req = { date: date ? format(date, 'yyyy-MM-dd') : '', name: form.name, contact: form.contact, plans: form.plans }
    const invalid = validate(req)
    if (invalid) return setError(invalid)
    setSending(true)
    const res = await submitHangoutRequest(req)
    setSending(false)
    if (res.ok) setSent(true)
    else setError(res.error)
  }

  if (sent) {
    return (
      <Page>
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card mt-16 p-8 text-center">
          <div className="text-5xl">🤙</div>
          <h1 className="mt-4 font-display text-2xl font-bold">Request sent</h1>
          <p className="mt-2 text-muted">{profile.name} will get back to you soon.</p>
          <button className="btn-ghost mt-6" onClick={() => { setSent(false); setDate(null); setForm({ name: '', contact: '', plans: '', website: '' }); openedAt.current = Date.now() }}>Send another</button>
        </motion.div>
      </Page>
    )
  }

  return (
    <Page title="Hang out" subtitle="Pick a free day and pitch me a plan.">
      <div className="card p-3">
        <div className="mb-2 flex items-center justify-between px-1 text-xs text-muted">
          <span>Next 8 weeks</span>
          <span className="flex gap-3">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-lime" /> Free</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-lime/30" /> Open</span>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="py-1 text-center text-[11px] font-medium text-muted">{d}</div>)}
          {Array.from({ length: today.getDay() }).map((_, i) => <div key={`pad-${i}`} />)}
          {days.map((d, i) => {
            const s = statuses[i]
            const sel = date && isSameDay(d, date)
            const disabled = s === 'busy'
            return (
              <button
                key={d.toISOString()}
                disabled={disabled}
                onClick={() => setDate(d)}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition active:scale-95 ${
                  sel ? 'bg-lime font-bold text-ink' : s === 'available' ? 'bg-lime/20 font-semibold text-lime' : s === 'open' ? 'bg-surface-2 text-white' : 'text-muted/40 line-through'
                }`}
              >
                {format(d, 'd')}
                {d.getDate() === 1 && <span className="text-[9px] uppercase">{format(d, 'MMM')}</span>}
              </button>
            )
          })}
        </div>
      </div>

      <AnimatePresence>
        {date && (
          <motion.form initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <div className="font-display text-lg font-semibold">{format(date, 'EEEE, MMMM d')}</div>
            <div>
              <label className="label" htmlFor="name">Your name</label>
              <input id="name" className="input" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} />
            </div>
            <div>
              <label className="label" htmlFor="contact">Email or phone</label>
              <input id="contact" className="input" autoComplete="email" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} maxLength={120} />
            </div>
            <div>
              <label className="label" htmlFor="plans">What’s the plan?</label>
              <textarea id="plans" className="input min-h-28 resize-none" placeholder="Dinner, a show, a day trip…" value={form.plans} onChange={(e) => setForm({ ...form, plans: e.target.value })} maxLength={1000} />
            </div>
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            {error && <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
            <button type="submit" className="btn-lime w-full" disabled={sending}>{sending ? 'Sending…' : 'Send request'}</button>
            <p className="text-center text-xs text-muted">Only {profile.name} sees your details. Nothing is added to the calendar until it’s accepted.</p>
          </motion.form>
        )}
      </AnimatePresence>
    </Page>
  )
}
