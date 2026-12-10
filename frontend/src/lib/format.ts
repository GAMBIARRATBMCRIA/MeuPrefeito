const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'always', style: 'short' })
const dtf = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

/** "há 5 min.", "há 2 h", "há 3 dias" */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const diffSec = Math.round((new Date(iso).getTime() - now) / 1000)
  const abs = Math.abs(diffSec)
  if (abs < 60) return 'agora'
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), 'day')
  if (abs < 86400 * 365) return rtf.format(Math.round(diffSec / (86400 * 30)), 'month')
  return rtf.format(Math.round(diffSec / (86400 * 365)), 'year')
}

/** "10/12/2026, 18:40" */
export function formatDateTime(iso: string): string {
  return dtf.format(new Date(iso))
}

/** "#" + últimos 6 caracteres do id em maiúsculas */
export function shortCode(id: string): string {
  return `#${id.slice(-6).toUpperCase()}`
}

export interface LatLng {
  lat: number
  lng: number
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** "A 350 m" / "A 1,4 km" */
export function distanceLabel(km: number): string {
  if (km < 1) return `A ${Math.round((km * 1000) / 10) * 10} m`
  return `A ${km.toFixed(1).replace('.', ',')} km`
}

/** Iniciais para avatar: "Maria Silva" → "MS" */
export function initials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
