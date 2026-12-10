import type { OccurrenceDetail, ValidationSummary } from '../api/types'
import { formatDateTime } from '../lib/format'
import { OccurrenceImage } from './OccurrenceImage'

interface Props {
  occ: OccurrenceDetail
  summary: ValidationSummary | null
  /** visitor | citizen | author | admin */
  viewer: 'visitor' | 'citizen' | 'author' | 'admin'
  busy: boolean
  onResolved: () => void
  onContest: () => void
}

export function ResolutionBlock({ occ, summary, viewer, busy, onResolved, onContest }: Props) {
  const resolution = occ.resolution
  if (!resolution) return null
  const awaiting = occ.status === 'AGUARDANDO_VALIDACAO'
  const count = summary?.resolvidoCount ?? 0
  const threshold = summary?.threshold ?? 2

  return (
    <div
      data-testid="resolution-block"
      class={`bg-white rounded-2xl p-4 border-2 ${awaiting ? 'border-resolve-action' : 'border-resolve-border'} shadow-card space-y-3.5`}
    >
      <div class="flex items-center justify-between gap-2">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-resolve-action block">Evidência de resolução</span>
          <h2 class="font-display font-bold text-base text-resolve-text">Compare antes e depois</h2>
        </div>
        <span data-testid="vote-count" class="text-xs font-bold px-2.5 py-1 rounded-full bg-resolve-bg text-resolve-primary whitespace-nowrap">
          {count}/{threshold} confirmações
        </span>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <div class="rounded-xl overflow-hidden border border-resolve-border relative">
          <span class="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold">Antes</span>
          <OccurrenceImage src={occ.imageUrl} alt="Foto antes da solução" class="w-full h-32 object-cover bg-resolve-bg" />
        </div>
        <div class="rounded-xl overflow-hidden border border-resolve-mint relative">
          <span class="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-resolve-primary text-white text-[10px] font-bold">Depois</span>
          <OccurrenceImage src={resolution.evidenceImageUrl} alt="Foto depois da solução" class="w-full h-32 object-cover bg-resolve-bg" />
        </div>
      </div>

      <div class="p-3 rounded-xl bg-resolve-bg/70 text-xs space-y-1">
        <p class="font-semibold text-resolve-primary">Gestão Urbana • {formatDateTime(resolution.createdAt)}</p>
        <p class="text-resolve-text/90 leading-relaxed">{resolution.description}</p>
      </div>

      {occ.contestation && (
        <div data-testid="contestation" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
          <p class="font-bold text-rose-900">Contestação registrada por {occ.contestation.user.name}</p>
          <p class="text-rose-800">{occ.contestation.justification}</p>
        </div>
      )}

      {awaiting &&
        viewer !== 'admin' &&
        (viewer === 'author' ? (
          <p class="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-xl">
            Você registrou esta ocorrência. Aguardando verificação independente de outros moradores.
          </p>
        ) : summary?.votedByMe ? (
          <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
            {summary.myDecision === 'RESOLVIDO'
              ? `Sua confirmação foi registrada (${count}/${threshold}). Aguardando mais participantes independentes para encerrar.`
              : 'Seu voto foi registrado.'}
          </div>
        ) : (
          <div class="space-y-2 pt-1">
            <p class="text-xs font-semibold text-resolve-text">Você esteve no local recentemente? Ajude a verificar:</p>
            <div class="grid grid-cols-2 gap-2.5">
              <button
                onClick={onResolved}
                disabled={busy}
                class="py-3 px-3 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-xs text-center shadow-xs transition disabled:opacity-70"
              >
                Problema resolvido
              </button>
              <button
                onClick={onContest}
                disabled={busy}
                class="py-3 px-3 rounded-xl bg-white hover:bg-rose-50 text-rose-800 border border-rose-300 font-semibold text-xs text-center transition"
              >
                Problema ainda existe
              </button>
            </div>
          </div>
        ))}
    </div>
  )
}
