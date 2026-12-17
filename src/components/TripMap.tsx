import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useEffect } from 'react'
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import type { Trip, VisitedCity } from '../types'

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 5 })
  }, [map, points])
  return null
}

export default function TripMap({ trips, visited, home }: { trips: Trip[]; visited: VisitedCity[]; home?: [number, number] }) {
  const route: [number, number][] = [...(home ? [home] : []), ...trips.map((t) => [t.lat, t.lng] as [number, number])]
  const all: [number, number][] = [...route, ...visited.map((v) => [v.lat, v.lng] as [number, number])]
  return (
    <MapContainer center={[30, 0]} zoom={2} scrollWheelZoom={false} className="h-72 w-full rounded-3xl" attributionControl worldCopyJump>
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
      />
      <FitBounds points={all} />
      {visited.map((v) => (
        <CircleMarker key={v.id} center={[v.lat, v.lng]} radius={5} pathOptions={{ color: '#8a8a93', fillColor: '#8a8a93', fillOpacity: 0.7, weight: 1 }}>
          <Popup>{v.city}, {v.country}<br /><span style={{ color: '#8a8a93' }}>Visited</span></Popup>
        </CircleMarker>
      ))}
      {route.length > 1 && <Polyline positions={route} pathOptions={{ color: '#c6ff00', weight: 2, dashArray: '6 8', opacity: 0.7 }} />}
      {trips.map((t) => (
        <CircleMarker key={t.id} center={[t.lat, t.lng]} radius={9} pathOptions={{ color: '#c6ff00', fillColor: '#c6ff00', fillOpacity: 0.9, weight: 3 }}>
          <Popup><strong>{t.city}</strong>, {t.country}</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}
