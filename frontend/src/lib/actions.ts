import { requireLogin, session } from '../store/session'
import { go } from './nav'

export const NEW_REPORT_MESSAGE = 'Entre ou crie uma conta gratuita para registrar uma ocorrência urbana.'

export function goNewReport() {
  if (!session.value) {
    requireLogin('/registrar', NEW_REPORT_MESSAGE)
    return
  }
  go('/registrar')
}
