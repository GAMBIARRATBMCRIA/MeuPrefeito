import type { OccurrenceStatus } from '../api/types'

export interface StatusStyle {
  label: string
  bg: string
  text: string
  border: string
  /** Cor do pino no mapa */
  pin: string
  /** Conteúdo interno do <svg> (viewBox 0 0 24 24) */
  icon: string
  iconStroke: number
}

// Valores exatos do STATUS_CONFIG do mockup, chaveados pelo enum da API.
export const STATUS: Record<OccurrenceStatus, StatusStyle> = {
  RECEBIDA: {
    label: 'Recebida',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    pin: '#475569',
    icon: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    iconStroke: 2.2,
  },
  EM_ANALISE: {
    label: 'Em análise',
    bg: 'bg-amber-100',
    text: 'text-amber-900',
    border: 'border-amber-200',
    pin: '#D97706',
    icon: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    iconStroke: 2.2,
  },
  EM_EXECUCAO: {
    label: 'Em execução',
    bg: 'bg-blue-100',
    text: 'text-blue-900',
    border: 'border-blue-200',
    pin: '#2563EB',
    icon: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    iconStroke: 2.2,
  },
  AGUARDANDO_VALIDACAO: {
    label: 'Aguardando validação',
    bg: 'bg-[#D9F5E8]',
    text: 'text-resolve-primary',
    border: 'border-resolve-mint',
    pin: '#16866A',
    icon: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    iconStroke: 2.2,
  },
  VALIDADA: {
    label: 'Validada',
    bg: 'bg-emerald-100',
    text: 'text-emerald-900',
    border: 'border-emerald-200',
    pin: '#059669',
    icon: '<circle cx="12" cy="12" r="9"/><polyline points="9 12 11.2 14.2 15.5 9.8"/>',
    iconStroke: 2.4,
  },
  CONTESTADA: {
    label: 'Contestada',
    bg: 'bg-rose-100',
    text: 'text-rose-900',
    border: 'border-rose-200',
    pin: '#E11D48',
    icon: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    iconStroke: 2.2,
  },
}

/** Ordem usada nos filtros (igual ao mockup). */
export const STATUS_ORDER: OccurrenceStatus[] = [
  'RECEBIDA',
  'EM_ANALISE',
  'EM_EXECUCAO',
  'AGUARDANDO_VALIDACAO',
  'VALIDADA',
  'CONTESTADA',
]

/** Espelha VALID_TRANSITIONS de src/modules/admin/admin.service.ts (o backend é a autoridade). */
export const NEXT_STATUS: Partial<Record<OccurrenceStatus, OccurrenceStatus[]>> = {
  RECEBIDA: ['EM_ANALISE'],
  EM_ANALISE: ['EM_EXECUCAO'],
  CONTESTADA: ['EM_ANALISE', 'EM_EXECUCAO'],
}
