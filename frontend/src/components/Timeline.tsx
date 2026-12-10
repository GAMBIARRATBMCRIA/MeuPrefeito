import type { HistoryEntry } from '../api/types'
import { formatDateTime } from '../lib/format'
import { STATUS } from '../lib/status'

export function Timeline({ entries }: { entries: HistoryEntry[] }) {
  return (
    <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-3">
      <h2 class="font-display font-bold text-sm text-resolve-text">Histórico e linha do tempo</h2>
      <ol data-testid="timeline" class="relative border-l-2 border-resolve-mint ml-2 space-y-3.5">
        {entries.map((item) => (
          <li class="pl-4 relative">
            <span class="w-2.5 h-2.5 rounded-full bg-resolve-action absolute -left-[6px] top-1.5 ring-4 ring-white" />
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-resolve-primary">{STATUS[item.newStatus].label}</span>
              <span class="text-[11px] text-resolve-muted">{formatDateTime(item.createdAt)}</span>
            </div>
            <p class="text-[11px] font-medium text-resolve-muted">
              {item.changedBy.role === 'ADMIN' ? 'Gestão Urbana' : `${item.changedBy.name} (Cidadão)`}
            </p>
            {item.description && <p class="text-xs text-resolve-text/90 mt-0.5">{item.description}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}
