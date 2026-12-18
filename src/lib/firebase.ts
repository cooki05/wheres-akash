import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getFunctions, type Functions } from 'firebase/functions'
import { firebaseConfig } from './firebaseConfig'

export const firebaseReady = Boolean(firebaseConfig.apiKey && firebaseConfig.appId)

let app: FirebaseApp | null = null
let db: Firestore | null = null
let auth: Auth | null = null
let functions: Functions | null = null

if (firebaseReady) {
  app = initializeApp(firebaseConfig)
  db = getFirestore(app)
  auth = getAuth(app)
  functions = getFunctions(app, 'us-central1')
}

export { app, auth, db, functions }
