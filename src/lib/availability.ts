import { addDays, endOfDay, isSaturday, nextSaturday, startOfDay } from 'date-fns'
import type { Occurrence } from '../types'
import { occursOn } from './recurrence'

export type DayStatus = 'available' | 'busy' | 'open'

/** available: marked free. busy: has plans. open: nothing scheduled. */
export function dayStatus(occurrences: Occurrence[], day: Date): DayStatus {
  const todays = occurrences.filter((o) => occursOn(o, day))
  if (todays.some((o) => o.event.category === 'available')) return 'available'
  const blocking = todays.filter((o) => o.event.category !== 'fitness')
  if (blocking.length === 0) return 'open'
  // A short evening plan still leaves the day mostly free, but we keep it simple: any plan = busy.
  return 'busy'
}

export function upcomingWeekend(now = new Date()): Date[] {
  const sat = isSaturday(now) ? startOfDay(now) : nextSaturday(startOfDay(now))
  return [sat, addDays(sat, 1)]
}

export function weekendRange(now = new Date()): [Date, Date] {
  const [sat, sun] = upcomingWeekend(now)
  return [sat, endOfDay(sun)]
}
