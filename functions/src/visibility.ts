/**
 * Server copy of src/lib/visibility.ts: what a public visitor may see.
 * Private events are dropped. Busy Only events keep their time and lose every detail,
 * including their real category.
 */
export type Visibility = 'public' | 'busy' | 'private'

export interface EventDoc {
  title: string
  category: string
  start: string
  end: string
  allDay: boolean
  location?: string
  notes?: string
  visibility: Visibility
}

export function toPublic(e: EventDoc): Record<string, unknown> | null {
  if (e.visibility === 'private') return null
  if (e.visibility === 'busy') {
    return { title: 'Busy', category: e.category === 'available' ? 'available' : 'personal', start: e.start, end: e.end, allDay: e.allDay, visibility: 'busy' }
  }
  const out: Record<string, unknown> = { title: e.title, category: e.category, start: e.start, end: e.end, allDay: e.allDay, visibility: 'public' }
  if (e.location) out.location = e.location
  if (e.notes) out.notes = e.notes
  return out
}
