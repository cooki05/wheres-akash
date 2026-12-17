import { addDoc, collection, doc, getDocs, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from 'firebase/firestore'
import { db } from './firebase'

export type RequestStatus = 'pending' | 'accepted' | 'declined'

export interface StoredRequest {
  id: string
  date: string
  name: string
  contact: string
  plans: string
  status: RequestStatus
  createdAt?: Timestamp
}

export async function createRequest(r: { date: string; name: string; contact: string; plans: string }) {
  if (!db) throw new Error('not configured')
  await addDoc(collection(db, 'hangoutRequests'), {
    date: r.date,
    name: r.name.trim(),
    contact: r.contact.trim(),
    plans: r.plans.trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
  })
}

export async function listRequests(): Promise<StoredRequest[]> {
  if (!db) return []
  const snap = await getDocs(query(collection(db, 'hangoutRequests'), orderBy('createdAt', 'desc')))
  return snap.docs.map((d) => ({ ...(d.data() as Omit<StoredRequest, 'id'>), id: d.id }))
}

export async function setRequestStatus(id: string, status: RequestStatus) {
  if (!db) return
  await updateDoc(doc(db, 'hangoutRequests', id), { status })
}
