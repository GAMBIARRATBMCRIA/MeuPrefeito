import { useEffect, useRef, useState } from 'preact/hooks'
import { ApiError } from '../../api/client'
import { getOccurrence, registerResolution, updateStatus, uploadImage } from '../../api/endpoints'
import type { OccurrenceDetail, OccurrenceStatus } from '../../api/types'
import { Modal } from '../../components/Modal'
import { Loading } from '../../components/Spinner'
import { StatusBadge } from '../../components/StatusBadge'
import { shortCode } from '../../lib/format'
import { resizeImage } from '../../lib/image'
import { NEXT_STATUS, STATUS } from '../../lib/status'
import { toast } from '../../lib/toast'

// Notas padrão (textos do mockup), editáveis antes de aplicar.
function defaultNote(from: OccurrenceStatus, to: OccurrenceStatus): string {
  if (from === 'CONTESTADA') {
    return to === 'EM_ANALISE'
      ? 'Contestação acolhida: ocorrência retornada para nova vistoria técnica.'
      : 'Equipe reenviada ao local para correção complementar.'
  }
  return to === 'EM_ANALISE' ? 'Ocorrência recebida e encaminhada para análise técnica.' : 'Ordem de serviço emitida e equipe em campo.'
}

interface Props {
  id: string | null
  onClose: () => void
  onChanged: () => void
}

