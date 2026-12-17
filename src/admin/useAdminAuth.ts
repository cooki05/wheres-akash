import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth } from '../lib/firebase'
import { ADMIN_EMAILS } from '../lib/firebaseConfig'

export function useAdminAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(!auth)
  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (u) => { setUser(u); setReady(true) })
  }, [])
  const isAdmin = !!user && user.emailVerified && ADMIN_EMAILS.includes(user.email?.toLowerCase() ?? '')
  return {
    user,
    ready,
    isAdmin,
    signIn: () => auth && signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => auth && signOut(auth),
  }
}
