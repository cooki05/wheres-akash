import { useEffect, useState, type FormEvent } from 'react'
import { sampleProfile } from '../lib/sampleData'
import { loadProfile, saveProfile } from '../lib/store'
import type { Profile } from '../types'
import { PlacePicker } from './PlacePicker'
import { Field } from './ui'

type P = Profile & { nextDestination?: string | null }

export default function ProfileAdmin() {
  const [p, setP] = useState<P | null>(null)
  const [saved, setSaved] = useState(false)
  useEffect(() => { loadProfile().then((x) => setP(x ?? { ...sampleProfile, nextDestination: null })) }, [])
  if (!p) return <p className="text-muted">Loading…</p>

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    await saveProfile({ ...p, nextDestination: p.nextDestination?.trim() || null })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Name"><input className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
      <Field label="Slogan"><input className="input" value={p.tagline} onChange={(e) => setP({ ...p, tagline: e.target.value })} /></Field>
      <Field label="Short bio"><textarea className="input min-h-20" value={p.bio ?? ''} onChange={(e) => setP({ ...p, bio: e.target.value })} /></Field>
      <Field label={`Where I am right now (currently ${p.currentCity}, ${p.currentCountry})`}>
        <PlacePicker value="" onPick={(pl) => setP({ ...p, currentCity: pl.city, currentCountry: pl.country, currentLat: pl.lat, currentLng: pl.lng })} />
      </Field>
      <Field label="Next destination (optional, otherwise your next public trip is used)">
        <input className="input" placeholder="e.g. Miami, USA" value={p.nextDestination ?? ''} onChange={(e) => setP({ ...p, nextDestination: e.target.value })} />
      </Field>
      <button className="btn-lime w-full">{saved ? 'Saved ✓' : 'Save profile'}</button>
    </form>
  )
}
