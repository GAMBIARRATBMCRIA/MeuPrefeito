import { signal } from '@preact/signals'
import type { LatLng } from './format'

/** Última posição conhecida do usuário (GPS). */
export const userPos = signal<LatLng | null>(null)

export function getCurrentPosition(timeout = 10000): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocalização indisponível'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lng: p.coords.longitude }
        userPos.value = pos
        resolve(pos)
      },
      reject,
      { enableHighAccuracy: true, timeout, maximumAge: 60000 },
    )
  })
}

let asked = false
/** Pede a posição uma única vez por sessão do app; sem permissão, segue sem distância. */
export function ensureUserPos() {
  if (asked || userPos.value) return
  asked = true
  getCurrentPosition().catch(() => {})
}
