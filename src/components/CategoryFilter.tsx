import type { Category, CategoryId } from '../types'

export function CategoryFilter({ categories, active, onToggle, onAll }: {
  categories: Category[]
  active: Set<CategoryId>
  onToggle: (id: CategoryId) => void
  onAll: () => void
}) {
  const all = active.size === categories.length
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      <button onClick={onAll} className={`chip shrink-0 border ${all ? 'border-lime bg-lime text-ink' : 'border-line bg-surface text-muted'}`}>All</button>
      {categories.map((c) => {
        const on = active.has(c.id) && !all
        return (
          <button
            key={c.id}
            onClick={() => onToggle(c.id)}
            className="chip shrink-0 border"
            style={on ? { borderColor: c.color, background: `${c.color}22`, color: 'white' } : { borderColor: 'var(--color-line)', background: 'var(--color-surface)', color: 'var(--color-muted)' }}
          >
            <span>{c.emoji}</span>{c.label}
          </button>
        )
      })}
    </div>
  )
}
