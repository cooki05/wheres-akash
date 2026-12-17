export interface HangoutRequest {
  date: string // yyyy-MM-dd
  name: string
  contact: string
  plans: string
}

export type SubmitResult = { ok: true } | { ok: false; error: string }

/**
 * Sends a hangout request to the backend. Requests are only ever stored as "pending"
 * for the admin to review. They are never added to the calendar automatically.
 * Wired to the database in step 2; until then it reports that requests aren't open yet.
 */
export async function submitHangoutRequest(req: HangoutRequest): Promise<SubmitResult> {
  void req
  return { ok: false, error: 'Requests open very soon. Text me in the meantime!' }
}

/** Basic client-side validation. The database enforces the same limits. */
export function validate(req: HangoutRequest): string | null {
  if (!req.date) return 'Pick a date first.'
  if (req.name.trim().length < 2 || req.name.length > 80) return 'Please add your name.'
  if (req.contact.trim().length < 5 || req.contact.length > 120) return 'Add an email or phone number so I can reply.'
  if (req.plans.trim().length < 3 || req.plans.length > 1000) return 'Tell me a bit about the plan.'
  if (/(https?:\/\/|www\.)/i.test(req.plans) && (req.plans.match(/https?:\/\//gi)?.length ?? 0) > 2) return 'Too many links in your message.'
  return null
}
