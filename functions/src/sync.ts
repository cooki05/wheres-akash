import { createHash } from 'node:crypto'
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore'
import { decrypt } from './crypto.js'
import { listEvents, oauthClient, type GEvent } from './google.js'
import { toPublic, type EventDoc, type Visibility } from './visibility.js'

/**
 * Firestore layout for sync
 *   serverOnly/googleCalendar   encrypted refresh token. No client rule matches, so only the server can read it.
 *   private/gcalSettings        admin-editable: which calendars to sync, default category and visibility
 *   private/gcalStatus          written by the server: connected account, last sync time, last error
 *   events/gcal_*               synced events (admin only), plus the usual publicEvents mirror
 * Synced events never start as Public. The admin chooses Busy only or Private as the default,
 * and can make individual events Public from the dashboard. That choice survives later syncs.
 */
export interface CalendarChoice { id: string; name: string; category: string }
export interface GcalSettings { calendars: CalendarChoice[]; defaultVisibility: Exclude<Visibility, 'public'>; skipFree?: boolean }

export const TOKEN_DOC = 'serverOnly/googleCalendar'
export const SETTINGS_DOC = 'private/gcalSettings'
export const STATUS_DOC = 'private/gcalStatus'

const PAST_DAYS = 30
const FUTURE_DAYS = 365

const docId = (calendarId: string, eventId: string) =>
  `gcal_${createHash('sha256').update(calendarId).digest('hex').slice(0, 10)}_${eventId}`.slice(0, 1400)

const minusOneDay = (ymd: string) => {
  const d = new Date(`${ymd}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/** Google's event -> our event fields (everything except visibility and category). */
export function mapEvent(g: GEvent): Pick<EventDoc, 'title' | 'start' | 'end' | 'allDay' | 'location' | 'notes'> | null {
  if (!g.start || !g.end) return null
  if (g.start.date && g.end.date) {
    // Google's all-day end date is exclusive; ours is inclusive.
    const end = minusOneDay(g.end.date)
    return { title: g.summary?.trim() || '(No title)', start: g.start.date, end: end < g.start.date ? g.start.date : end, allDay: true, location: g.location, notes: g.description }
  }
  if (!g.start.dateTime || !g.end.dateTime) return null
  return {
    title: g.summary?.trim() || '(No title)',
    start: new Date(g.start.dateTime).toISOString(),
    end: new Date(g.end.dateTime).toISOString(),
    allDay: false,
    location: g.location,
    notes: g.description,
  }
}

const clean = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))

export async function runSync(secrets: { clientId: string; clientSecret: string; tokenKey: string }, db: Firestore = getFirestore()) {
  const [tokenSnap, settingsSnap] = await Promise.all([db.doc(TOKEN_DOC).get(), db.doc(SETTINGS_DOC).get()])
  if (!tokenSnap.exists) return { skipped: 'not connected' as const }
  const settings = (settingsSnap.data() ?? { calendars: [], defaultVisibility: 'private' }) as GcalSettings
  const defaultVisibility: Visibility = settings.defaultVisibility === 'busy' ? 'busy' : 'private'

  const client = oauthClient(secrets.clientId, secrets.clientSecret)
  client.setCredentials({ refresh_token: decrypt(tokenSnap.get('refreshToken'), secrets.tokenKey) })

  const now = Date.now()
  const timeMin = new Date(now - PAST_DAYS * 86400_000)
  const timeMax = new Date(now + FUTURE_DAYS * 86400_000)

  try {
    const existing = await db.collection('events').where('source.kind', '==', 'google').get()
    const byId = new Map(existing.docs.map((d) => [d.id, d]))
    const seen = new Set<string>()
    let writes = 0

    let batch = db.batch()
    let pending = 0
    const flush = async () => { if (pending) { await batch.commit(); batch = db.batch(); pending = 0 } }
    const queue = async (fn: (b: FirebaseFirestore.WriteBatch) => void, ops: number) => {
      if (pending + ops > 450) await flush()
      fn(batch)
      pending += ops
    }

    for (const cal of settings.calendars ?? []) {
      const items = await listEvents(client, cal.id, timeMin, timeMax)
      for (const g of items) {
        if (g.status === 'cancelled') continue
        if (settings.skipFree && g.transparency === 'transparent') continue
        const mapped = mapEvent(g)
        if (!mapped) continue
        const id = docId(cal.id, g.id)
        seen.add(id)
        const prev = byId.get(id)?.data()
        // Keep what the admin chose in the dashboard. Events marked private in Google can never be made public.
        let visibility: Visibility = (prev?.visibility as Visibility | undefined) ?? defaultVisibility
        if ((g.visibility === 'private' || g.visibility === 'confidential') && visibility === 'public') visibility = 'busy'
        const category = (prev?.category as string | undefined) ?? cal.category ?? 'personal'
        const full: EventDoc = { ...mapped, visibility, category }
        const unchanged = prev && (['title', 'start', 'end', 'allDay', 'location', 'notes', 'visibility', 'category'] as const)
          .every((k) => (prev[k] ?? null) === (full[k] ?? null))
        if (unchanged) continue
        const pub = toPublic(full)
        await queue((b) => {
          b.set(db.collection('events').doc(id), clean({
            ...full,
            source: { kind: 'google', calendarId: cal.id, calendarName: cal.name, eventId: g.id },
            updatedAt: FieldValue.serverTimestamp(),
          }))
          if (pub) b.set(db.collection('publicEvents').doc(id), clean(pub))
          else b.delete(db.collection('publicEvents').doc(id))
        }, 2)
        writes++
      }
    }

    // Remove events deleted in Google or from calendars no longer selected. Past events that
    // simply fell out of the sync window stay as history.
    let removed = 0
    for (const [id, snap] of byId) {
      if (seen.has(id)) continue
      const d = snap.data()
      const stillSelected = (settings.calendars ?? []).some((c) => c.id === d.source?.calendarId)
      const endedLongAgo = typeof d.end === 'string' && d.end < timeMin.toISOString().slice(0, 10)
      if (stillSelected && endedLongAgo) continue
      await queue((b) => { b.delete(snap.ref); b.delete(db.collection('publicEvents').doc(id)) }, 2)
      removed++
    }
    await flush()

    await db.doc(STATUS_DOC).set({ lastSyncAt: FieldValue.serverTimestamp(), lastError: null, lastChanges: writes + removed, syncedCount: seen.size }, { merge: true })
    return { updated: writes, removed, total: seen.size }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const revoked = /invalid_grant/i.test(msg)
    await db.doc(STATUS_DOC).set({
      lastErrorAt: FieldValue.serverTimestamp(),
      lastError: revoked ? 'Google access was revoked or expired. Reconnect Google Calendar.' : msg.slice(0, 500),
      ...(revoked ? { connected: false } : {}),
    }, { merge: true })
    throw e
  }
}

/** Delete every synced event (used when disconnecting with "remove synced events"). */
export async function removeSyncedEvents(db: Firestore = getFirestore()) {
  const snap = await db.collection('events').where('source.kind', '==', 'google').get()
  for (let i = 0; i < snap.docs.length; i += 200) {
    const b = db.batch()
    for (const d of snap.docs.slice(i, i + 200)) { b.delete(d.ref); b.delete(db.collection('publicEvents').doc(d.id)) }
    await b.commit()
  }
  return snap.size
}
