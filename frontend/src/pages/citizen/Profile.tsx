import { useLocation } from 'wouter-preact'
import { me, myConfirmations, myOccurrences } from '../../api/endpoints'
import { ErrorBox, Loading } from '../../components/Spinner'
import { initials } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'
import { logout, openAuth, session } from '../../store/session'

async function loadProfile() {
  const [user, created, confirmed] = await Promise.all([me(), myOccurrences(), myConfirmations()])
  return { user, created: created.length, confirmed: confirmed.length }
}

export function Profile() {
  const user = session.value?.user
  if (!user) return <VisitorProfile />
  return <UserProfile userId={user.id} />
}

function UserProfile({ userId }: { userId: string }) {
  const [, navigate] = useLocation()
  const { data, error, reload } = useAsync(loadProfile, [userId])
  if (error) return <div class="px-4 pt-4"><ErrorBox message="Não foi possível carregar seu perfil." onRetry={reload} /></div>
  if (!data) return <Loading />
  const { user } = data
  const admin = user.role === 'ADMIN'

  return (
    <div class="px-4 pt-4 space-y-4 fade-in">
      <div class="bg-white rounded-2xl p-5 border border-resolve-border shadow-card text-center">
        <div class="w-16 h-16 rounded-2xl bg-resolve-primary text-resolve-mint font-display font-extrabold text-xl flex items-center justify-center mx-auto">
          {initials(user.name)}
        </div>
        <h1 data-testid="profile-name" class="font-display font-bold text-lg text-resolve-text mt-3">
          {user.name}
        </h1>
        <p class="text-xs text-resolve-muted">{user.email}</p>
        <span class="inline-block mt-2 px-3 py-1 rounded-full bg-resolve-bg text-resolve-primary text-[11px] font-semibold">
          {admin ? 'Gestão Urbana' : 'Cidadão'}
        </span>
      </div>

      {!admin && (
        <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-3">
          <h2 class="font-display font-bold text-sm text-resolve-text">Sua participação cívica</h2>
          <div class="grid grid-cols-2 gap-2 text-center">
            <div class="p-3 rounded-xl bg-resolve-bg">
              <span data-testid="profile-created" class="font-display font-extrabold text-lg text-resolve-primary block">
                {data.created}
              </span>
              <span class="text-[11px] text-resolve-muted">Registros</span>
            </div>
            <div class="p-3 rounded-xl bg-resolve-bg">
              <span data-testid="profile-confirmed" class="font-display font-extrabold text-lg text-resolve-action block">
                {data.confirmed}
              </span>
              <span class="text-[11px] text-resolve-muted">Confirmações</span>
            </div>
          </div>
        </div>
      )}

      <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-3">
        <h2 class="font-display font-bold text-sm text-resolve-text">Conta</h2>
        <div class="flex flex-col gap-2">
          {admin && (
            <button onClick={() => navigate('/admin')} class="w-full py-2.5 px-4 rounded-xl bg-resolve-primary text-white text-xs font-semibold">
              Abrir Painel Administrativo
            </button>
          )}
          <button
            onClick={logout}
            class="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold border border-rose-200 transition"
          >
            Sair da conta
          </button>
        </div>
      </div>
    </div>
  )
}

function VisitorProfile() {
  return (
    <div class="px-4 pt-5 space-y-4 fade-in">
      <div class="bg-white rounded-2xl p-6 border border-resolve-border shadow-card text-center space-y-3">
        <div class="w-16 h-16 rounded-2xl bg-resolve-bg text-resolve-primary border border-resolve-border flex items-center justify-center mx-auto">
          <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
        <div>
          <h1 class="font-display font-bold text-lg text-resolve-text">Você está navegando como visitante</h1>
          <p class="text-xs text-resolve-muted mt-1 leading-relaxed">
            Crie sua conta ou entre para registrar ocorrências, confirmar problemas próximos e validar soluções da comunidade.
          </p>
        </div>
        <div class="pt-2 space-y-2.5">
          <button
            onClick={() => openAuth('login')}
            class="w-full py-3 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-sm shadow-sm transition"
          >
            Entrar na conta
          </button>
          <button
            onClick={() => openAuth('register')}
            class="w-full py-3 px-4 rounded-xl bg-white hover:bg-resolve-bg text-resolve-primary border border-resolve-border font-semibold text-sm transition"
          >
            Criar nova conta
          </button>
        </div>
      </div>
    </div>
  )
}
