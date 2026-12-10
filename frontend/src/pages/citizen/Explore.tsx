import { signal } from '@preact/signals'
import { useEffect, useState } from 'preact/hooks'
import { useLocation } from 'wouter-preact'
import { getMap, listOccurrences } from '../../api/endpoints'
import type { MapPoint, Occurrence, OccurrenceStatus } from '../../api/types'
import { MapView } from '../../components/MapView'
import { OccurrenceCard } from '../../components/OccurrenceCard'
import { ErrorBox, Loading } from '../../components/Spinner'
import { StatusBadge } from '../../components/StatusBadge'
import { STATUS, STATUS_ORDER } from '../../lib/status'
import { categories } from '../../store/categories'

// Estado no módulo: os filtros sobrevivem à ida ao detalhe e à volta.
const view = signal<'list' | 'map'>('list')
const searchInput = signal('')
const search = signal('')
const category = signal('')
const status = signal<OccurrenceStatus | ''>('')
let debounce: ReturnType<typeof setTimeout> | undefined

function clearFilters() {
  clearTimeout(debounce)
  searchInput.value = ''
  search.value = ''
  category.value = ''
  status.value = ''
}

const PAGE_SIZE = 20

export function Explore() {
  const [, navigate] = useLocation()
  const [items, setItems] = useState<Occurrence[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [points, setPoints] = useState<MapPoint[]>([])
  const [selected, setSelected] = useState<string | null>(null)

  const params = { search: search.value, category: category.value, status: status.value }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    listOccurrences({ ...params, page: 1, limit: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return
        setItems(res.data)
        setPage(1)
        setTotalPages(res.pagination.totalPages)
        setTotal(res.pagination.total)
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [params.search, params.category, params.status, reloadKey])

  useEffect(() => {
    if (view.value !== 'map') return
    let cancelled = false
    getMap({ category: params.category, status: params.status })
      .then((pts) => {
        if (cancelled) return
        const valid = pts.filter((p) => p.latitude != null && p.longitude != null)
        setPoints(valid)
        setSelected((cur) => (valid.some((p) => p.id === cur) ? cur : (valid[0]?.id ?? null)))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [view.value, params.category, params.status])

  async function loadMore() {
    const next = page + 1
    const res = await listOccurrences({ ...params, page: next, limit: PAGE_SIZE })
    setItems((cur) => [...cur, ...res.data])
    setPage(next)
    setTotalPages(res.pagination.totalPages)
  }

  function onSearch(value: string) {
    searchInput.value = value
    clearTimeout(debounce)
    debounce = setTimeout(() => (search.value = value.trim()), 300)
  }

  const selectedPoint = points.find((p) => p.id === selected)
  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
      active ? 'bg-resolve-primary text-white border-resolve-primary' : 'bg-white text-resolve-text border-resolve-border hover:bg-resolve-bg'
    }`
  const statusChip = (active: boolean) =>
    `px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition ${
      active ? 'bg-resolve-action text-white border-resolve-action' : 'bg-white text-resolve-muted border-resolve-border hover:text-resolve-text'
    }`

  return (
    <div class="px-4 pt-4 space-y-3.5 fade-in">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="font-display font-bold text-lg text-resolve-text">Explorar ocorrências</h1>
          <p data-testid="explore-count" class="text-xs text-resolve-muted">
            {total == null ? 'Carregando...' : `${total} registro(s) encontrado(s) na cidade`}
          </p>
        </div>
        <div class="flex bg-white p-1 rounded-xl border border-resolve-border">
          {(['list', 'map'] as const).map((v) => (
            <button
              onClick={() => (view.value = v)}
              class={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                view.value === v ? 'bg-resolve-primary text-white' : 'text-resolve-muted hover:text-resolve-text'
              }`}
            >
              {v === 'list' ? 'Lista' : 'Mapa'}
            </button>
          ))}
        </div>
      </div>

      <div class="relative">
        <svg class="w-4 h-4 text-resolve-muted absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" stroke-linecap="round" />
        </svg>
        <input
          type="search"
          value={searchInput.value}
          onInput={(e) => onSearch(e.currentTarget.value)}
          placeholder="Buscar por problema, rua ou bairro..."
          class="w-full pl-10 pr-4 py-2.5 bg-white border border-resolve-border rounded-xl text-base sm:text-sm text-resolve-text focus:outline-none focus:border-resolve-action"
        />
      </div>

      <div class="space-y-2">
        <div class="flex gap-1.5 overflow-x-auto pb-1 custom-scroll">
          <button onClick={() => (category.value = '')} class={chip(category.value === '')}>
            Todas categorias
          </button>
          {categories.value.map((c) => (
            <button onClick={() => (category.value = c.slug)} class={chip(category.value === c.slug)}>
              {c.name}
            </button>
          ))}
        </div>
        <div class="flex gap-1.5 overflow-x-auto pb-1 custom-scroll">
          <button onClick={() => (status.value = '')} class={statusChip(status.value === '')}>
            Todas situações
          </button>
          {STATUS_ORDER.map((st) => (
            <button onClick={() => (status.value = st)} class={statusChip(status.value === st)}>
              {STATUS[st].label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorBox message="Não foi possível carregar as ocorrências." onRetry={() => setReloadKey((k) => k + 1)} />
      ) : loading && total == null ? (
        <Loading />
      ) : total === 0 ? (
        <div class="bg-white rounded-2xl p-6 border border-resolve-border text-center space-y-2">
          <p class="font-display font-bold text-sm text-resolve-text">Nenhuma ocorrência encontrada</p>
          <p class="text-xs text-resolve-muted">Tente ajustar os filtros ou registre este problema para a comunidade.</p>
          <button onClick={clearFilters} class="mt-2 px-4 py-2 rounded-xl bg-resolve-bg text-resolve-primary text-xs font-semibold">
            Limpar filtros
          </button>
        </div>
      ) : view.value === 'list' ? (
        <div class="space-y-3">
          {items.map((occ) => (
            <OccurrenceCard key={occ.id} occ={occ} />
          ))}
          {page < totalPages && (
            <button
              onClick={loadMore}
              class="w-full py-2.5 px-4 rounded-xl bg-white border border-resolve-border text-xs font-semibold text-resolve-primary hover:bg-resolve-bg transition"
            >
              Carregar mais
            </button>
          )}
        </div>
      ) : (
        <div class="bg-white rounded-2xl border border-resolve-border overflow-hidden shadow-card">
          <div class="relative h-72 urban-map-grid isolate">
            <MapView points={points} selectedId={selected} onSelect={setSelected} />
            <span class="absolute top-2.5 left-3 z-[500] text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white/90 text-resolve-primary border border-resolve-border pointer-events-none">
              {points.length > 0 ? 'Toque em um marcador para ver detalhes' : 'Nenhuma ocorrência com localização nestes filtros'}
            </span>
          </div>
          {selectedPoint && (
            <div data-testid="map-card" class="p-3.5 border-t border-resolve-border bg-white space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="text-[11px] font-semibold text-resolve-action">{selectedPoint.neighborhood ?? 'Sem bairro'}</span>
                  <h3 class="font-display font-bold text-sm text-resolve-text">{selectedPoint.title}</h3>
                </div>
                <StatusBadge status={selectedPoint.status} size="xs" />
              </div>
              <button
                onClick={() => navigate(`/ocorrencia/${selectedPoint.id}`)}
                class="w-full py-2.5 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white text-xs font-semibold transition"
              >
                Abrir detalhes e participar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
