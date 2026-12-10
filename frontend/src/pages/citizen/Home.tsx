import { useEffect, useState } from 'preact/hooks'
import { useLocation } from 'wouter-preact'
import { getValidations, listOccurrences } from '../../api/endpoints'
import type { Occurrence } from '../../api/types'
import { Logo } from '../../components/Logo'
import { NotificationsDrawer } from '../../components/NotificationsDrawer'
import { OccurrenceImage } from '../../components/OccurrenceImage'
import { QuickMenu } from '../../components/QuickMenu'
import { StatusBadge } from '../../components/StatusBadge'
import { goNewReport } from '../../lib/actions'
import { shortLabel } from '../../lib/categories'
import { distanceLabel, haversineKm, relativeTime } from '../../lib/format'
import { ensureUserPos, userPos } from '../../lib/geo'
import { useAsync } from '../../lib/useAsync'
import { isAdmin, session } from '../../store/session'

const HERO_CITY_IMAGE = 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=960&q=80'

async function loadHome(userId: string | undefined, admin: boolean) {
  const [recentPage, totalPage, validatedPage, awaitingPage] = await Promise.all([
    listOccurrences({ limit: 20 }),
    listOccurrences({ limit: 1 }),
    listOccurrences({ status: 'VALIDADA', limit: 1 }),
    listOccurrences({ status: 'AGUARDANDO_VALIDACAO', limit: 50 }),
  ])

  // Banner: exclui as do próprio usuário (o autor não pode votar) e, se logado, as já votadas.
  let pending: Occurrence[] = admin ? [] : awaitingPage.data.filter((o) => o.reporterId !== userId)
  if (userId && pending.length > 0) {
    const summaries = await Promise.all(pending.map((o) => getValidations(o.id)))
    pending = pending.filter((_, i) => !summaries[i].votedByMe)
  }

  const total = totalPage.pagination.total
  const validated = validatedPage.pagination.total
  return { recent: recentPage.data, pending, total, validated, followed: total - validated }
}

