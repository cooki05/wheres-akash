import { initializeApp, type FirebaseApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getFunctions, type Functions } from 'firebase/functions'
import { APP_CHECK_SITE_KEY, firebaseConfig } from './firebaseConfig'

export const firebaseReady = Boolean(firebaseConfig.apiKey && firebaseConfig.appId)

let app: FirebaseApp | null = null
let db: Firestore | null = null
let auth: Auth | null = null
let functions: Functions | null = null

if (firebaseReady) {
  app = initializeApp(firebaseConfig)
  if (APP_CHECK_SITE_KEY) {
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true })
  }
  db = getFirestore(app)
  auth = getAuth(app)
  functions = getFunctions(app, 'us-central1')
}

export { app, auth, db, functions }
