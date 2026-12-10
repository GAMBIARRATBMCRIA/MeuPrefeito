import type { Map as LMap, Marker } from 'leaflet'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { LatLng } from '../lib/format'
import { userPos } from '../lib/geo'

type LeafletModule = typeof import('../lib/leaflet')

interface Props {
  value: LatLng | null
  label: string
  onChange: (pos: LatLng) => void
}

/** Mapa do wizard: toque move o pino; a etiqueta mostra o bairro digitado. */
export function MapPicker({ value, label, onChange }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<LMap | null>(null)
  const marker = useRef<Marker | null>(null)
  const [mod, setMod] = useState<LeafletModule | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    let alive = true
    import('../lib/leaflet').then((m) => {
      if (!alive || !el.current) return
      const L = m.default
      const start = value ?? userPos.value
      map.current = L.map(el.current).setView(start ? [start.lat, start.lng] : m.DEFAULT_CENTER, start ? 16 : 13)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map.current)
      map.current.on('click', (e) => onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
      setMod(m)
    })
    return () => {
      alive = false
      map.current?.remove()
      map.current = null
      marker.current = null
    }
  }, [])

  useEffect(() => {
    if (!mod || !map.current) return
    const L = mod.default
    if (!value) {
      marker.current?.remove()
      marker.current = null
      return
    }
    const html = `<div style="transform:translate(-50%,-100%)" class="flex flex-col items-center pointer-events-none">
      <span class="px-2 py-0.5 rounded-md bg-resolve-primary text-white text-[10px] font-bold shadow-sm whitespace-nowrap mb-0.5">${mod.escapeHtml(label || 'Ponto marcado')}</span>
      <svg class="w-7 h-7 text-resolve-action drop-shadow" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>
    </div>`
    const icon = L.divIcon({ className: 'mp-pin', html, iconSize: [0, 0] })
    if (marker.current) {
      marker.current.setLatLng([value.lat, value.lng]).setIcon(icon)
    } else {
      marker.current = L.marker([value.lat, value.lng], { icon, interactive: false }).addTo(map.current)
    }
    if (!map.current.getBounds().contains([value.lat, value.lng])) map.current.setView([value.lat, value.lng], 16)
  }, [mod, value?.lat, value?.lng, label])

  /** Centraliza depois do GPS (o pai chama ao obter a posição). */
  useEffect(() => {
    if (mod && map.current && value) map.current.setView([value.lat, value.lng], Math.max(map.current.getZoom(), 16))
  }, [mod, value?.lat, value?.lng])

  return (
    <div class="relative w-full h-44 rounded-2xl urban-map-grid border border-resolve-border overflow-hidden isolate">
      <div ref={el} data-testid="map-picker" class="absolute inset-0 cursor-crosshair" />
      <span class="absolute bottom-2 left-2.5 right-2.5 z-[500] text-[11px] bg-white/90 text-resolve-text px-2.5 py-1 rounded-lg border border-resolve-border text-center pointer-events-none">
        {value
          ? `Toque em qualquer ponto do mapa para ajustar o marcador (${value.lat.toFixed(5)}, ${value.lng.toFixed(5)})`
          : 'Toque no mapa ou use o GPS para marcar o local (opcional)'}
      </span>
    </div>
  )
}
