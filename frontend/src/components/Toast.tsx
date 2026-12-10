import { toasts } from '../lib/toast'

const STYLES = {
  success: 'bg-resolve-primary text-white border-resolve-mint/40',
  warning: 'bg-amber-900 text-white border-amber-400/40',
  danger: 'bg-rose-900 text-white border-rose-400/40',
}

export function ToastContainer() {
  return (
    <div aria-live="polite" class="fixed bottom-24 sm:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-[60] flex flex-col gap-2 pointer-events-none">
      {toasts.value.map((t) => (
        <div
          key={t.id}
          role="status"
          class={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg border text-xs sm:text-sm font-medium fade-in ${STYLES[t.type]}`}
          style={t.leaving ? { opacity: 0, transition: 'opacity 0.25s ease' } : undefined}
        >
          <svg class="w-4 h-4 text-resolve-mint shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
            <polyline points="20 6 9 17 4 12" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="flex-1 leading-snug">{t.message}</span>
        </div>
      ))}
    </div>
  )
}
