import { format, parseISO } from 'date-fns'
import { useEffect, useState } from 'react'
import { listRequests, setRequestStatus, type RequestStatus, type StoredRequest } from '../lib/requests'
import { deleteEvent, saveEvent } from '../lib/store'
import { Empty, Segmented } from './ui'

export default function RequestsAdmin({ onEditEvent }: { onEditEvent: (eventId: string) => void }) {
  const [rows, setRows] = useState<StoredRequest[] | null>(null)
  const [filter, setFilter] = useState<RequestStatus>('pending')
  const load = () => listRequests().then(setRows)
  useEffect(() => { load() }, [])

  const act = async (id: string, status: RequestStatus) => {
    const r = rows?.find((x) => x.id === id)
    if (!r) return
    // Accepted requests go on the calendar as "Busy" for visitors, so guests' names and plans stay private.
    if (status === 'accepted') {
      await saveEvent({
        id: `req_${id}`,
        title: `Hang out with ${r.name}`,
        category: 'social',
        start: r.date,
        end: r.date,
        allDay: true,
        notes: `${r.plans}\n\nContact: ${r.contact}`,
        visibility: 'busy',
      })
    } else {
      await deleteEvent(`req_${id}`)
    }
    await setRequestStatus(id, status)
    setRows((r) => r?.map((x) => (x.id === id ? { ...x, status } : x)) ?? null)
  }

  const list = (rows ?? []).filter((r) => r.status === filter)
  return (
    <div>
      <div className="mb-4">
        <Segmented value={filter} onChange={setFilter} options={[
          { value: 'pending', label: `Pending${rows ? ` (${rows.filter((r) => r.status === 'pending').length})` : ''}` },
          { value: 'accepted', label: 'Accepted' },
          { value: 'declined', label: 'Declined' },
        ]} />
      </div>
      {rows === null ? <Empty>Loading…</Empty> : list.length === 0 ? <Empty>No {filter} requests.</Empty> : (
        <div className="space-y-3">
          {list.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-display text-lg font-semibold">{r.name}</div>
                  <div className="text-sm text-lime">{format(parseISO(r.date), 'EEEE, MMM d')}</div>
                </div>
                {r.createdAt && <div className="text-xs text-muted">{format(r.createdAt.toDate(), 'MMM d, h:mm a')}</div>}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-white/85">{r.plans}</p>
              <div className="mt-2 text-sm text-muted select-all">{r.contact}</div>
              <div className="mt-4 flex flex-wrap gap-2">
                {r.status !== 'accepted' && <button className="btn-lime px-4 py-2 text-sm" onClick={() => act(r.id, 'accepted')}>Accept</button>}
                {r.status !== 'declined' && <button className="btn-ghost px-4 py-2 text-sm" onClick={() => act(r.id, 'declined')}>Decline</button>}
                {r.status === 'accepted' && (
                  <button className="btn-ghost px-4 py-2 text-sm" onClick={() => onEditEvent(`req_${r.id}`)}>Edit calendar event</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 text-center text-xs text-muted">Accepted requests are added to your calendar automatically. Visitors only see “Busy” that day.</p>
    </div>
  )
}