export function ManageModal({ id, onClose, onChanged }: Props) {
  const [occ, setOcc] = useState<OccurrenceDetail | null>(null)
  const [note, setNote] = useState('')
  const [noteEdited, setNoteEdited] = useState(false)
  const [solDesc, setSolDesc] = useState('')
  const [solFile, setSolFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setOcc(null)
    setSolDesc('')
    setSolFile(null)
    setNoteEdited(false)
    if (!id) return
    let cancelled = false
    getOccurrence(id)
      .then((o) => {
        if (cancelled) return
        setOcc(o)
        const first = NEXT_STATUS[o.status]?.[0]
        setNote(first ? defaultNote(o.status, first) : '')
      })
      .catch((e) => {
        toast(e instanceof ApiError ? e.message : 'Erro ao carregar a ocorrência.', 'danger')
        onClose()
      })
    return () => {
      cancelled = true
    }
  }, [id])

  async function applyStatus(to: OccurrenceStatus) {
    if (!occ) return
    const description = (noteEdited ? note : defaultNote(occ.status, to)).trim()
    if (!description) {
      toast('Escreva uma nota para registrar a mudança de situação.', 'warning')
      return
    }
    setBusy(true)
    try {
      await updateStatus(occ.id, to, description)
      toast(`Situação atualizada para "${STATUS[to].label}".`)
      onClose()
      onChanged()
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.', 'danger')
    } finally {
      setBusy(false)
    }
  }

  async function submitSolution(e: Event) {
    e.preventDefault()
    if (!occ) return
    if (!solDesc.trim()) {
      toast('Descreva a solução executada antes de enviar.', 'warning')
      return
    }
    setBusy(true)
    try {
      let evidenceImageUrl: string | undefined
      if (solFile) {
        const resized = await resizeImage(solFile).catch(() => solFile)
        evidenceImageUrl = (await uploadImage(resized, resized.name)).url
      }
      await registerResolution(occ.id, solDesc.trim(), evidenceImageUrl)
      toast('Solução registrada! Aguardando validação comunitária.')
      onClose()
      onChanged()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Erro inesperado. Tente novamente.', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const next = occ ? (NEXT_STATUS[occ.status] ?? []) : []

  return (
    <Modal open={!!id} onClose={onClose} variant="center">
      {!occ ? (
        <Loading />
      ) : (
        <div class="space-y-4" data-testid="manage-modal">
          <div class="flex items-start justify-between gap-2 border-b border-resolve-border pb-3">
            <div>
              <span class="text-xs font-bold text-resolve-action">
                {shortCode(occ.id)} • {occ.neighborhood ?? 'Sem bairro'}
              </span>
              <h2 class="font-display font-bold text-base sm:text-lg text-resolve-text">{occ.title}</h2>
            </div>
            <button onClick={onClose} class="text-xs font-semibold text-resolve-muted hover:text-resolve-text p-1">
              Fechar
            </button>
          </div>

          <div class="flex items-center justify-between bg-resolve-bg p-3 rounded-xl">
            <span class="text-xs font-semibold text-resolve-text">Situação atual:</span>
            <StatusBadge status={occ.status} />
          </div>

          <p class="text-xs text-resolve-text/90 leading-relaxed whitespace-pre-line">{occ.description}</p>

          {next.length > 0 && (
            <div>
              <label for="adminNote" class="block text-xs font-semibold text-resolve-text mb-1">
                Nota da atualização *
              </label>
              <textarea
                id="adminNote"
                rows={2}
                value={note}
                onInput={(e) => {
                  setNote(e.currentTarget.value)
                  setNoteEdited(true)
                }}
                class="w-full px-3 py-2 bg-white border border-resolve-border rounded-xl text-xs sm:text-sm text-resolve-text focus:outline-none focus:border-resolve-action"
              />
              <p class="text-[11px] text-resolve-muted mt-1">A nota aparece na linha do tempo pública da ocorrência.</p>
            </div>
          )}

          {occ.status === 'CONTESTADA' ? (
            <div data-testid="admin-contestation" class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
              <p class="font-display font-bold text-xs text-rose-900">
                Contestação da comunidade{occ.contestation ? ` (${occ.contestation.user.name})` : ''}
              </p>
              {occ.contestation?.justification && <p class="text-xs text-rose-800">{occ.contestation.justification}</p>}
              <div class="flex gap-2 pt-1">
                <button
                  disabled={busy}
                  onClick={() => applyStatus('EM_ANALISE')}
                  class="flex-1 py-2 px-3 rounded-lg bg-amber-600 text-white text-xs font-semibold disabled:opacity-70"
                >
                  Retornar para Análise
                </button>
                <button
                  disabled={busy}
                  onClick={() => applyStatus('EM_EXECUCAO')}
                  class="flex-1 py-2 px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold disabled:opacity-70"
                >
                  Retornar para Execução
                </button>
              </div>
            </div>
          ) : (
            next.length > 0 && (
              <div class="space-y-2">
                <span class="text-xs font-bold text-resolve-text block">Atualizar andamento</span>
                <div class="grid grid-cols-1 gap-2">
                  {next.map((to) => (
                    <button
                      disabled={busy}
                      onClick={() => applyStatus(to)}
                      class="py-2.5 px-3 rounded-xl border border-resolve-border hover:bg-resolve-bg text-xs font-semibold text-resolve-text disabled:opacity-70"
                    >
                      Marcar {STATUS[to].label}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}

          {occ.status === 'EM_EXECUCAO' && (
            <form onSubmit={submitSolution} data-testid="solution-form" class="p-3.5 rounded-2xl bg-[#EBF7F1] border border-resolve-mint space-y-3">
              <div>
                <h3 class="font-display font-bold text-sm text-resolve-primary">Registrar solução (encaminha para validação)</h3>
                <p class="text-[11px] text-resolve-muted">A ocorrência não é encerrada automaticamente: ela passa a aguardar validação dos cidadãos.</p>
              </div>
              <div>
                <label for="adminSolDesc" class="block text-xs font-semibold text-resolve-text mb-1">
                  Descrição do serviço executado *
                </label>
                <textarea
                  id="adminSolDesc"
                  rows={2}
                  value={solDesc}
                  onInput={(e) => setSolDesc(e.currentTarget.value)}
                  placeholder="Ex.: Pavimentação recomposta e sinalização liberada."
                  class="w-full px-3 py-2 bg-white border border-resolve-border rounded-xl text-xs sm:text-sm text-resolve-text"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-resolve-text mb-1">Evidência fotográfica posterior</label>
                <input
                  ref={fileRef}
                  data-testid="solution-file"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setSolFile(e.currentTarget.files?.[0] ?? null)}
                  class="w-full px-3 py-2 bg-white border border-resolve-border rounded-xl text-xs text-resolve-text file:mr-3 file:px-3 file:py-1 file:rounded-lg file:border-0 file:bg-resolve-bg file:text-resolve-primary file:font-semibold"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                class="w-full py-2.5 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white text-xs font-semibold shadow-xs disabled:opacity-70"
              >
                {busy ? 'Enviando...' : 'Registrar solução e enviar para validação comunitária'}
              </button>
            </form>
          )}

          {next.length === 0 && occ.status !== 'EM_EXECUCAO' && (
            <p class="text-xs text-resolve-muted bg-resolve-bg/60 p-3 rounded-xl">
              {occ.status === 'AGUARDANDO_VALIDACAO'
                ? 'Solução registrada. Aguardando a validação da comunidade.'
                : 'Ocorrência validada pela comunidade. Nenhuma ação pendente.'}
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}
