import { signal } from '@preact/signals'
import { listCategories } from '../api/endpoints'
import type { Category } from '../api/types'

export const categories = signal<Category[]>([])

export async function loadCategories() {
  try {
    categories.value = await listCategories()
  } catch {
    // Sem categorias, os filtros apenas não aparecem; as telas continuam funcionando.
  }
}

export const bySlug = (slug: string) => categories.value.find((c) => c.slug === slug)
export const byId = (id: string) => categories.value.find((c) => c.id === id)
