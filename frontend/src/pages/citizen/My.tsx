import { signal } from '@preact/signals'
import { useLocation } from 'wouter-preact'
import { myConfirmations, myOccurrences } from '../../api/endpoints'
import type { Occurrence } from '../../api/types'
import { OccurrenceCard } from '../../components/OccurrenceCard'
import { ErrorBox, Loading } from '../../components/Spinner'
import { useAsync } from '../../lib/useAsync'
import { loadNeedsAction } from '../../store/pending'
import { openAuth, session } from '../../store/session'

type Tab = 'all' | 'created' | 'confirmed'
const tab = signal<Tab>('all')

interface Item {
  occ: Occurrence
  created: boolean
  confirmed: boolean
}

async function loadMy() {
  const [created, confirmations] = await Promise.all([myOccurrences(), myConfirmations()])
  const map = new Map<string, Item>()
  for (const o of created) map.set(o.id, { occ: o, created: true, confirmed: false })
  for (const c of confirmations) {
    const cur = map.get(c.occurrence.id)
    if (cur) cur.confirmed = true
    else map.set(c.occurrence.id, { occ: c.occurrence, created: false, confirmed: true })
  }
  const items = [...map.values()].sort((a, b) => b.occ.createdAt.localeCompare(a.occ.createdAt))
  const needsAction = await loadNeedsAction(confirmations.map((c) => c.occurrence))
  return { items, needsAction }
}

export function My() {
  const user = session.value?.user
  if (!user) return <VisitorCta />
  return <MyList name={user.name} userId={user.id} />
}

function MyList({ name, userId }: { name: string; userId: string }) {
  const [, navigate] = useLocation()
  const { data, error, reload } = useAsync(loadMy, [userId])

  if (error) return <div class="px-4 pt-4"><ErrorBox message="Não foi possível carregar suas ocorrências." onRetry={reload} /></div>
  if (!data) return <Loading />

  const list = data.items.filter((i) => (tab.value === 'created' ? i.created : tab.value === 'confirmed' ? i.confirmed : true))
  const tabCls = (t: Tab) => `py-2 rounded-lg text-xs font-semibold transition ${tab.value === t ? 'bg-resolve-primary text-white' : 'text-resolve-muted'}`

  return (
    <div class="px-4 pt-4 space-y-4 fade-in">
      <div>
        <h1 class="font-display font-bold text-lg text-resolve-text">Minhas ocorrências</h1>
        <p class="text-xs text-resolve-muted">Registros criados ou confirmados por {name}</p>
      </div>

      {data.needsAction.length > 0 && (
        <div data-testid="needs-action" class="p-3.5 rounded-2xl bg-[#E6F4EC] border border-resolve-mint space-y-2">
          <span class="text-[11px] font-bold uppercase tracking-wider text-resolve-action block">Precisa da sua validação</span>
          {data.needsAction.map((o) => (
            <button
              onClick={() => navigate(`/ocorrencia/${o.id}`)}
              class="w-full text-left p-2.5 rounded-xl bg-white border border-resolve-mint/60 flex items-center justify-between gap-2"
            >
              <span class="text-xs font-bold text-resolve-primary truncate">{o.title}</span>
              <span class="text-xs font-bold text-resolve-action shrink-0">Validar →</span>
            </button>
          ))}
        </div>
      )}

      <div class="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-resolve-border">
        <button onClick={() => (tab.value = 'all')} class={tabCls('all')}>
          Todas ({data.items.length})
        </button>
        <button onClick={() => (tab.value = 'created')} class={tabCls('created')}>
          Criadas
        </button>
        <button onClick={() => (tab.value = 'confirmed')} class={tabCls('confirmed')}>
          Confirmadas
        </button>
      </div>

      <div class="space-y-3">
        {list.length === 0 ? (
          <div class="bg-white rounded-2xl p-6 border border-resolve-border text-center space-y-2">
            <p class="font-display font-bold text-sm text-resolve-text">Nenhuma ocorrência nesta aba</p>
            <p class="text-xs text-resolve-muted">Explore problemas próximos ou registre uma nova ocorrência.</p>
          </div>
        ) : (
          list.map((i) => <OccurrenceCard key={i.occ.id} occ={i.occ} />)
        )}
      </div>
    </div>
  )
}

function VisitorCta() {
  return (
    <div class="px-4 pt-6 space-y-4 fade-in">
      <div class="bg-white rounded-2xl p-6 border border-resolve-border shadow-card text-center space-y-3">
        <div class="w-12 h-12 rounded-2xl bg-resolve-bg text-resolve-primary flex items-center justify-center mx-auto">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M9 11l3 3L22 4" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
        <h1 class="font-display font-bold text-lg text-resolve-text">Acompanhe suas participações</h1>
        <p class="text-xs text-resolve-muted leading-relaxed">
          Entre na sua conta ou crie um cadastro gratuito para visualizar as ocorrências que você registrou, confirmou ou precisa validar.
        </p>
        <div class="pt-2 space-y-2">
          <button onClick={() => openAuth('login')} class="w-full py-3 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-sm transition">
            Entrar na minha conta
          </button>
          <button
            onClick={() => openAuth('register')}
            class="w-full py-2.5 px-4 rounded-xl bg-resolve-bg hover:bg-resolve-mint/25 text-resolve-primary border border-resolve-border font-semibold text-xs transition"
          >
            Criar conta gratuita
          </button>
        </div>
      </div>
    </div>
  )
}
