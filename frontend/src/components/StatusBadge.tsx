import type { OccurrenceStatus } from '../api/types'
import { STATUS } from '../lib/status'

export function StatusBadge({ status, size = 'sm' }: { status: OccurrenceStatus; size?: 'sm' | 'xs' }) {
  const cfg = STATUS[status] ?? STATUS.RECEBIDA
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
  return (
    <span class={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border} ${pad} whitespace-nowrap`}>
      <svg
        class="w-3.5 h-3.5 shrink-0"
        fill="none"
        stroke="currentColor"
        stroke-width={cfg.iconStroke}
        viewBox="0 0 24 24"
        dangerouslySetInnerHTML={{ __html: cfg.icon }}
      />
      <span>{cfg.label}</span>
    </span>
  )
}
