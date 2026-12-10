import { beforeEach, describe, expect, it, vi } from 'vitest'

const user = { id: 'u1', name: 'Maria Silva', email: 'maria@x.dev', role: 'CITIZEN' as const }

beforeEach(() => {
  localStorage.clear()
  vi.resetModules()
})

describe('session', () => {
  it('setSession grava no localStorage e recarregar o módulo restaura', async () => {
    const m1 = await import('./session')
    m1.setSession({ token: 't1', user })
    expect(JSON.parse(localStorage.getItem('mp.session')!).token).toBe('t1')

    vi.resetModules()
    const m2 = await import('./session')
    expect(m2.session.value?.user.name).toBe('Maria Silva')
    expect(m2.isCitizen.value).toBe(true)
    expect(m2.isAdmin.value).toBe(false)
  })

  it('clearSession remove do localStorage', async () => {
    const m = await import('./session')
    m.setSession({ token: 't1', user })
    m.clearSession()
    expect(localStorage.getItem('mp.session')).toBeNull()
    expect(m.session.value).toBeNull()
  })
})
