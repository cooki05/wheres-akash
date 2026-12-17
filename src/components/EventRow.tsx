import { format, isSameDay } from 'date-fns'
import type { Category, CategoryId, Occurrence } from '../types'
import { BUSY_COLOR } from '../lib/categories'

export function formatWhen(o: Occurrence): string {
  const { start, end, event } = o
  if (event.allDay) {
    return isSameDay(start, end) ? `${format(start, 'EEE, MMM d')} · All day` : `${format(start, 'MMM d')} – ${format(end, 'MMM d')}`
  }
  return isSameDay(start, end)
    ? `${format(start, 'EEE, MMM d · h:mm a')} – ${format(end, 'h:mm a')}`
    : `${format(start, 'MMM d, h:mm a')} – ${format(end, 'MMM d, h:mm a')}`
}

export function EventRow({ o, cats }: { o: Occurrence; cats: Record<CategoryId, Category> }) {
  const busy = o.event.visibility === 'busy'
  const cat = cats[o.event.category]
  const color = busy ? BUSY_COLOR : cat?.color
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl" style={{ background: `${color}22` }}>
        {busy ? '⏳' : cat?.emoji}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{o.event.title}</div>
        <div className="truncate text-sm text-muted">
          {formatWhen(o)}
          {o.event.location && !busy ? ` · ${o.event.location}` : ''}
        </div>
      </div>
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
    </div>
  )
}
