import type { CalendarEvent } from '../types'

/**
 * What a public visitor may see. Private events are dropped entirely.
 * Busy Only events keep their time but lose every detail, including their real category
 * (shown as Personal, or Available if it is an availability block).
 * (In production the database enforces the same rule; this is a second layer.)
 */
export function toPublicEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events
    .filter((e) => e.visibility !== 'private')
    .map((e) =>
      e.visibility === 'busy'
        ? { id: e.id, title: 'Busy', category: e.category === 'available' ? 'available' : 'personal', start: e.start, end: e.end, allDay: e.allDay, visibility: 'busy', recurrence: e.recurrence }
        : stripSource(e),
    )
}

/** Sync metadata (e.g. the Google calendar's id, often an email address) never goes public. */
function stripSource(e: CalendarEvent): CalendarEvent {
  const { source: _source, ...rest } = e
  return rest
}
