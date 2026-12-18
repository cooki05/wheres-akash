import type { CalendarEvent, Trip } from '../types'

/** Every trip also shows on the calendar as an all-day Travel event (built on the fly, never stored twice). */
export function tripsAsEvents(trips: Trip[]): CalendarEvent[] {
  return trips.map((t) => ({
    id: `trip_${t.id}`,
    title: `${t.city} trip`,
    category: 'travel',
    start: t.start,
    end: t.end,
    allDay: true,
    location: t.country ? `${t.city}, ${t.country}` : t.city,
    notes: t.note,
    visibility: t.isPublic ? 'public' : 'busy',
  }))
}
