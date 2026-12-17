import { addDays, format, parseISO, startOfDay } from 'date-fns'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Countdown } from '../components/Countdown'
import { EventRow } from '../components/EventRow'
import { ArrowIcon, PinIcon } from '../components/Icons'
import { Page, SectionTitle } from '../components/Page'
import { ShareButton } from '../components/ShareButton'
import { dayStatus, upcomingWeekend } from '../lib/availability'
import { categoryMap } from '../lib/categories'
import { usePublicData } from '../lib/data'
import { expandEvents } from '../lib/recurrence'

const statusStyle = {
  available: { label: 'Free', cls: 'bg-lime text-ink' },
  open: { label: 'Probably free', cls: 'bg-lime/15 text-lime' },
  busy: { label: 'Busy', cls: 'bg-surface-2 text-muted' },
}

export default function Home() {
  const { profile, nextDestination, events, trips, categories } = usePublicData()
  const cats = categoryMap(categories)
  const now = new Date()

  const occ = useMemo(() => expandEvents(events, now, addDays(now, 365)), [events]) // eslint-disable-line react-hooks/exhaustive-deps
  const nextEvent = occ.find((o) => o.start > now && o.event.category !== 'available' && o.event.visibility === 'public')
  const nextTrip = [...trips].filter((t) => parseISO(t.end) >= startOfDay(now)).sort((a, b) => a.start.localeCompare(b.start))[0]
  const nextBig = occ.find((o) => o.start > now && (o.event.category === 'travel' || o.event.category === 'concert') && o.event.visibility === 'public')
  const destination = nextDestination ?? (nextTrip ? `${nextTrip.city}, ${nextTrip.country}` : null)
  const weekend = upcomingWeekend(now)

  return (
    <Page>
      <section className="pt-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-lime">Where’s {profile.name}?</p>
        <h1 className="mt-2 font-display text-[2.6rem] font-bold leading-[1.05] tracking-tight">{profile.tagline}</h1>
        {profile.bio && <p className="mt-3 text-muted">{profile.bio}</p>}
      </section>

      <section className="mt-6 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted"><PinIcon className="h-4 w-4 text-lime" /> Right now</div>
          <div className="mt-2 font-display text-xl font-semibold leading-tight">{profile.currentCity}</div>
          <div className="text-sm text-muted">{profile.currentCountry}</div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted"><ArrowIcon className="h-4 w-4 text-lime" /> Next stop</div>
          <div className="mt-2 font-display text-xl font-semibold leading-tight">{destination?.split(',')[0] ?? 'TBD'}</div>
          <div className="text-sm text-muted">{nextTrip ? format(parseISO(nextTrip.start), 'MMM d') : 'Stay tuned'}</div>
        </div>
      </section>

      {nextBig && (
        <section className="card mt-3 overflow-hidden p-4" style={{ background: 'radial-gradient(120% 120% at 100% 0%, rgba(198,255,0,.14), transparent 55%), var(--color-surface)' }}>
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium uppercase tracking-wider text-muted">Countdown</div>
            <span className="text-lg">{cats[nextBig.event.category]?.emoji}</span>
          </div>
          <div className="mt-1 font-display text-2xl font-semibold">{nextBig.event.title}</div>
          <div className="mb-4 text-sm text-muted">{format(nextBig.start, 'EEEE, MMMM d')}{nextBig.event.location ? ` · ${nextBig.event.location}` : ''}</div>
          <Countdown target={nextBig.start} />
        </section>
      )}

      <SectionTitle right={<Link to="/hang-out" className="text-sm font-semibold text-lime">Make plans</Link>}>This weekend</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {weekend.map((day) => {
          const s = statusStyle[dayStatus(occ, day)]
          return (
            <div key={day.toISOString()} className="card p-4">
              <div className="text-sm text-muted">{format(day, 'EEEE')}</div>
              <div className="font-display text-2xl font-semibold">{format(day, 'MMM d')}</div>
              <span className={`chip mt-3 px-2.5 py-1 text-xs ${s.cls}`}>{s.label}</span>
            </div>
          )
        })}
      </div>

      {nextEvent && (
        <>
          <SectionTitle right={<Link to="/calendar" className="text-sm font-semibold text-lime">Full calendar</Link>}>Up next</SectionTitle>
          <EventRow o={nextEvent} cats={cats} />
        </>
      )}

      <div className="mt-8"><ShareButton /></div>
    </Page>
  )
}
