import { signal } from '@preact/signals'

export type ToastType = 'success' | 'warning' | 'danger'
export interface ToastItem {
  id: number
  message: string
  type: ToastType
  leaving: boolean
}

export const toasts = signal<ToastItem[]>([])
let nextId = 1

export function toast(message: string, type: ToastType = 'success') {
  const id = nextId++
  toasts.value = [...toasts.value, { id, message, type, leaving: false }]
  setTimeout(() => {
    toasts.value = toasts.value.map((t) => (t.id === id ? { ...t, leaving: true } : t))
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, 260)
  }, 3200)
}
