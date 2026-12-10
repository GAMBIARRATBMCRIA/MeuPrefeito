import { useState } from 'preact/hooks'
import { ApiError } from '../../api/client'
import { confirm, getConfirmations, getHistory, getOccurrence, getValidations, vote } from '../../api/endpoints'
import { BackButton } from '../../components/BackButton'
import { ContestModal } from '../../components/ContestModal'
import { OccurrenceImage } from '../../components/OccurrenceImage'
import { ResolutionBlock } from '../../components/ResolutionBlock'
import { ErrorBox, Loading } from '../../components/Spinner'
import { StatusBadge } from '../../components/StatusBadge'
import { Timeline } from '../../components/Timeline'
import { formatDateTime, shortCode } from '../../lib/format'
import { go } from '../../lib/nav'
import { toast } from '../../lib/toast'
import { useAsync } from '../../lib/useAsync'
import { refreshPending } from '../../store/pending'
import { requireLogin, session } from '../../store/session'

async function loadDetail(id: string) {
  const [occ, history, confirmations, validations] = await Promise.all([
    getOccurrence(id),
    getHistory(id),
    getConfirmations(id),
    getValidations(id),
  ])
  return { occ, history, confirmations, validations: occ.resolution ? validations : null }
}

function back() {
  if (window.history.length > 1) window.history.back()
  else go('/')
}

export function Detail({ id }: { id: string }) {
  const user = session.value?.user
  const { data, error, reload } = useAsync(() => loadDetail(id), [id, user?.id])
  const [busy, setBusy] = useState(false)
  const [contestOpen, setContestOpen] = useState(false)

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <div class="px-4 pt-4 pb-6 space-y-4 fade-in">
        <BackButton label="Voltar" onClick={back} />
        {notFound ? (
          <div class="bg-white rounded-2xl p-6 border border-resolve-border text-center space-y-2">
            <p class="font-display font-bold text-sm text-resolve-text">Ocorrência não encontrada</p>
            <p class="text-xs text-resolve-muted">Ela pode ter sido removida ou o link está incorreto.</p>
            <button onClick={() => go('/explorar')} class="mt-2 px-4 py-2 rounded-xl bg-resolve-bg text-resolve-primary text-xs font-semibold">
              Explorar ocorrências
            </button>
          </div>
        ) : (
          <ErrorBox message="Não foi possível carregar a ocorrência." onRetry={reload} />
        )}
      </div>
    )
  }
  if (!data) return <Loading />

  const { occ, history, confirmations, validations } = data
  const isAuthor = !!user && user.id === occ.reporterId
  const viewer = !user ? 'visitor' : user.role === 'ADMIN' ? 'admin' : isAuthor ? 'author' : 'citizen'
  const count = confirmations.count
  const here = `/ocorrencia/${id}`

  async function onConfirm() {
    if (!user) {
      requireLogin(here, 'Identifique-se para confirmar que também encontrou este problema.')
      return
    }
    setBusy(true)
    try {
      await confirm(id)
      toast('Sua confirmação foi adicionada. Obrigado por participar!')
    } catch (e) {
      if (e instanceof ApiError && e.code === 'ALREADY_CONFIRMED') toast('Sua confirmação já está registrada nesta ocorrência.', 'warning')
      else toast(e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.', 'danger')
    } finally {
      setBusy(false)
      reload()
      refreshPending()
    }
  }

  async function onVote(decision: 'RESOLVIDO' | 'AINDA_EXISTE', justification?: string) {
    if (!user) {
      requireLogin(here, 'Entre na sua conta para confirmar se o problema foi resolvido.')
      return
    }
    setBusy(true)
    try {
      const res = await vote(id, decision, justification)
      if (decision === 'AINDA_EXISTE') {
        setContestOpen(false)
        toast('Contestação registrada. A ocorrência retornou para análise.', 'danger')
      } else if (res.occurrenceStatus === 'VALIDADA') {
        toast('Obrigado! A ocorrência atingiu o quórum e foi marcada como Validada.')
      } else {
        toast('Obrigado por ajudar a verificar essa solução!')
      }
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.', e instanceof ApiError && e.status === 409 ? 'warning' : 'danger')
    } finally {
      setBusy(false)
      reload()
      refreshPending()
    }
  }

  function onContest() {
    if (!user) {
      requireLogin(here, 'Identifique-se para contestar uma solução apresentada.')
      return
    }
    setContestOpen(true)
  }

  return (
    <div class="px-4 pt-4 pb-6 space-y-4 fade-in">
      <div class="flex items-center justify-between">
        <BackButton label="Voltar" onClick={back} />
        <span class="text-xs font-semibold text-resolve-muted">{shortCode(occ.id)}</span>
      </div>

      <div class="bg-white rounded-2xl border border-resolve-border shadow-card overflow-hidden">
        <OccurrenceImage src={occ.imageUrl} alt={occ.title} class="w-full h-52 object-cover bg-resolve-bg" />
        <div class="p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold text-resolve-action">{occ.category.name}</span>
            <span data-testid="detail-status">
              <StatusBadge status={occ.status} />
            </span>
          </div>
          <h1 class="font-display font-bold text-lg text-resolve-text leading-snug">{occ.title}</h1>
          <p class="text-xs sm:text-sm text-resolve-text/90 leading-relaxed whitespace-pre-line">{occ.description}</p>
          <div class="pt-2 border-t border-resolve-border text-xs text-resolve-muted space-y-1">
            <p>
              <strong class="text-resolve-text">Localização:</strong> {occ.address || 'Sem referência informada'}
            </p>
            <p>
              <strong class="text-resolve-text">Bairro:</strong> {occ.neighborhood || 'Não informado'}
            </p>
            <p>
              <strong class="text-resolve-text">Registrado por:</strong> {occ.reporter.name} • {formatDateTime(occ.createdAt)}
            </p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-3">
        <div>
          <p data-testid="confirmation-count" class="font-display font-bold text-sm text-resolve-text">
            {count} {count === 1 ? 'pessoa identificou' : 'pessoas identificaram'} esse problema
          </p>
          <p class="text-xs text-resolve-muted">Confirme se você também presenciou essa situação no local.</p>
        </div>

        {occ.status !== 'VALIDADA' &&
          viewer !== 'admin' &&
          (viewer === 'author' ? (
            <p data-testid="author-note" class="w-full py-3 px-4 rounded-xl bg-resolve-bg text-resolve-primary border border-resolve-border text-xs sm:text-sm font-semibold text-center">
              Você registrou este problema
            </p>
          ) : (
            <button
              data-testid="confirm-button"
              onClick={onConfirm}
              disabled={confirmations.confirmedByMe || busy}
              class={`w-full py-3 px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
                confirmations.confirmedByMe
                  ? 'bg-resolve-bg text-resolve-primary border border-resolve-mint cursor-default'
                  : 'bg-resolve-action hover:bg-resolve-actionHover text-white shadow-sm'
              }`}
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>{confirmations.confirmedByMe ? 'Você já confirmou esse problema' : 'Também encontrei esse problema'}</span>
            </button>
          ))}
      </div>

      <ResolutionBlock
        occ={occ}
        summary={validations}
        viewer={viewer}
        busy={busy}
        onResolved={() => onVote('RESOLVIDO')}
        onContest={onContest}
      />

      <Timeline entries={history} />

      <ContestModal open={contestOpen} onClose={() => setContestOpen(false)} onSubmit={(j) => onVote('AINDA_EXISTE', j)} />
    </div>
  )
}
