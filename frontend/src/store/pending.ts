import { signal } from '@preact/signals'
import { getValidations, myConfirmations } from '../api/endpoints'
import type { Occurrence } from '../api/types'
import { session } from './session'

/** Contagem exibida no badge da aba "Minhas". */
export const pendingValidationCount = signal(0)

/**
 * Ocorrências confirmadas pelo usuário que aguardam validação e ainda não têm o voto dele.
 * Exclui as criadas por ele: o backend proíbe o autor de votar.
 */
export async function loadNeedsAction(confirmed?: Occurrence[]): Promise<Occurrence[]> {
  const me = session.value?.user
  if (!me || me.role !== 'CITIZEN') return []
  const list = confirmed ?? (await myConfirmations()).map((c) => c.occurrence)
  const candidates = list.filter((o) => o.status === 'AGUARDANDO_VALIDACAO' && o.reporterId !== me.id)
  const summaries = await Promise.all(candidates.map((o) => getValidations(o.id)))
  const result = candidates.filter((_, i) => !summaries[i].votedByMe)
  pendingValidationCount.value = result.length
  return result
}

export async function refreshPending() {
  if (!session.value || session.value.user.role !== 'CITIZEN') {
    pendingValidationCount.value = 0
    return
  }
  try {
    await loadNeedsAction()
  } catch {
    // badge é só um indicador; falha silenciosa
  }
}
