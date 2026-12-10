import { computed, signal } from '@preact/signals'
import { configureClient } from '../api/client'
import type { User } from '../api/types'
import { go } from '../lib/nav'
import { toast } from '../lib/toast'

export interface Session {
  token: string
  user: User
}

const KEY = 'mp.session'

function readStored(): Session | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export const session = signal<Session | null>(readStored())
/** Rota para onde voltar depois do login (só em memória). */
export const postAuthRedirect = signal<string | null>(null)
/** Mensagem exibida no topo da tela de login (só em memória). */
export const authContextMessage = signal('')
/** Aba com que a tela de login abre. */
export const authMode = signal<'login' | 'register'>('login')

export const isAdmin = computed(() => session.value?.user.role === 'ADMIN')
export const isCitizen = computed(() => session.value?.user.role === 'CITIZEN')

export function setSession(s: Session) {
  session.value = s
  localStorage.setItem(KEY, JSON.stringify(s))
}

export function clearSession() {
  session.value = null
  localStorage.removeItem(KEY)
}

/** Manda o visitante para o login, guardando para onde voltar. */
export function requireLogin(redirect: string, message: string) {
  postAuthRedirect.value = redirect
  authContextMessage.value = message
  authMode.value = 'login'
  go('/entrar')
}

/** Abre a tela de login/cadastro sem destino especial. */
export function openAuth(mode: 'login' | 'register' = 'login') {
  authMode.value = mode
  authContextMessage.value = ''
  go('/entrar')
}

export function logout() {
  clearSession()
  postAuthRedirect.value = null
  authContextMessage.value = 'Você saiu da sua conta. Entre novamente ou crie um novo cadastro.'
  authMode.value = 'login'
  toast('Sessão encerrada.')
  go('/entrar')
}

configureClient({
  getToken: () => session.value?.token ?? null,
  onUnauthorized: () => {
    clearSession()
    postAuthRedirect.value = null
    authContextMessage.value = 'Sua sessão expirou. Entre novamente.'
    authMode.value = 'login'
    go('/entrar')
  },
})
