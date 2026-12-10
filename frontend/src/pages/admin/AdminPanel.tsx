import { signal } from '@preact/signals'
import { useEffect, useState } from 'preact/hooks'
import { adminListOccurrences, getDashboard } from '../../api/endpoints'
import type { Dashboard, Occurrence, OccurrenceStatus } from '../../api/types'
import { OccurrenceImage } from '../../components/OccurrenceImage'
import { StatusBadge } from '../../components/StatusBadge'
import { formatDateTime, shortCode } from '../../lib/format'
import { STATUS, STATUS_ORDER } from '../../lib/status'
import { categories } from '../../store/categories'
import { ManageModal } from './ManageModal'

const searchInput = signal('')
const search = signal('')
const category = signal('')
const status = signal<OccurrenceStatus | ''>('')
let debounce: ReturnType<typeof setTimeout> | undefined

const PAGE_SIZE = 50

const KPIS: { key: OccurrenceStatus | ''; label: string }[] = [
  { key: '', label: 'Total' },
  { key: 'RECEBIDA', label: 'Recebidas' },
  { key: 'EM_ANALISE', label: 'Em análise' },
  { key: 'EM_EXECUCAO', label: 'Em execução' },
  { key: 'AGUARDANDO_VALIDACAO', label: 'Aguard. validação' },
  { key: 'CONTESTADA', label: 'Contestadas' },
  { key: 'VALIDADA', label: 'Validadas' },
]

export function AdminPanel() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [rows, setRows] = useState<Occurrence[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [manageId, setManageId] = useState<string | null>(null)

  const params = { search: search.value, category: category.value, status: status.value }

  useEffect(() => {
    getDashboard().then(setDashboard).catch(() => {})
  }, [refresh])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    adminListOccurrences({ ...params, page: 1, limit: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return
        setRows(res.data)
        setPage(1)
        setTotalPages(res.pagination.totalPages)
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [params.search, params.category, params.status, refresh])

  async function loadMore() {
    const next = page + 1
    const res = await adminListOccurrences({ ...params, page: next, limit: PAGE_SIZE })
    setRows((cur) => [...cur, ...res.data])
    setPage(next)
    setTotalPages(res.pagination.totalPages)
  }

  const countFor = (key: OccurrenceStatus | '') =>
    !dashboard ? '–' : key === '' ? dashboard.total : (dashboard.byStatus.find((s) => s.status === key)?.count ?? 0)

  return (
    <div class="space-y-5 fade-in">
      <div>
        <h1 class="font-display font-extrabold text-xl sm:text-2xl text-resolve-primary">Painel Administrativo — Gestão Urbana</h1>
        <p class="text-xs sm:text-sm text-resolve-muted">Analise registros, apresente soluções com evidências e acompanhe a validação comunitária.</p>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {KPIS.map((k) => {
          const active = status.value === k.key
          return (
            <button
              data-testid={`kpi-${k.key || 'TOTAL'}`}
              onClick={() => (status.value = k.key)}
              class={`p-3 rounded-2xl border text-left transition ${
                active ? 'bg-resolve-primary text-white border-resolve-primary shadow-card' : 'bg-white text-resolve-text border-resolve-border hover:border-resolve-mint'
              }`}
            >
              <span class="font-display font-extrabold text-xl block">{countFor(k.key)}</span>
              <span class={`text-[11px] font-medium ${active ? 'text-resolve-mint' : 'text-resolve-muted'}`}>{k.label}</span>
            </button>
          )
        })}
      </div>

      <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={searchInput.value}
          onInput={(e) => {
            const v = e.currentTarget.value
            searchInput.value = v
            clearTimeout(debounce)
            debounce = setTimeout(() => (search.value = v.trim()), 300)
          }}
          placeholder="Buscar por título ou bairro..."
          class="flex-1 px-3.5 py-2.5 bg-resolve-bg/50 border border-resolve-border rounded-xl text-sm text-resolve-text focus:outline-none focus:border-resolve-action"
        />
        <select
          aria-label="Categoria"
          value={category.value}
          onChange={(e) => (category.value = e.currentTarget.value)}
          class="px-3.5 py-2.5 bg-resolve-bg/50 border border-resolve-border rounded-xl text-sm text-resolve-text"
        >
          <option value="">Todas as categorias</option>
          {categories.value.map((c) => (
            <option value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select
          aria-label="Situação"
          value={status.value}
          onChange={(e) => (status.value = e.currentTarget.value as OccurrenceStatus | '')}
          class="px-3.5 py-2.5 bg-resolve-bg/50 border border-resolve-border rounded-xl text-sm text-resolve-text"
        >
          <option value="">Todas as situações</option>
          {STATUS_ORDER.map((st) => (
            <option value={st}>{STATUS[st].label}</option>
          ))}
        </select>
      </div>

      <div class="bg-white rounded-2xl border border-resolve-border shadow-card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-resolve-bg/80 border-b border-resolve-border text-[11px] font-bold uppercase tracking-wider text-resolve-muted">
                <th class="py-3 px-4">Ocorrência</th>
                <th class="py-3 px-4">Bairro / Local</th>
                <th class="py-3 px-4">Apoios</th>
                <th class="py-3 px-4">Situação</th>
                <th class="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody data-testid="admin-rows" class="divide-y divide-resolve-border text-xs sm:text-sm">
              {rows.map((occ) => (
                <tr data-testid="admin-row" class="hover:bg-resolve-bg/30 transition">
                  <td class="py-3.5 px-4">
                    <div class="flex items-center gap-3">
                      <OccurrenceImage src={occ.imageUrl} class="w-12 h-12 rounded-xl object-cover shrink-0 border border-resolve-border bg-resolve-bg" />
                      <div class="min-w-0">
                        <span class="text-[11px] font-semibold text-resolve-action block">
                          {shortCode(occ.id)} • {occ.category.name}
                        </span>
                        <p class="font-display font-bold text-resolve-text truncate max-w-xs">{occ.title}</p>
                      </div>
                    </div>
                  </td>
                  <td class="py-3.5 px-4 text-xs text-resolve-muted">
                    <strong class="text-resolve-text block">{occ.neighborhood ?? 'Sem bairro'}</strong>
                    <span>{formatDateTime(occ.createdAt)}</span>
                  </td>
                  <td class="py-3.5 px-4 text-xs font-semibold text-resolve-text whitespace-nowrap">{occ.confirmationCount} cidadãos</td>
                  <td class="py-3.5 px-4">
                    <StatusBadge status={occ.status} size="xs" />
                  </td>
                  <td class="py-3.5 px-4 text-right">
                    <button
                      onClick={() => setManageId(occ.id)}
                      class="px-3 py-1.5 rounded-lg bg-resolve-primary hover:bg-resolve-action text-white text-xs font-semibold transition"
                    >
                      Gerenciar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && rows.length === 0 && <p class="p-6 text-center text-xs text-resolve-muted">Nenhuma ocorrência encontrada com estes filtros.</p>}
        {page < totalPages && (
          <div class="p-3 border-t border-resolve-border">
            <button onClick={loadMore} class="w-full py-2 rounded-xl bg-resolve-bg text-resolve-primary text-xs font-semibold">
              Carregar mais
            </button>
          </div>
        )}
      </div>

      <ManageModal id={manageId} onClose={() => setManageId(null)} onChanged={() => setRefresh((r) => r + 1)} />
    </div>
  )
}
