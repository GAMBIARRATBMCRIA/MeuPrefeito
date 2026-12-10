export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} class="inline-flex items-center gap-1 text-xs font-semibold text-resolve-primary hover:text-resolve-action py-1">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
        <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>{label}</span>
    </button>
  )
}
