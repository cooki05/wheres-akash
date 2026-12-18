import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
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
    signIn: () => auth && signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => auth && signOut(auth),
  }
}
