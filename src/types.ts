export type CategoryId =
  | 'travel'
  | 'concert'
  | 'social'
  | 'work'
  | 'fitness'
  | 'personal'
  | 'available'

export type Visibility = 'public' | 'busy' | 'private'

export interface Category {
  id: CategoryId
  label: string
  emoji: string
  color: string
}

export interface Recurrence {
  freq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  interval?: number
  until?: string // ISO date, inclusive
}

export interface CalendarEvent {
  id: string
  title: string
  category: CategoryId
  start: string // ISO datetime, or yyyy-MM-dd for all-day
  end: string // ISO datetime, or yyyy-MM-dd (inclusive) for all-day
  allDay: boolean
  location?: string
  notes?: string
  visibility: Visibility
  recurrence?: Recurrence
  /** Set on events that come from Google Calendar sync. Title, time, location and notes follow Google. */
  source?: { kind: 'google'; calendarId: string; calendarName?: string; eventId: string }
}

/** A single dated occurrence of an event (recurring events expand into many). */
export interface Occurrence {
  key: string
  event: CalendarEvent
  start: Date
  end: Date
}

export interface Trip {
  id: string
  city: string
  country: string
  lat: number
  lng: number
  start: string // yyyy-MM-dd
  end: string // yyyy-MM-dd
  isPublic: boolean
  note?: string
}

export interface VisitedCity {
  id: string
  city: string
  country: string
  lat: number
  lng: number
  lastVisited: string // yyyy-MM-dd
}

export interface Profile {
  name: string
  tagline: string
  currentCity: string
  currentCountry: string
  currentLat?: number
  currentLng?: number
  bio?: string
}
