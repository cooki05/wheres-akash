/**
 * Firebase web config. These values are public by design (they identify the project);
 * security comes from Firestore rules and Auth, not from hiding this.
 * Paste the firebaseConfig from Firebase console > Project settings > Your apps.
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: 'wheres-akash.firebaseapp.com',
  projectId: 'wheres-akash',
  storageBucket: 'wheres-akash.firebasestorage.app',
  messagingSenderId: '',
  appId: '',
}

/** The only Google accounts allowed into the admin dashboard. Must match firestore.rules. */
export const ADMIN_EMAILS = ['arana466@gmail.com', 'cookandrew05@gmail.com']
