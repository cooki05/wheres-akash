import { GoogleAuthProvider, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth } from '../lib/firebase'
import { ADMIN_EMAILS } from '../lib/firebaseConfig'

export function useAdminAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(!auth)
  useEffect(() => {
    if (!auth) return
    getRedirectResult(auth).catch((e) => console.error('Sign-in redirect failed', e))
    return onAuthStateChanged(auth, (u) => { setUser(u); setReady(true) })
  }, [])
  const isAdmin = !!user && user.emailVerified && ADMIN_EMAILS.includes(user.email?.toLowerCase() ?? '')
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
