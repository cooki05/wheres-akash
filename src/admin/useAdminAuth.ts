import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth } from '../lib/firebase'
import { ADMIN_EMAIL } from '../lib/firebaseConfig'

export function useAdminAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(!auth)
  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (u) => { setUser(u); setReady(true) })
  }, [])
  const isAdmin = !!user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  return {
    user,
    ready,
    isAdmin,
    signIn: () => auth && signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => auth && signOut(auth),
  }
}
