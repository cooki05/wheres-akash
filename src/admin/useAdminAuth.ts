import { GoogleAuthProvider, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { auth, db } from '../lib/firebase'

/**
 * Who is an admin is decided only by firestore.rules, so the admin email addresses
 * never ship to visitors. We ask the database: private/* is readable by admins only,
 * so a successful read of private/adminCheck (it doesn't need to exist) means "admin".
 */
async function checkAdmin(): Promise<boolean> {
  if (!db) return false
  try {
    await getDoc(doc(db, 'private', 'adminCheck'))
    return true
  } catch {
    return false
  }
}

export function useAdminAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [ready, setReady] = useState(!auth)
  useEffect(() => {
    if (!auth) return
    getRedirectResult(auth).catch((e) => console.error('Sign-in redirect failed', e))
    let current = 0
    return onAuthStateChanged(auth, async (u) => {
      const run = ++current
      setUser(u)
      const admin = u ? await checkAdmin() : false
      if (run !== current) return
      setIsAdmin(admin)
      setReady(true)
    })
  }, [])
  return {
    user,
    ready,
    isAdmin,
    signIn: async () => {
      if (!auth) return
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      try {
        await signInWithPopup(auth, provider)
      } catch (e) {
        const code = (e as { code?: string }).code
        // Popups are often blocked on iPhone and in home-screen apps: fall back to a full-page redirect.
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider)
          return
        }
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return
        throw e
      }
    },
    signOut: () => auth && signOut(auth),
  }
}
