import { useLocation } from 'wouter-preact'
import type { Occurrence } from '../api/types'
import { relativeTime } from '../lib/format'
import { OccurrenceImage } from './OccurrenceImage'
import { StatusBadge } from './StatusBadge'

export function OccurrenceCard({ occ }: { occ: Occurrence }) {
  const [, navigate] = useLocation()
  const n = occ.confirmationCount ?? 0
  return (
    <article
      onClick={() => navigate(`/ocorrencia/${occ.id}`)}
      data-testid="occurrence-card"
      class="bg-white rounded-2xl border border-resolve-border shadow-card overflow-hidden cursor-pointer hover:border-resolve-mint transition"
    >
      <div class="flex gap-3 p-3">
        <OccurrenceImage src={occ.imageUrl} alt={occ.title} class="w-24 h-24 rounded-xl object-cover shrink-0 bg-resolve-bg border border-resolve-border" />
        <div class="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-1.5 mb-1">
              <span class="text-[11px] font-semibold text-resolve-action truncate">{occ.category.name}</span>
              <StatusBadge status={occ.status} size="xs" />
            </div>
            <h3 class="font-display font-bold text-sm text-resolve-text leading-snug line-clamp-2">{occ.title}</h3>
          </div>
          <div class="mt-2 pt-2 border-t border-resolve-border/60 flex items-center justify-between text-[11px] text-resolve-muted">
            <span class="truncate">
              {occ.neighborhood ?? 'Sem bairro'} • {relativeTime(occ.createdAt)}
            </span>
            <span class="font-semibold text-resolve-text shrink-0">
              {n} {n === 1 ? 'confirmação' : 'confirmações'}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
