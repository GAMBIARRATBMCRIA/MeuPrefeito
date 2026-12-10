export function Loading({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div class="py-10 flex flex-col items-center gap-2 text-resolve-muted">
      <span class="w-6 h-6 rounded-full border-2 border-resolve-border border-t-resolve-action animate-spin" />
      <span class="text-xs">{label}</span>
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div class="bg-white rounded-2xl p-6 border border-resolve-border text-center space-y-2">
      <p class="font-display font-bold text-sm text-resolve-text">{message}</p>
      {onRetry && (
        <button onClick={onRetry} class="mt-2 px-4 py-2 rounded-xl bg-resolve-bg text-resolve-primary text-xs font-semibold">
          Tentar novamente
        </button>
      )}
    </div>
  )
}
