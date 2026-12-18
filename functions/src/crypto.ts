import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * The Google refresh token is stored encrypted (AES-256-GCM). The key lives in Secret Manager
 * (GCAL_TOKEN_KEY, 32 random bytes as base64), so a copy of the database alone is useless.
 */
const keyFrom = (b64: string) => {
  const key = Buffer.from(b64, 'base64')
  if (key.length !== 32) throw new Error('GCAL_TOKEN_KEY must be 32 bytes, base64 encoded')
  return key
}

export function encrypt(plain: string, keyB64: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyFrom(keyB64), iv)
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join('.')
}

export function decrypt(sealed: string, keyB64: string): string {
  const [iv, tag, data] = sealed.split('.').map((s) => Buffer.from(s, 'base64'))
  const decipher = createDecipheriv('aes-256-gcm', keyFrom(keyB64), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}