export function Home() {
  const [, navigate] = useLocation()
  const user = session.value?.user
  const [drawer, setDrawer] = useState<'none' | 'notifications' | 'menu'>('none')
  const { data } = useAsync(() => loadHome(user?.id, isAdmin.value), [user?.id])

  useEffect(() => {
    ensureUserPos()
  }, [])

  const pos = userPos.value
  const recent = data?.recent ?? []
  const nearby = recent
    .map((o) => ({
      occ: o,
      km: pos && o.latitude != null && o.longitude != null ? haversineKm(pos, { lat: o.latitude, lng: o.longitude }) : null,
    }))
    .sort((a, b) => {
      if (a.km != null && b.km != null) return a.km - b.km
      if (a.km != null) return -1
      if (b.km != null) return 1
      return 0 // já vem ordenado pelos mais recentes
    })
    .slice(0, 3)
  const movements = [...recent].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4)
  const pending = data?.pending ?? []

  return (
    <div class="fade-in bg-white min-h-full">
      <div class="bg-resolve-primary text-white px-4 pt-3.5 pb-2.5 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <Logo class="w-9 h-9" />
          <div class="leading-none">
            <span class="font-display font-extrabold text-[17px] tracking-tight text-white block">Meu</span>
            <span class="font-display font-extrabold text-[17px] tracking-tight text-resolve-mint block -mt-0.5">Prefeito</span>
          </div>
        </div>
        <div class="flex items-center gap-1">
          <button onClick={() => setDrawer('notifications')} aria-label="Notificações e validações pendentes" class="relative p-2 rounded-xl text-white/90 hover:bg-white/10 transition">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            {pending.length > 0 && <span class="absolute top-2 right-2 w-2 h-2 rounded-full bg-resolve-mint ring-2 ring-resolve-primary" />}
          </button>
          <button onClick={() => setDrawer('menu')} aria-label="Menu rápido e conta" class="p-2 rounded-xl text-white/90 hover:bg-white/10 transition">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <line x1="4" y1="6" x2="20" y2="6" stroke-linecap="round" />
              <line x1="4" y1="12" x2="20" y2="12" stroke-linecap="round" />
              <line x1="4" y1="18" x2="20" y2="18" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <section class="relative bg-resolve-primary overflow-hidden">
        <div class="relative min-h-[206px] bg-gradient-to-r from-[#E6F0EC] via-[#EEF5F2] to-[#CBE5D8]">
          <img
            src={HERO_CITY_IMAGE}
            alt="Vista urbana arborizada"
            onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
            class="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div
            class="absolute inset-0"
            style={{ background: 'linear-gradient(92deg, #E8F1EE 0%, #EEF5F2 46%, rgba(238,245,242,0.52) 68%, rgba(238,245,242,0.06) 100%)' }}
          />
          <svg class="relative z-10 w-full h-6 block" viewBox="0 0 420 26" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,0 L420,0 L420,10 C320,2 235,4 155,16 C92,25 42,23 0,14 Z" fill="#123F3A" />
          </svg>
          <div class="relative z-10 px-5 pt-2 pb-10 max-w-[76%]">
            <h1 class="font-display font-extrabold text-[23px] leading-[1.18] tracking-tight text-resolve-primary">
              Sua cidade,
              <br />
              mais bem cuidada.
            </h1>
            <p class="text-[13px] text-[#354C44] mt-2 leading-[1.42] font-normal">Registre, acompanhe e ajude a resolver os problemas urbanos.</p>
          </div>
          <svg class="relative z-10 w-full h-9 block -mt-3" viewBox="0 0 420 38" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,16 C125,30 275,26 420,4 L420,38 L0,38 Z" fill="#66C79F" />
            <path d="M0,26 C135,36 285,33 420,17 L420,38 L0,38 Z" fill="#FFFFFF" />
          </svg>
        </div>
      </section>

      <div class="px-4 pt-1 pb-5 space-y-4 bg-white">
        {pending.length > 0 && (
          <button
            data-testid="validate-banner"
            onClick={() => navigate(`/ocorrencia/${pending[0].id}`)}
            class="w-full text-left p-3.5 rounded-2xl bg-[#EBF7F1] border border-resolve-mint flex items-center justify-between gap-3 hover:bg-[#E0F3E9] transition"
          >
            <div class="flex items-start gap-2.5 min-w-0">
              <span class="w-8 h-8 rounded-xl bg-resolve-action text-white flex items-center justify-center shrink-0 mt-0.5">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
                  <polyline points="20 6 9 17 4 12" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <div class="min-w-0">
                <span class="text-[11px] font-bold uppercase tracking-wider text-resolve-action block">Solução apresentada • Valide</span>
                <p class="text-xs font-semibold text-resolve-primary truncate mt-0.5">{pending[0].title}</p>
              </div>
            </div>
            <span class="text-xs font-bold text-resolve-action shrink-0">Verificar →</span>
          </button>
        )}

        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-1.5">
              <svg class="w-5 h-5 text-resolve-action shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
              </svg>
              <h2 class="font-display font-bold text-[16px] text-resolve-text">Ocorrências próximas</h2>
            </div>
            <button onClick={() => navigate('/explorar')} class="text-xs font-semibold text-resolve-primary hover:text-resolve-action inline-flex items-center gap-1 transition">
              <span>Ver todas</span>
              <span>→</span>
            </button>
          </div>

          <div class="divide-y divide-resolve-border border-t border-b border-resolve-border">
            {!data && <p class="py-6 text-center text-xs text-resolve-muted">Carregando ocorrências...</p>}
            {data && nearby.length === 0 && <p class="py-6 text-center text-xs text-resolve-muted">Nenhuma ocorrência registrada ainda.</p>}
            {nearby.map(({ occ, km }) => (
              <article
                data-testid="nearby-item"
                onClick={() => navigate(`/ocorrencia/${occ.id}`)}
                class="py-3 flex items-center gap-3 cursor-pointer hover:bg-resolve-bg/40 transition rounded-lg px-1"
              >
                <OccurrenceImage src={occ.imageUrl} alt={occ.title} class="w-20 h-14 rounded-xl object-cover shrink-0 border border-resolve-border bg-resolve-bg" />
                <div class="flex-1 min-w-0">
                  <h3 class="font-display font-bold text-[13.5px] text-resolve-text truncate">
                    {occ.neighborhood ?? 'Sem bairro'} • {shortLabel(occ.category)}
                  </h3>
                  <p class="text-[11.5px] text-resolve-muted truncate mt-0.5">{occ.title}</p>
                  <div class="flex items-center gap-1 text-[11px] text-resolve-muted mt-1">
                    <svg class="w-3 h-3 text-resolve-muted shrink-0" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
                    </svg>
                    <span>{km != null ? `${distanceLabel(km)} • ${relativeTime(occ.createdAt)}` : relativeTime(occ.createdAt)}</span>
                  </div>
                </div>
                <div class="shrink-0">
                  <StatusBadge status={occ.status} size="xs" />
                </div>
              </article>
            ))}
          </div>
        </div>

        <div class="rounded-2xl bg-[#DDF3E8] border border-resolve-mint/50 p-3.5 flex items-center gap-3">
          <div class="w-12 h-12 rounded-full bg-resolve-primary text-white flex items-center justify-center shrink-0">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke-linecap="round" stroke-linejoin="round" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </div>
          <div class="flex-1 min-w-0">
            <h3 class="font-display font-bold text-[13.5px] text-resolve-primary leading-tight">Encontrou um problema?</h3>
            <p class="text-[11.5px] text-[#354C44] leading-snug mt-0.5">Registre uma ocorrência e ajude sua comunidade.</p>
          </div>
          <button
            onClick={goNewReport}
            class="shrink-0 px-3.5 py-2.5 rounded-full bg-resolve-primary hover:bg-resolve-action text-white font-semibold text-xs shadow-xs transition whitespace-nowrap"
          >
            + Nova ocorrência
          </button>
        </div>

        <div class="grid grid-cols-3 gap-2 pt-1" data-testid="home-counters">
          <div class="p-2.5 rounded-xl bg-resolve-bg border border-resolve-border text-center">
            <span data-testid="count-total" class="font-display font-extrabold text-base text-resolve-primary block">{data?.total ?? '–'}</span>
            <span class="text-[11px] text-resolve-muted">Registradas</span>
          </div>
          <div class="p-2.5 rounded-xl bg-resolve-bg border border-resolve-border text-center">
            <span data-testid="count-followed" class="font-display font-extrabold text-base text-resolve-action block">{data?.followed ?? '–'}</span>
            <span class="text-[11px] text-resolve-muted">Acompanhadas</span>
          </div>
          <div class="p-2.5 rounded-xl bg-resolve-bg border border-resolve-border text-center">
            <span data-testid="count-validated" class="font-display font-extrabold text-base text-emerald-700 block">{data?.validated ?? '–'}</span>
            <span class="text-[11px] text-resolve-muted">Validadas</span>
          </div>
        </div>
      </div>

      <NotificationsDrawer open={drawer === 'notifications'} onClose={() => setDrawer('none')} pending={pending} recent={movements} />
      <QuickMenu open={drawer === 'menu'} onClose={() => setDrawer('none')} />
    </div>
  )
}
