import { doc, getDoc, setDoc, type Timestamp } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { formatDistanceToNow } from 'date-fns'
import { useEffect, useState } from 'react'
import { db, functions } from '../lib/firebase'
import type { Category } from '../types'
import { Segmented, Toggle } from './ui'

interface Status { connected?: boolean; email?: string | null; lastSyncAt?: Timestamp; lastError?: string | null; syncedCount?: number }
interface Choice { id: string; name: string; category: string }
interface Settings { calendars: Choice[]; defaultVisibility: 'busy' | 'private'; skipFree?: boolean }
interface GCal { id: string; name: string; primary: boolean; color: string | null }

const call = <I, O>(name: string) => httpsCallable<I, O>(functions!, name)
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))
const REASONS: Record<string, string> = {
  access_denied: 'You cancelled the Google permission screen.',
  calendar_permission_not_granted: 'Calendar access wasn’t ticked on the Google screen. Try again and allow it.',
  no_refresh_token: 'Google didn’t return a long-lived token. Remove Where’s Akash from your Google account’s third-party access, then connect again.',
  expired: 'That took more than 10 minutes. Try again.',
}

export default function GoogleCalendarAdmin({ categories }: { categories: Category[] }) {
  const [status, setStatus] = useState<Status | null>(null)
  const [settings, setSettings] = useState<Settings>({ calendars: [], defaultVisibility: 'private', skipFree: true })
  const [available, setAvailable] = useState<GCal[] | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [working, setWorking] = useState<string | null>(null)

  const load = async () => {
    if (!db) return
    const [st, se] = await Promise.all([getDoc(doc(db, 'private', 'gcalStatus')), getDoc(doc(db, 'private', 'gcalSettings'))])
    setStatus((st.data() as Status) ?? {})
    if (se.exists()) setSettings({ skipFree: true, ...(se.data() as Settings) })
  }

  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const result = q.get('gcal')
    if (result === 'connected') setMsg({ ok: true, text: 'Google Calendar connected. Pick the calendars to sync below.' })
    if (result === 'error') setMsg({ ok: false, text: REASONS[q.get('reason') ?? ''] ?? `Couldn’t connect (${q.get('reason')}).` })
    if (result) history.replaceState(null, '', location.pathname)
    load().catch((e) => setMsg({ ok: false, text: errText(e) }))
  }, [])

  useEffect(() => {
    if (!status?.connected) return
    call<void, { calendars: GCal[] }>('gcalListCalendars')()
      .then((r) => setAvailable(r.data.calendars))
      .catch((e) => setMsg({ ok: false, text: errText(e) }))
  }, [status?.connected])

  const run = async (label: string, fn: () => Promise<void>) => {
    setWorking(label); setMsg(null)
    try { await fn() } catch (e) { setMsg({ ok: false, text: errText(e) }) }
    setWorking(null)
  }

  const connect = () => run('connect', async () => {
    const r = await call<{ origin: string }, { url: string }>('gcalAuthUrl')({ origin: location.origin })
    location.assign(r.data.url)
  })

  const save = () => run('save', async () => {
    await setDoc(doc(db!, 'private', 'gcalSettings'), settings)
    const r = await call<void, { updated?: number; removed?: number; total?: number }>('gcalSyncNow')()
    setMsg({ ok: true, text: `Saved and synced: ${r.data.total ?? 0} events (${r.data.updated ?? 0} updated, ${r.data.removed ?? 0} removed).` })
    await load()
  })

  const syncNow = () => run('sync', async () => {
    const r = await call<void, { total?: number }>('gcalSyncNow')()
    setMsg({ ok: true, text: `Synced ${r.data.total ?? 0} events.` })
    await load()
  })

  const disconnect = () => {
    if (!confirm('Disconnect Google Calendar? Synced events are removed from your site. Events you added yourself are not touched.')) return
    run('disconnect', async () => {
      const r = await call<{ removeEvents: boolean }, { removed: number }>('gcalDisconnect')({ removeEvents: true })
      setAvailable(null)
      setMsg({ ok: true, text: `Disconnected${r.data.removed ? ` and removed ${r.data.removed} events` : ''}.` })
      await load()
    })
  }

  const toggleCal = (c: GCal) => {
    const on = settings.calendars.some((x) => x.id === c.id)
    setSettings({ ...settings, calendars: on ? settings.calendars.filter((x) => x.id !== c.id) : [...settings.calendars, { id: c.id, name: c.name, category: 'personal' }] })
  }
  const setCat = (id: string, category: string) =>
    setSettings({ ...settings, calendars: settings.calendars.map((x) => (x.id === id ? { ...x, category } : x)) })

  if (!functions) return null

  return (
    <section>
      <h3 className="mb-1 font-display text-lg font-semibold">Google Calendar</h3>
      {msg && <p className={`mb-3 rounded-2xl px-4 py-3 text-sm ${msg.ok ? 'bg-lime/10 text-lime' : 'bg-red-500/10 text-red-300'}`}>{msg.text}</p>}

      {status === null ? <div className="h-20 animate-pulse rounded-2xl bg-surface-2" /> : !status.connected ? (
        <>
          <p className="mb-3 text-sm text-muted">Connect your Google Calendar to bring your events in automatically every 15 minutes. Synced events stay hidden or show as “Busy” until you choose to share one.</p>
          {status.lastError && <p className="mb-3 text-sm text-red-300">{status.lastError}</p>}
          <button className="btn-lime w-full" disabled={!!working} onClick={connect}>{working === 'connect' ? 'Opening Google…' : 'Connect Google Calendar'}</button>
        </>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-surface-2 p-4 text-sm">
            <div className="font-semibold">Connected{status.email ? ` as ${status.email}` : ''}</div>
            <div className="text-muted">
              {status.lastSyncAt ? `Last synced ${formatDistanceToNow(status.lastSyncAt.toDate(), { addSuffix: true })}` : 'Not synced yet'}
              {typeof status.syncedCount === 'number' ? ` · ${status.syncedCount} events` : ''}
            </div>
            {status.lastError && <div className="mt-2 text-red-300">{status.lastError}</div>}
          </div>

          <div>
            <span className="label">Calendars to sync</span>
            {available === null ? <div className="h-16 animate-pulse rounded-2xl bg-surface-2" /> : (
              <div className="space-y-2">
                {available.map((c) => {
                  const chosen = settings.calendars.find((x) => x.id === c.id)
                  return (
                    <div key={c.id} className="rounded-2xl bg-surface-2 p-3">
                      <label className="flex cursor-pointer items-center gap-3">
                        <input type="checkbox" className="h-5 w-5 accent-[var(--color-lime)]" checked={!!chosen} onChange={() => toggleCal(c)} />
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: c.color ?? '#888' }} />
                        <span className="min-w-0 flex-1 truncate">{c.name}{c.primary && <span className="ml-2 text-xs text-muted">main</span>}</span>
                      </label>
                      {chosen && (
                        <select className="input mt-2" value={chosen.category} onChange={(e) => setCat(c.id, e.target.value)} aria-label={`Category for ${c.name}`}>
                          {categories.map((k) => <option key={k.id} value={k.id}>{k.emoji} {k.label}</option>)}
                        </select>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div>
            <span className="label">New synced events show as</span>
            <Segmented value={settings.defaultVisibility} onChange={(v) => setSettings({ ...settings, defaultVisibility: v })} options={[{ value: 'busy', label: 'Busy only' }, { value: 'private', label: 'Private' }]} />
            <p className="mt-1 text-xs text-muted">Nothing is made Public automatically. Open an event under Events to share its details. Events marked private in Google can never be made Public.</p>
          </div>

          <Toggle label="Skip events marked “Free” in Google" checked={!!settings.skipFree} onChange={(v) => setSettings({ ...settings, skipFree: v })} />

          <button className="btn-lime w-full" disabled={!!working} onClick={save}>{working === 'save' ? 'Saving and syncing…' : 'Save and sync'}</button>
          <div className="grid grid-cols-2 gap-3">
            <button className="btn-ghost" disabled={!!working} onClick={syncNow}>{working === 'sync' ? 'Syncing…' : 'Sync now'}</button>
            <button className="btn-ghost text-red-300" disabled={!!working} onClick={disconnect}>Disconnect</button>
          </div>
        </div>
      )}
    </section>
  )
}
