import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { CalendarEvent, Category, Profile, Trip, VisitedCity } from '../types'
import { DEFAULT_CATEGORIES } from './categories'
import { firebaseReady } from './firebase'
import { sampleEvents, sampleProfile, sampleTrips, sampleVisited } from './sampleData'
import { fetchPublic } from './store'
import { tripsAsEvents } from './tripEvents'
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
  events: [...toPublicEvents(sampleEvents).filter((e) => e.category !== 'travel'), ...tripsAsEvents(sampleTrips.filter((t) => t.isPublic))],
  trips: sampleTrips.filter((t) => t.isPublic),
  visited: sampleVisited,
  categories: DEFAULT_CATEGORIES,
  loading: false,
  usingSample: true,
}

const DataContext = createContext<PublicData>(sample)

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PublicData>(firebaseReady ? { ...sample, events: [], trips: [], visited: [], loading: true, usingSample: false } : sample)

  useEffect(() => {
    if (!firebaseReady) return
    let cancelled = false
    fetchPublic()
      .then((d) => {
        if (cancelled) return
        const { nextDestination, ...profile } = d.profile ?? { ...sampleProfile, nextDestination: null }
        setData({
          profile,
          nextDestination: nextDestination ?? null,
          events: [...d.events, ...tripsAsEvents(d.trips)],
          trips: d.trips,
          visited: d.visited,
          categories: d.categories.length ? d.categories : DEFAULT_CATEGORIES,
          loading: false,
          usingSample: d.anySample,
        })
      })
      .catch((err) => {
        console.error('Could not load data', err)
        if (!cancelled) setData((prev) => ({ ...prev, loading: false }))
      })
    return () => { cancelled = true }
  }, [])

  return <DataContext.Provider value={data}>{children}</DataContext.Provider>
}

export const usePublicData = () => useContext(DataContext)
