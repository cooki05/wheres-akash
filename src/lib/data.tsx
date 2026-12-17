import { createContext, useContext, type ReactNode } from 'react'
import type { CalendarEvent, Category, Profile, Trip, VisitedCity } from '../types'
import { DEFAULT_CATEGORIES } from './categories'
import { sampleEvents, sampleProfile, sampleTrips, sampleVisited } from './sampleData'
import { toPublicEvents } from './visibility'

export interface PublicData {
  profile: Profile
  nextDestination: string | null
  events: CalendarEvent[]
  trips: Trip[]
  visited: VisitedCity[]
  categories: Category[]
  loading: boolean
  usingSample: boolean
}

const sample: PublicData = {
  profile: sampleProfile,
  nextDestination: null,
  events: toPublicEvents(sampleEvents),
  trips: sampleTrips.filter((t) => t.isPublic),
  visited: sampleVisited,
  categories: DEFAULT_CATEGORIES,
  loading: false,
  usingSample: true,
}

const DataContext = createContext<PublicData>(sample)

/** Step 1 serves sample data. Step 2 swaps this for live Firestore reads. */
export function DataProvider({ children }: { children: ReactNode }) {
  return <DataContext.Provider value={sample}>{children}</DataContext.Provider>
}

export const usePublicData = () => useContext(DataContext)
