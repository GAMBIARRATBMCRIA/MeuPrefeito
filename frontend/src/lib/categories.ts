import type { Category } from '../api/types'

/** Rótulo curto (shortLabel do mockup) por slug do seed. */
export const CATEGORY_SHORT: Record<string, string> = {
  'buracos-e-vias': 'Buraco na via',
  'iluminacao-publica': 'Iluminação',
  'limpeza-urbana': 'Limpeza urbana',
  'calcadas-e-acessibilidade': 'Calçada',
  'drenagem-urbana': 'Drenagem',
  'espacos-publicos': 'Espaço público',
}

export function shortLabel(cat: Pick<Category, 'slug' | 'name'>): string {
  return CATEGORY_SHORT[cat.slug] ?? cat.name
}
