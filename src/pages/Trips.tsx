import { differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns'
import { lazy, Suspense } from 'react'
import { Countdown } from '../components/Countdown'
import { Page, SectionTitle } from '../components/Page'
import { usePublicData } from '../lib/data'

const TripMap = lazy(() => import('../components/TripMap'))

const CITY_COORDS: Record<string, [number, number]> = { 'New York': [40.7128, -74.006] }

export default function Trips() {
  const { trips, visited, profile } = usePublicData()
  const today = startOfDay(new Date())
  const upcoming = trips.filter((t) => parseISO(t.end) >= today).sort((a, b) => a.start.localeCompare(b.start))

  return (
    <Page title="Trips" subtitle={`${upcoming.length} upcoming · ${visited.length} cities visited`}>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-surface" />}>
        <TripMap trips={upcoming} visited={visited} home={CITY_COORDS[profile.currentCity]} />
      </Suspense>
      <div className="mt-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-lime" /> Upcoming</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-muted" /> Visited</span>
      </div>

      <SectionTitle>Upcoming</SectionTitle>
      {upcoming.length === 0 && <p className="text-muted">No trips planned yet. Check back soon.</p>}
      <div className="space-y-3">
        {upcoming.map((t, i) => {
          const start = parseISO(t.start)
          const nights = differenceInCalendarDays(parseISO(t.end), start)
          const underway = start <= today
          return (
            <div key={t.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-display text-xl font-semibold">{t.city}</div>
                  <div className="text-sm text-muted">{t.country} · {format(start, 'MMM d')} – {format(parseISO(t.end), 'MMM d, yyyy')} · {nights} night{nights === 1 ? '' : 's'}</div>
                </div>
                <span className={`chip shrink-0 px-2.5 py-1 text-xs ${underway ? 'bg-lime text-ink' : 'bg-lime/15 text-lime'}`}>
                  {underway ? 'Here now' : `${differenceInCalendarDays(start, today)}d`}
                </span>
              </div>
              {t.note && <p className="mt-2 text-sm text-white/80">{t.note}</p>}
              {i === 0 && !underway && <div className="mt-4"><Countdown target={start} /></div>}
            </div>
          )
        })}
      </div>

      <SectionTitle>Cities visited</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {visited.map((v) => (
          <span key={v.id} className="chip border border-line bg-surface text-white">
            {v.city}<span className="text-muted">· {format(parseISO(v.lastVisited), 'MMM yyyy')}</span>
          </span>
        ))}
      </div>
    </Page>
  )
}
