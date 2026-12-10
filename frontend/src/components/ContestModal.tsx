import { useState } from 'preact/hooks'
import { toast } from '../lib/toast'
import { Modal } from './Modal'

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (justification: string) => Promise<void>
}

export function ContestModal({ open, onClose, onSubmit }: Props) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (!reason.trim()) {
      toast('Escreva uma breve justificativa antes de enviar.', 'warning')
      return
    }
    setBusy(true)
    try {
      await onSubmit(reason.trim())
      setReason('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-resolve-border pb-3">
          <h2 class="font-display font-bold text-base text-resolve-text">Informar que o problema ainda existe</h2>
          <button onClick={onClose} class="text-xs font-semibold text-resolve-muted">
            Fechar
          </button>
        </div>
        <p class="text-xs text-resolve-muted leading-relaxed">
          Explique por que a solução apresentada não resolveu o problema. A ocorrência retornará imediatamente para análise dos responsáveis.
        </p>
        <div>
          <label for="contestationReasonInput" class="block text-xs font-semibold text-resolve-text mb-1">
            Justificativa *
          </label>
          <textarea
            id="contestationReasonInput"
            rows={3}
            value={reason}
            onInput={(e) => setReason(e.currentTarget.value)}
            placeholder="Ex.: O buraco foi coberto apenas parcialmente e já afundou novamente..."
            class="w-full px-3.5 py-2.5 bg-resolve-bg/50 border border-resolve-border rounded-xl text-base sm:text-sm text-resolve-text focus:outline-none focus:border-resolve-action"
          />
        </div>
        <div class="flex gap-2">
          <button onClick={onClose} class="flex-1 py-2.5 px-3 rounded-xl bg-white border border-resolve-border text-xs font-semibold text-resolve-text">
            Cancelar
          </button>
          <button
            onClick={submit}
            disabled={busy}
            class="flex-[2] py-2.5 px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold disabled:opacity-70"
          >
            {busy ? 'Enviando...' : 'Enviar contestação'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
