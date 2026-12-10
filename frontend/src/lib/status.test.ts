import { describe, expect, it } from 'vitest'
import { NEXT_STATUS, STATUS, STATUS_ORDER } from './status'

describe('STATUS', () => {
  it('cobre os 6 status com os valores do mockup', () => {
    expect(STATUS_ORDER).toHaveLength(6)
    expect(STATUS.RECEBIDA).toMatchObject({ label: 'Recebida', bg: 'bg-slate-100', pin: '#475569' })
    expect(STATUS.EM_ANALISE).toMatchObject({ label: 'Em análise', bg: 'bg-amber-100', pin: '#D97706' })
    expect(STATUS.EM_EXECUCAO).toMatchObject({ label: 'Em execução', bg: 'bg-blue-100', pin: '#2563EB' })
    expect(STATUS.AGUARDANDO_VALIDACAO).toMatchObject({ label: 'Aguardando validação', bg: 'bg-[#D9F5E8]', pin: '#16866A' })
    expect(STATUS.VALIDADA).toMatchObject({ label: 'Validada', bg: 'bg-emerald-100', pin: '#059669' })
    expect(STATUS.CONTESTADA).toMatchObject({ label: 'Contestada', bg: 'bg-rose-100', pin: '#E11D48' })
  })

  it('NEXT_STATUS espelha as transições do backend', () => {
    expect(NEXT_STATUS.RECEBIDA).toEqual(['EM_ANALISE'])
    expect(NEXT_STATUS.EM_ANALISE).toEqual(['EM_EXECUCAO'])
    expect(NEXT_STATUS.CONTESTADA).toEqual(['EM_ANALISE', 'EM_EXECUCAO'])
    expect(NEXT_STATUS.VALIDADA).toBeUndefined()
  })
})
