export interface Place { city: string; country: string; lat: number; lng: number; label: string }

/** City lookup via OpenStreetMap Nominatim (free, low volume, admin-only). */
export async function searchCity(q: string): Promise<Place[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&featureType=city&q=${encodeURIComponent(q)}`
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } })
  if (!res.ok) return []
  const data: { lat: string; lon: string; display_name: string; name: string; address?: Record<string, string> }[] = await res.json()
  return data.map((d) => ({
    city: d.address?.city ?? d.address?.town ?? d.address?.village ?? d.name,
    country: d.address?.country ?? '',
    lat: Number(d.lat),
    lng: Number(d.lon),
    label: d.display_name,
  }))
}
