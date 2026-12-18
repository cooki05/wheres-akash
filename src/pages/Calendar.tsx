import {
  addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfDay,
  startOfMonth, startOfWeek, subMonths, subWeeks,
} from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { CategoryFilter } from '../components/CategoryFilter'
import { EventRow } from '../components/EventRow'
import { ChevronLeft, ChevronRight } from '../components/Icons'
import { Page } from '../components/Page'
import { BUSY_COLOR, categoryMap } from '../lib/categories'
import { usePublicData } from '../lib/data'
import { expandEvents, occursOn } from '../lib/recurrence'
import type { CategoryId, Occurrence } from '../types'

type View = 'month' | 'week' | 'upcoming'

export default function Calendar() {
  const { events, categories } = usePublicData()
  const cats = categoryMap(categories)
  const [view, setView] = useState<View>('month')
  const [cursor, setCursor] = useState(() => startOfDay(new Date()))
  const [selected, setSelected] = useState(() => startOfDay(new Date()))
  const [active, setActive] = useState<Set<CategoryId>>(() => new Set(categories.map((c) => c.id)))

  const toggle = (id: CategoryId) =>
    setActive((prev) => {
      if (prev.size === categories.length) return new Set([id])
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next.size === 0 ? new Set(categories.map((c) => c.id)) : next
    })

  const range = useMemo(() => {
    if (view === 'month') return { from: startOfWeek(startOfMonth(cursor)), to: endOfWeek(endOfMonth(cursor)) }
    if (view === 'week') return { from: startOfWeek(cursor), to: endOfWeek(cursor) }
    return { from: new Date(), to: addDays(new Date(), 120) }
  }, [view, cursor])

  const occ = useMemo(
    () => expandEvents(events, range.from, range.to).filter((o) => o.event.visibility === 'busy' || active.has(o.event.category)),
    [events, range, active],
  )

  const color = (o: Occurrence) => (o.event.visibility === 'busy' ? BUSY_COLOR : cats[o.event.category]?.color)
  const shift = (dir: 1 | -1) => setCursor((c) => (view === 'month' ? (dir > 0 ? addMonths(c, 1) : subMonths(c, 1)) : dir > 0 ? addWeeks(c, 1) : subWeeks(c, 1)))

  return (
    <Page title="Calendar" subtitle="What I’m up to, and when I’m free.">
      <div className="mb-4 grid grid-cols-3 rounded-full bg-surface p-1">
        {(['month', 'week', 'upcoming'] as View[]).map((v) => (
          <button key={v} onClick={() => setView(v)} className="relative rounded-full py-2 text-sm font-semibold capitalize">
            {view === v && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-surface-2 ring-1 ring-line" />}
            <span className={`relative ${view === v ? 'text-white' : 'text-muted'}`}>{v}</span>
          </button>
        ))}
      </div>

      <CategoryFilter categories={categories} active={active} onToggle={toggle} onAll={() => setActive(new Set(categories.map((c) => c.id)))} />

      {view !== 'upcoming' && (
        <div className="mt-5 mb-3 flex items-center justify-between">
          <button onClick={() => shift(-1)} className="grid h-10 w-10 place-items-center rounded-full bg-surface" aria-label="Previous"><ChevronLeft /></button>
          <div className="font-display text-lg font-semibold">
            {view === 'month' ? format(cursor, 'MMMM yyyy') : `${format(range.from, 'MMM d')} – ${format(range.to, 'MMM d')}`}
          </div>
          <button onClick={() => shift(1)} className="grid h-10 w-10 place-items-center rounded-full bg-surface" aria-label="Next"><ChevronRight /></button>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={view + cursor.toISOString()} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.18 }}>
          {view === 'month' && (
            <>
              <div className="card p-3">
                <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium uppercase text-muted">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="py-1">{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {eachDayOfInterval({ start: range.from, end: range.to }).map((day) => {
                    const dayOcc = occ.filter((o) => occursOn(o, day))
                    const free = dayOcc.some((o) => o.event.category === 'available')
                    const sel = isSameDay(day, selected)
                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => setSelected(day)}
                        className={`flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition ${sel ? 'bg-lime font-bold text-ink' : free ? 'bg-lime/10 text-lime' : 'hover:bg-surface-2'} ${isSameMonth(day, cursor) ? '' : 'opacity-30'}`}
                      >
                        <span className={isToday(day) && !sel ? 'text-lime underline decoration-2 underline-offset-4' : ''}>{format(day, 'd')}</span>
                        <span className="mt-0.5 flex h-1.5 gap-0.5">
                          {dayOcc.filter((o) => o.event.category !== 'available').slice(0, 3).map((o) => (
                            <span key={o.key} className="h-1.5 w-1.5 rounded-full" style={{ background: sel ? '#0a0a0b' : color(o) }} />
                          ))}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
              <h3 className="mt-5 mb-2 font-display font-semibold">{format(selected, 'EEEE, MMMM d')}</h3>
              <DayList list={occ.filter((o) => occursOn(o, selected))} cats={cats} />
            </>
          )}

          {view === 'week' && (
            <div className="space-y-4">
              {eachDayOfInterval({ start: range.from, end: range.to }).map((day) => (
                <div key={day.toISOString()}>
                  <div className={`mb-2 text-sm font-semibold ${isToday(day) ? 'text-lime' : 'text-muted'}`}>{format(day, 'EEEE, MMM d')}</div>
                  <DayList list={occ.filter((o) => occursOn(o, day))} cats={cats} />
                </div>
              ))}
            </div>
          )}

          {view === 'upcoming' && <Upcoming occ={occ} cats={cats} />}
        </motion.div>
      </AnimatePresence>
    </Page>
  )
}

function DayList({ list, cats }: { list: Occurrence[]; cats: ReturnType<typeof categoryMap> }) {
  if (list.length === 0) return <div className="rounded-2xl border border-dashed border-line p-4 text-center text-sm text-muted">Nothing planned. Probably free!</div>
  return <div className="space-y-2">{list.map((o) => <EventRow key={o.key} o={o} cats={cats} />)}</div>
}

function Upcoming({ occ, cats }: { occ: Occurrence[]; cats: ReturnType<typeof categoryMap> }) {
  const groups = new Map<string, Occurrence[]>()
  for (const o of occ.filter((x) => x.end >= new Date()).slice(0, 60)) {
    const k = format(o.start < new Date() ? new Date() : o.start, 'yyyy-MM')
    groups.set(k, [...(groups.get(k) ?? []), o])
  }
  if (groups.size === 0) return <div className="mt-5 text-center text-muted">No upcoming events in these categories.</div>
  return (
    <div className="mt-5 space-y-6">
      {[...groups.entries()].map(([k, list]) => (
        <div key={k}>
          <div className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">{format(new Date(k + '-01T00:00'), 'MMMM yyyy')}</div>
          <div className="space-y-2">{list.map((o) => <EventRow key={o.key} o={o} cats={cats} />)}</div>
        </div>
      ))}
    </div>
  )
}
