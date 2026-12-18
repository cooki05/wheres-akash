import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DEFAULT_CATEGORIES } from '../lib/categories'
import { firebaseReady } from '../lib/firebase'
import { listAll } from '../lib/store'
import type { CalendarEvent, Category } from '../types'
import EventsAdmin from './EventsAdmin'
import ProfileAdmin from './ProfileAdmin'
import RequestsAdmin from './RequestsAdmin'
import SettingsAdmin from './SettingsAdmin'
import TripsAdmin from './TripsAdmin'
import { useAdminAuth } from './useAdminAuth'

const TABS = [
  { id: 'events', label: 'Events' },
  { id: 'trips', label: 'Trips' },
  { id: 'requests', label: 'Requests' },
  { id: 'profile', label: 'Profile' },
  { id: 'settings', label: 'Settings' },
] as const
type Tab = (typeof TABS)[number]['id']

export default function AdminApp() {
  const { user, ready, isAdmin, signIn, signOut } = useAdminAuth()
  const [tab, setTab] = useState<Tab>('events')
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES)
  const [prefill, setPrefill] = useState<Partial<CalendarEvent> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadCats = () =>
    listAll<Category & { order?: number }>('categories').then((rows) => {
      if (!rows.length) return
      const byId = Object.fromEntries(rows.map((r) => [r.id, r]))
      setCategories(DEFAULT_CATEGORIES.map((c) => ({ ...c, ...byId[c.id], id: c.id })))
    })
  useEffect(() => { if (isAdmin) loadCats().catch(() => {}) }, [isAdmin])

  const shell = (children: React.ReactNode) => (
    <main className="mx-auto min-h-screen max-w-lg px-4 pt-safe pb-28">
      <header className="flex items-center justify-between py-5">
        <Link to="/" className="font-display text-xl font-bold">Where’s Akash? <span className="text-lime">Admin</span></Link>
        {user && <button onClick={() => signOut()} className="text-sm text-muted">Sign out</button>}
      </header>
      {children}
    </main>
  )

  if (!firebaseReady) return shell(<div className="card p-6 text-muted">The admin dashboard turns on once the Firebase web config is added.</div>)
  if (!ready) return shell(<div className="h-40 animate-pulse rounded-3xl bg-surface" />)

  if (!user || !isAdmin) {
    return shell(
      <div className="card mt-10 p-8 text-center">
        <div className="text-5xl">🔐</div>
        <h1 className="mt-4 font-display text-2xl font-bold">Admin only</h1>
        <p className="mt-2 text-muted">{user ? `${user.email} doesn’t have access.` : 'Sign in with the admin Google account.'}</p>
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        {user ? (
          <button className="btn-ghost mt-6" onClick={() => signOut()}>Use a different account</button>
        ) : (
          <button className="btn-lime mt-6" onClick={() => signIn().catch((e) => { console.error(e); setError(e.code === 'auth/unauthorized-domain' ? `Sign-in isn’t enabled for ${window.location.hostname} yet (auth/unauthorized-domain).` : e.message) })}>Sign in with Google</button>
        )}
      </div>,
    )
  }

  return shell(
    <>
      <nav className="no-scrollbar -mx-4 mb-5 flex gap-1 overflow-x-auto px-4">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className="relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold">
            {tab === t.id && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-lime" />}
            <span className={`relative ${tab === t.id ? 'text-ink' : 'text-muted'}`}>{t.label}</span>
          </button>
        ))}
      </nav>
      {tab === 'events' && <EventsAdmin categories={categories} prefill={prefill} onPrefillUsed={() => setPrefill(null)} />}
      {tab === 'trips' && <TripsAdmin />}
      {tab === 'requests' && <RequestsAdmin onCreateEvent={(p) => { setPrefill(p); setTab('events') }} />}
      {tab === 'profile' && <ProfileAdmin />}
      {tab === 'settings' && <SettingsAdmin onCategoriesChanged={loadCats} />}
    </>,
  )
}
