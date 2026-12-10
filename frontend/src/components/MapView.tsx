import type { Map as LMap, LayerGroup } from 'leaflet'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { MapPoint } from '../api/types'
import { userPos } from '../lib/geo'
import { STATUS } from '../lib/status'

type LeafletModule = typeof import('../lib/leaflet')

interface Props {
  points: MapPoint[]
  selectedId: string | null
  onSelect: (id: string) => void
}

/** Mapa real (Leaflet + OSM) com pinos em pílula coloridos pelo status. */
export function MapView({ points, selectedId, onSelect }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<LMap | null>(null)
  const layer = useRef<LayerGroup | null>(null)
  const [mod, setMod] = useState<LeafletModule | null>(null)
  const fittedKey = useRef('')

  useEffect(() => {
    let alive = true
    import('../lib/leaflet').then((m) => {
      if (!alive || !el.current) return
      const L = m.default
      const pos = userPos.value
      map.current = L.map(el.current, { zoomControl: true, attributionControl: true }).setView(pos ? [pos.lat, pos.lng] : m.DEFAULT_CENTER, 14)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(map.current)
      layer.current = L.layerGroup().addTo(map.current)
      setMod(m)
    })
    return () => {
      alive = false
      map.current?.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    if (!mod || !map.current || !layer.current) return
    const L = mod.default
    layer.current.clearLayers()
    const valid = points.filter((p) => p.latitude != null && p.longitude != null)

    for (const p of valid) {
      const cfg = STATUS[p.status]
      const selected = p.id === selectedId
      const label = mod.escapeHtml(p.neighborhood || cfg.label)
      const html = `<div style="transform:translate(-50%,-100%)" class="inline-block"><span data-pin="${p.id}" style="background-color:${cfg.pin}" class="block px-2.5 py-1 rounded-full text-white text-[11px] font-bold shadow-md whitespace-nowrap ${
        selected ? 'ring-4 ring-white scale-110' : ''
      }">• ${label}</span></div>`
      const marker = L.marker([p.latitude!, p.longitude!], {
        icon: L.divIcon({ className: 'mp-pin', html, iconSize: [0, 0] }),
        title: p.title,
        zIndexOffset: selected ? 1000 : 0,
      })
      marker.on('click', () => onSelect(p.id))
      marker.addTo(layer.current)
    }

    // Ajusta o enquadramento só quando o conjunto de pinos muda (não a cada seleção).
    const key = valid.map((p) => p.id).join(',')
    if (key !== fittedKey.current) {
      fittedKey.current = key
      if (valid.length === 1) {
        map.current.setView([valid[0].latitude!, valid[0].longitude!], 15)
      } else if (valid.length > 1) {
        map.current.fitBounds(L.latLngBounds(valid.map((p) => [p.latitude!, p.longitude!] as [number, number])), { padding: [40, 40] })
      } else {
        const pos = userPos.value
        map.current.setView(pos ? [pos.lat, pos.lng] : mod.DEFAULT_CENTER, 13)
      }
    }
  }, [mod, points, selectedId])

  return <div ref={el} data-testid="map" class="absolute inset-0 urban-map-grid" />
}
