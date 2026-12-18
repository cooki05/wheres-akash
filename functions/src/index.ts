import { randomBytes } from 'node:crypto'
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { defineSecret } from 'firebase-functions/params'
import { HttpsError, onCall, onRequest } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { setGlobalOptions } from 'firebase-functions/v2'
import { isAdminToken } from './admins.js'
import { encrypt, decrypt } from './crypto.js'
import { SCOPES, callbackUrl, listCalendars, oauthClient } from './google.js'
import { STATUS_DOC, TOKEN_DOC, removeSyncedEvents, runSync } from './sync.js'

initializeApp()
const REGION = 'us-central1'
setGlobalOptions({ region: REGION, maxInstances: 2 })

const GOOGLE_CLIENT_ID = defineSecret('GOOGLE_CLIENT_ID')
const GOOGLE_CLIENT_SECRET = defineSecret('GOOGLE_CLIENT_SECRET')
const GCAL_TOKEN_KEY = defineSecret('GCAL_TOKEN_KEY')
const secrets = [GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GCAL_TOKEN_KEY]

const projectId = () => process.env.GCLOUD_PROJECT ?? process.env.GOOGLE_CLOUD_PROJECT ?? 'wheres-akash'
const redirectUri = () => callbackUrl(projectId(), REGION)
const secretValues = () => ({ clientId: GOOGLE_CLIENT_ID.value(), clientSecret: GOOGLE_CLIENT_SECRET.value(), tokenKey: GCAL_TOKEN_KEY.value() })

// Where the admin may be sent back to after connecting.
const ALLOWED_ORIGINS = [
  'https://wheresakash.com',
  'https://www.wheresakash.com',
  'https://wheres-akash.web.app',
  'https://wheres-akash.firebaseapp.com',
  'http://localhost:5173',
]
const PREVIEW_ORIGIN = /^https:\/\/wheres-akash--[a-z0-9-]+\.web\.app$/

const requireAdmin = (auth: { token: Record<string, unknown> } | undefined) => {
  if (!isAdminToken(auth?.token as { email?: string; email_verified?: boolean })) throw new HttpsError('permission-denied', 'Admin only')
}

/** Step 1: the dashboard asks for a Google consent URL. */
export const gcalAuthUrl = onCall({ secrets }, async (req) => {
  requireAdmin(req.auth)
  const origin = String((req.data as { origin?: string })?.origin ?? '')
  if (!ALLOWED_ORIGINS.includes(origin) && !PREVIEW_ORIGIN.test(origin)) throw new HttpsError('invalid-argument', 'Unknown origin')
  const state = randomBytes(24).toString('hex')
  await getFirestore().doc(`serverOnly/oauthState_${state}`).set({ uid: req.auth!.uid, origin, expiresAt: Date.now() + 10 * 60_000 })
  const url = oauthClient(GOOGLE_CLIENT_ID.value(), GOOGLE_CLIENT_SECRET.value(), redirectUri()).generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: false,
    scope: SCOPES,
    state,
  })
  return { url }
})

/** Step 2: Google sends the admin back here with a one-time code. */
export const gcalOauthCallback = onRequest({ secrets }, async (req, res) => {
  const db = getFirestore()
  const state = String(req.query.state ?? '')
  const fail = (origin: string, why: string) => res.redirect(302, `${origin}/admin?gcal=error&reason=${encodeURIComponent(why)}`)
  if (!/^[a-f0-9]{48}$/.test(state)) { res.status(400).send('Invalid request'); return }
  const ref = db.doc(`serverOnly/oauthState_${state}`)
  const snap = await ref.get()
  if (!snap.exists) { res.status(400).send('This link has expired. Go back to the admin page and try again.'); return }
  await ref.delete()
  const { origin, expiresAt } = snap.data() as { origin: string; expiresAt: number }
  if (Date.now() > expiresAt) return fail(origin, 'expired')
  if (req.query.error) return fail(origin, String(req.query.error))
  const code = String(req.query.code ?? '')
  if (!code) return fail(origin, 'missing_code')

  try {
    const client = oauthClient(GOOGLE_CLIENT_ID.value(), GOOGLE_CLIENT_SECRET.value(), redirectUri())
    const { tokens } = await client.getToken(code)
    if (!tokens.refresh_token) return fail(origin, 'no_refresh_token')
    if (!tokens.scope?.includes('calendar.readonly')) return fail(origin, 'calendar_permission_not_granted')
    let email: string | null = null
    if (tokens.id_token) {
      const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: GOOGLE_CLIENT_ID.value() })
      email = ticket.getPayload()?.email ?? null
    }
    await db.doc(TOKEN_DOC).set({ refreshToken: encrypt(tokens.refresh_token, GCAL_TOKEN_KEY.value()), connectedAt: FieldValue.serverTimestamp() })
    await db.doc(STATUS_DOC).set({ connected: true, email, connectedAt: FieldValue.serverTimestamp(), lastError: null }, { merge: true })
    res.redirect(302, `${origin}/admin?gcal=connected`)
  } catch (e) {
    console.error('OAuth exchange failed', e)
    fail(origin, 'exchange_failed')
  }
})

/** The dashboard's calendar picker. */
export const gcalListCalendars = onCall({ secrets }, async (req) => {
  requireAdmin(req.auth)
  const snap = await getFirestore().doc(TOKEN_DOC).get()
  if (!snap.exists) throw new HttpsError('failed-precondition', 'Google Calendar is not connected')
  const client = oauthClient(GOOGLE_CLIENT_ID.value(), GOOGLE_CLIENT_SECRET.value())
  client.setCredentials({ refresh_token: decrypt(snap.get('refreshToken'), GCAL_TOKEN_KEY.value()) })
  const cals = await listCalendars(client)
  return { calendars: cals.map((c) => ({ id: c.id, name: c.summary, primary: !!c.primary, color: c.backgroundColor ?? null })) }
})

export const gcalSyncNow = onCall({ secrets, timeoutSeconds: 300 }, async (req) => {
  requireAdmin(req.auth)
  try {
    return await runSync(secretValues())
  } catch (e) {
    throw new HttpsError('internal', e instanceof Error ? e.message : 'Sync failed')
  }
})

export const gcalDisconnect = onCall({ secrets }, async (req) => {
  requireAdmin(req.auth)
  const db = getFirestore()
  const snap = await db.doc(TOKEN_DOC).get()
  if (snap.exists) {
    try {
      await oauthClient(GOOGLE_CLIENT_ID.value(), GOOGLE_CLIENT_SECRET.value()).revokeToken(decrypt(snap.get('refreshToken'), GCAL_TOKEN_KEY.value()))
    } catch (e) {
      console.warn('Token revoke failed (it may already be revoked)', e)
    }
    await snap.ref.delete()
  }
  const removed = (req.data as { removeEvents?: boolean })?.removeEvents ? await removeSyncedEvents(db) : 0
  await db.doc(STATUS_DOC).set({ connected: false, email: null, disconnectedAt: FieldValue.serverTimestamp(), lastError: null }, { merge: true })
  return { removed }
})

/** Automatic sync every 15 minutes. */
export const gcalScheduledSync = onSchedule({ schedule: 'every 15 minutes', secrets, timeoutSeconds: 300, retryCount: 0 }, async () => {
  const result = await runSync(secretValues())
  console.log('Calendar sync', result)
})
