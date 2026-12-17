import { addDays, addMonths, addWeeks, addYears, endOfDay, isAfter, isBefore, parseISO, startOfDay } from 'date-fns'
import type { CalendarEvent, Occurrence } from '../types'

const MAX_OCCURRENCES = 1000

function parseBounds(e: CalendarEvent): { start: Date; end: Date } {
  if (e.allDay) {
    return { start: startOfDay(parseISO(e.start)), end: endOfDay(parseISO(e.end)) }
  }
  return { start: parseISO(e.start), end: parseISO(e.end) }
}

function step(date: Date, freq: NonNullable<CalendarEvent['recurrence']>['freq'], n: number): Date {
  switch (freq) {
    case 'daily': return addDays(date, n)
    case 'weekly': return addWeeks(date, n)
    case 'monthly': return addMonths(date, n)
    case 'yearly': return addYears(date, n)
  }
}

/** Expand events (including recurring ones) into occurrences overlapping [from, to]. */
export function expandEvents(events: CalendarEvent[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = []
  for (const event of events) {
    const { start, end } = parseBounds(event)
    const duration = end.getTime() - start.getTime()
    if (!event.recurrence) {
      if (!isAfter(start, to) && !isBefore(end, from)) out.push({ key: event.id, event, start, end })
      continue
    }
    const { freq, interval = 1, until } = event.recurrence
    const untilDate = until ? endOfDay(parseISO(until)) : to
    for (let i = 0; i < MAX_OCCURRENCES; i++) {
      const s = step(start, freq, i * interval)
      if (isAfter(s, to) || isAfter(s, untilDate)) break
      const e = new Date(s.getTime() + duration)
      if (!isBefore(e, from)) out.push({ key: `${event.id}:${i}`, event, start: s, end: e })
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime())
}

export function occursOn(o: Occurrence, day: Date): boolean {
  return !isAfter(o.start, endOfDay(day)) && !isBefore(o.end, startOfDay(day))
}
