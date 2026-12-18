/**
 * Google accounts allowed to manage calendar sync. Keep this in step with isAdmin() in
 * firestore.rules. It runs only on the server, so it never ships to visitors.
 */
export const ADMIN_EMAILS = ['arana466@gmail.com', 'cookandrew05@gmail.com']

export function isAdminToken(token: { email?: string; email_verified?: boolean } | undefined): boolean {
  return !!token?.email && token.email_verified === true && ADMIN_EMAILS.includes(token.email.toLowerCase())
}
