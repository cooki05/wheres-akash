/**
 * SAMPLE DATA FOR TESTING ONLY.
 * Everything here is fake and is dated relative to today so the app always looks alive.
 * Before launch: remove the sample documents from Firestore (see README, "Removing sample data").
 */
import { addDays, format, nextSaturday, startOfDay } from 'date-fns'
import type { CalendarEvent, Profile, Trip, VisitedCity } from '../types'

const today = startOfDay(new Date())
const d = (offset: number) => format(addDays(today, offset), 'yyyy-MM-dd')
const at = (offset: number, hh: number, mm = 0) => {
  const x = addDays(today, offset)
  x.setHours(hh, mm, 0, 0)
  return x.toISOString()
}
const sat = Math.round((nextSaturday(today).getTime() - today.getTime()) / 86400000)

export const sampleProfile: Profile = {
  name: 'Akash',
  tagline: 'Your guess is as good as mine.',
  currentCity: 'New York',
  currentCountry: 'USA',
  currentLat: 40.7128,
  currentLng: -74.006,
  bio: 'Chasing bass drops, cheap flights and good company.',
}

export const sampleTrips: Trip[] = [
  { id: 's-trip-1', city: 'Miami', country: 'USA', lat: 25.7617, lng: -80.1918, start: d(sat + 13), end: d(sat + 16), isPublic: true, note: 'Sun, sand and a rooftop or three.' },
  { id: 's-trip-2', city: 'Mexico City', country: 'Mexico', lat: 19.4326, lng: -99.1332, start: d(40), end: d(45), isPublic: true, note: 'Tacos al pastor tour.' },
  { id: 's-trip-3', city: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lng: 4.9041, start: d(95), end: d(101), isPublic: true, note: 'Festival season warm-up.' },
  { id: 's-trip-4', city: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, start: d(150), end: d(160), isPublic: false, note: 'Private trip, hidden from visitors.' },
]

export const sampleVisited: VisitedCity[] = [
  { id: 's-v-1', city: 'London', country: 'UK', lat: 51.5072, lng: -0.1276, lastVisited: d(-60) },
  { id: 's-v-2', city: 'Barcelona', country: 'Spain', lat: 41.3874, lng: 2.1686, lastVisited: d(-120) },
  { id: 's-v-3', city: 'Chicago', country: 'USA', lat: 41.8781, lng: -87.6298, lastVisited: d(-200) },
  { id: 's-v-4', city: 'Las Vegas', country: 'USA', lat: 36.1699, lng: -115.1398, lastVisited: d(-240) },
  { id: 's-v-5', city: 'Montréal', country: 'Canada', lat: 45.5019, lng: -73.5674, lastVisited: d(-300) },
]

export const sampleEvents: CalendarEvent[] = [
  { id: 's-1', title: 'Rooftop drinks', category: 'social', start: at(2, 19), end: at(2, 23), allDay: false, location: 'Brooklyn', visibility: 'public' },
  { id: 's-2', title: 'Free all day', category: 'available', start: d(sat), end: d(sat), allDay: true, visibility: 'public' },
  { id: 's-3', title: 'Brunch with the crew', category: 'social', start: at(sat + 1, 11), end: at(sat + 1, 14), allDay: false, location: 'West Village', visibility: 'public' },
  { id: 's-4', title: 'Morning run club', category: 'fitness', start: at(1, 7), end: at(1, 8), allDay: false, location: 'Central Park', visibility: 'public', recurrence: { freq: 'weekly', until: d(120) } },
  { id: 's-5', title: 'Office days', category: 'work', start: at(3, 9), end: at(3, 17), allDay: false, visibility: 'busy', recurrence: { freq: 'weekly', until: d(120) } },
  { id: 's-6', title: 'Doctor appointment', category: 'personal', start: at(5, 15), end: at(5, 16), allDay: false, visibility: 'private' },
  { id: 's-7', title: 'Warehouse rave', category: 'concert', start: at(sat + 7, 22), end: at(sat + 8, 4), allDay: false, location: 'Bushwick', visibility: 'public' },
  { id: 's-8', title: 'Miami trip', category: 'travel', start: d(sat + 13), end: d(sat + 16), allDay: true, location: 'Miami, FL', visibility: 'public' },
  { id: 's-9', title: 'Open weekend', category: 'available', start: d(sat + 21), end: d(sat + 22), allDay: true, visibility: 'public' },
  { id: 's-10', title: 'Mexico City trip', category: 'travel', start: d(40), end: d(45), allDay: true, location: 'Mexico City', visibility: 'public' },
  { id: 's-11', title: 'Electric Sky Festival', category: 'concert', start: d(62), end: d(64), allDay: true, location: 'Las Vegas, NV', visibility: 'public' },
  { id: 's-12', title: 'Amsterdam trip', category: 'travel', start: d(95), end: d(101), allDay: true, location: 'Amsterdam', visibility: 'public' },
  { id: 's-13', title: 'Family dinner', category: 'personal', start: at(9, 18), end: at(9, 21), allDay: false, visibility: 'busy' },
  { id: 's-14', title: 'Leg day', category: 'fitness', start: at(4, 18), end: at(4, 19), allDay: false, visibility: 'public', recurrence: { freq: 'weekly', until: d(90) } },
]
