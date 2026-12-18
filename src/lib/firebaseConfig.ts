/**
 * Firebase web config. These values are public by design (they identify the project);
 * security comes from Firestore rules and Auth, not from hiding this.
 * Paste the firebaseConfig from Firebase console > Project settings > Your apps.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyAxrJb-4MxZIJQjp2v6zrsuvIV2LaVoCmU',
  authDomain: 'wheres-akash.firebaseapp.com',
  projectId: 'wheres-akash',
  storageBucket: 'wheres-akash.firebasestorage.app',
  messagingSenderId: '678636401440',
  appId: '1:678636401440:web:be9542f4228602384b1d45',
}

// Admin accounts are listed only in firestore.rules (server side), never in the site code.

/**
 * Firebase App Check (bot protection for the hang-out form and the database).
 * Paste the reCAPTCHA Enterprise *site key* here to switch it on. Leave empty to keep it off.
 * Site keys are public by design, like the config above.
 */
export const APP_CHECK_SITE_KEY = ''
