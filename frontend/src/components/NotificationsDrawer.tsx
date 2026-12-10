import { useLocation } from 'wouter-preact'
import type { Occurrence } from '../api/types'
import { relativeTime } from '../lib/format'
import { Modal } from './Modal'
import { StatusBadge } from './StatusBadge'

interface Props {
  open: boolean
  onClose: () => void
  pending: Occurrence[]
  recent: Occurrence[]
}

export function NotificationsDrawer({ open, onClose, pending, recent }: Props) {
  const [, navigate] = useLocation()
  const openDetail = (id: string) => {
    onClose()
    navigate(`/ocorrencia/${id}`)
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-resolve-border pb-3">
          <div>
            <h2 class="font-display font-bold text-base text-resolve-text">Atualizações da comunidade</h2>
            <p class="text-xs text-resolve-muted">Acompanhe validações pendentes e mudanças de status</p>
          </div>
          <button onClick={onClose} class="text-xs font-semibold text-resolve-muted hover:text-resolve-text px-2 py-1">
            Fechar
          </button>
        </div>

        {pending.length > 0 && (
          <div class="space-y-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-resolve-action block">Aguardando sua validação ({pending.length})</span>
            {pending.map((o) => (
              <button
                onClick={() => openDetail(o.id)}
                class="w-full text-left p-3 rounded-xl bg-[#E6F4EC] border border-resolve-mint hover:bg-[#D9F0E3] transition"
              >
                <p class="font-semibold text-xs text-resolve-primary">{o.title}</p>
                <p class="text-[11px] text-resolve-muted mt-0.5">{o.neighborhood ?? 'Sem bairro'} • Toque para comparar Antes e Depois</p>
              </button>
            ))}
          </div>
        )}

        <div class="space-y-2">
          <span class="text-[11px] font-bold uppercase tracking-wider text-resolve-muted block">Últimas movimentações</span>
          {recent.length === 0 && <p class="text-xs text-resolve-muted">Nenhuma movimentação recente.</p>}
          {recent.map((o) => (
            <button
              onClick={() => openDetail(o.id)}
              class="w-full text-left p-2.5 rounded-xl border border-resolve-border hover:bg-resolve-bg/60 flex items-center justify-between gap-2 transition"
            >
              <div class="min-w-0">
                <p class="font-semibold text-xs text-resolve-text truncate">{o.title}</p>
                <p class="text-[11px] text-resolve-muted truncate">
                  {o.neighborhood ?? 'Sem bairro'} • {relativeTime(o.updatedAt)}
                </p>
              </div>
              <StatusBadge status={o.status} size="xs" />
            </button>
          ))}
        </div>
      </div>
    </Modal>
  )
}
