// Carregado só via import() dinâmico, para o Leaflet ficar num chunk separado.
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export default L

export const DEFAULT_CENTER: [number, number] = [-23.5505, -46.6333]

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
