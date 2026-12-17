import type { Category, CategoryId } from '../types'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'travel', label: 'Travel', emoji: '✈️', color: '#38bdf8' },
  { id: 'concert', label: 'Concerts & Festivals', emoji: '🎧', color: '#e879f9' },
  { id: 'social', label: 'Social Plans', emoji: '🍻', color: '#fbbf24' },
  { id: 'work', label: 'Work', emoji: '💼', color: '#94a3b8' },
  { id: 'fitness', label: 'Fitness', emoji: '🏋️', color: '#fb7185' },
  { id: 'personal', label: 'Personal', emoji: '📌', color: '#a78bfa' },
  { id: 'available', label: 'Available', emoji: '🟢', color: '#c6ff00' },
]

export const BUSY_COLOR = '#52525b'

export function categoryMap(categories: Category[]): Record<CategoryId, Category> {
  return Object.fromEntries(categories.map((c) => [c.id, c])) as Record<CategoryId, Category>
}
