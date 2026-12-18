/**
 * Firestore layout
 *   profile/main          public read     name, tagline, currentCity, currentCountry, bio, nextDestination
 *   categories/{id}       public read     label, emoji, color, order
 *   events/{id}           admin only      full event, including private details
 *   publicEvents/{id}     public read     sanitized mirror of events (private removed, Busy Only stripped)
 *   trips/{id}            public if isPublic == true
 *   visited/{id}          public read
 *   hangoutRequests/{id}  anyone may create a pending request; only admin can read or change
 * Every doc created by the sample seeder has sample: true so it can be removed in one click.
 */
import {
  collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where, writeBatch, type DocumentData,
} from 'firebase/firestore'
import type { CalendarEvent, Category, Profile, Trip, VisitedCity } from '../types'
import { db } from './firebase'
import { toPublicEvents } from './visibility'

const must = () => {
  if (!db) throw new Error('Firebase is not configured')
  return db
}

const clean = <T extends object>(o: T): DocumentData =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))

// ---------- public reads ----------
export async function fetchPublic() {
  const d = must()
  const [profile, cats, events, trips, visited] = await Promise.all([
    getDoc(doc(d, 'profile', 'main')),
    getDocs(collection(d, 'categories')),
    getDocs(collection(d, 'publicEvents')),
    getDocs(query(collection(d, 'trips'), where('isPublic', '==', true))),
    getDocs(collection(d, 'visited')),
  ])
  const anySample = [events, trips, visited].some((s) => s.docs.some((x) => x.data().sample))
  return {
    profile: profile.exists() ? (profile.data() as Profile & { nextDestination?: string | null }) : null,
    categories: cats.docs.map((x) => ({ id: x.id, ...x.data() }) as Category & { order?: number }).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    events: events.docs.map((x) => ({ ...x.data(), id: x.id }) as CalendarEvent),
    trips: trips.docs.map((x) => ({ ...x.data(), id: x.id }) as Trip),
    visited: visited.docs.map((x) => ({ ...x.data(), id: x.id }) as VisitedCity).sort((a, b) => b.lastVisited.localeCompare(a.lastVisited)),
    anySample,
  }
}

// ---------- admin ----------
export async function listAll<T>(name: 'events' | 'trips' | 'visited' | 'categories'): Promise<(T & { id: string; sample?: boolean })[]> {
  const snap = await getDocs(collection(must(), name))
  return snap.docs.map((x) => ({ ...(x.data() as T), id: x.id }))
}

export async function saveEvent(e: CalendarEvent, sample = false) {
  const d = must()
  const batch = writeBatch(d)
  batch.set(doc(d, 'events', e.id), clean({ ...e, sample, updatedAt: serverTimestamp() }))
  const pub = toPublicEvents([e])[0]
  if (pub) batch.set(doc(d, 'publicEvents', e.id), clean({ ...pub, sample }))
  else batch.delete(doc(d, 'publicEvents', e.id))
  await batch.commit()
}

/** Rebuild every public calendar entry from the admin copy (e.g. after a visibility rule changes). */
export async function republishAllEvents(): Promise<number> {
  const d = must()
  const snap = await getDocs(collection(d, 'events'))
  for (const x of snap.docs) {
    const { sample, updatedAt: _u, ...e } = x.data() as CalendarEvent & { sample?: boolean; updatedAt?: unknown }
    const pub = toPublicEvents([{ ...e, id: x.id }])[0]
    if (pub) await setDoc(doc(d, 'publicEvents', x.id), clean({ ...pub, sample: !!sample }))
    else await deleteDoc(doc(d, 'publicEvents', x.id))
  }
  return snap.size
}

export async function deleteEvent(id: string) {
  const d = must()
  const batch = writeBatch(d)
  batch.delete(doc(d, 'events', id))
  batch.delete(doc(d, 'publicEvents', id))
  await batch.commit()
}

export const saveTrip = (t: Trip, sample = false) => setDoc(doc(must(), 'trips', t.id), clean({ ...t, sample }))
export const deleteTrip = (id: string) => deleteDoc(doc(must(), 'trips', id))
export const saveVisited = (v: VisitedCity, sample = false) => setDoc(doc(must(), 'visited', v.id), clean({ ...v, sample }))
export const deleteVisited = (id: string) => deleteDoc(doc(must(), 'visited', id))
export const saveCategory = (c: Category, order: number) => setDoc(doc(must(), 'categories', c.id), clean({ label: c.label, emoji: c.emoji, color: c.color, order }))
export const saveProfile = (p: Profile & { nextDestination?: string | null }) => setDoc(doc(must(), 'profile', 'main'), clean(p))
export async function loadProfile() {
  const s = await getDoc(doc(must(), 'profile', 'main'))
  return s.exists() ? (s.data() as Profile & { nextDestination?: string | null }) : null
}

export const newId = () => doc(collection(must(), 'events')).id

// ---------- sample data ----------
export async function seedSampleData(data: { events: CalendarEvent[]; trips: Trip[]; visited: VisitedCity[] }) {
  for (const e of data.events) await saveEvent(e, true)
  await Promise.all([...data.trips.map((t) => saveTrip(t, true)), ...data.visited.map((v) => saveVisited(v, true))])
}

export async function removeSampleData(): Promise<number> {
  const d = must()
  let count = 0
  for (const name of ['events', 'publicEvents', 'trips', 'visited']) {
    const snap = await getDocs(query(collection(d, name), where('sample', '==', true)))
    const batch = writeBatch(d)
    snap.docs.forEach((x) => batch.delete(x.ref))
    await batch.commit()
    if (name !== 'publicEvents') count += snap.size
  }
  return count
}
