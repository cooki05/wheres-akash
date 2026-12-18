import { OAuth2Client } from 'google-auth-library'

export const SCOPES = ['https://www.googleapis.com/auth/calendar.readonly', 'openid', 'email']
export const CALLBACK_PATH = 'gcalOauthCallback'
export const callbackUrl = (projectId: string, region: string) => `https://${region}-${projectId}.cloudfunctions.net/${CALLBACK_PATH}`

export const oauthClient = (clientId: string, clientSecret: string, redirectUri?: string) =>
  new OAuth2Client({ clientId, clientSecret, redirectUri })

const API = 'https://www.googleapis.com/calendar/v3'

async function get<T>(client: OAuth2Client, url: string): Promise<T> {
  const res = await client.request<T>({ url })
  return res.data
}

export interface GCalendar { id: string; summary: string; primary?: boolean; backgroundColor?: string; accessRole: string }

export async function listCalendars(client: OAuth2Client): Promise<GCalendar[]> {
  const out: GCalendar[] = []
  let pageToken: string | undefined
  do {
    const q = new URLSearchParams({ maxResults: '250', ...(pageToken ? { pageToken } : {}) })
    const page = await get<{ items?: GCalendar[]; nextPageToken?: string }>(client, `${API}/users/me/calendarList?${q}`)
    out.push(...(page.items ?? []))
    pageToken = page.nextPageToken
  } while (pageToken)
  return out
}

export interface GEvent {
  id: string
  status?: 'confirmed' | 'tentative' | 'cancelled'
  summary?: string
  description?: string
  location?: string
  visibility?: 'default' | 'public' | 'private' | 'confidential'
  transparency?: 'opaque' | 'transparent'
  start?: { date?: string; dateTime?: string }
  end?: { date?: string; dateTime?: string }
  recurringEventId?: string
}

/** Every event (recurring ones expanded into single dates) between timeMin and timeMax. */
export async function listEvents(client: OAuth2Client, calendarId: string, timeMin: Date, timeMax: Date): Promise<GEvent[]> {
  const out: GEvent[] = []
  let pageToken: string | undefined
  do {
    const q = new URLSearchParams({
      singleEvents: 'true',
      showDeleted: 'false',
      maxResults: '2500',
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      ...(pageToken ? { pageToken } : {}),
    })
    const page = await get<{ items?: GEvent[]; nextPageToken?: string }>(client, `${API}/calendars/${encodeURIComponent(calendarId)}/events?${q}`)
    out.push(...(page.items ?? []))
    pageToken = page.nextPageToken
  } while (pageToken)
  return out
}
