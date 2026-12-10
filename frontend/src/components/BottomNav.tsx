import { useLocation } from 'wouter-preact'
import { pendingValidationCount } from '../store/pending'
import { goNewReport } from '../lib/actions'

const base = 'flex flex-col items-center justify-center py-1.5 px-2 rounded-xl hover:text-resolve-primary transition min-w-[56px]'

function navClass(active: boolean) {
  return `${base} ${active ? 'text-resolve-primary font-semibold bg-resolve-bg' : 'text-resolve-muted'}`
}

export function BottomNav() {
  const [location, navigate] = useLocation()
  const active = (path: string) => location === path
  const homeActive = location === '/'
  const pending = pendingValidationCount.value

  return (
    <nav aria-label="Navegação principal do cidadão" class="bg-white border-t border-resolve-border px-1.5 py-1.5 flex items-center justify-around shrink-0 shadow-nav z-30">
      <button onClick={() => navigate('/perfil')} class={navClass(active('/perfil'))} aria-current={active('/perfil') ? 'page' : undefined}>
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        <span class="text-[11px] font-medium mt-0.5">Perfil</span>
      </button>

      <button onClick={() => navigate('/minhas')} class={`relative ${navClass(active('/minhas'))}`} aria-current={active('/minhas') ? 'page' : undefined}>
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M9 11l3 3L22 4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        {pending > 0 && (
          <span data-testid="nav-my-badge" class="absolute top-1 right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
            {pending}
          </span>
        )}
        <span class="text-[11px] font-medium mt-0.5">Minhas</span>
      </button>

      <button
        onClick={() => navigate('/')}
        aria-current={homeActive ? 'page' : undefined}
        class={
          homeActive
            ? 'flex flex-col items-center justify-center py-1.5 px-3.5 rounded-2xl bg-[#E6F2EC] border border-resolve-mint/70 text-resolve-primary font-semibold shadow-xs transition min-w-[66px]'
            : 'flex flex-col items-center justify-center py-1.5 px-3.5 rounded-2xl bg-[#F3F8F5] border border-resolve-border text-resolve-muted hover:text-resolve-primary transition min-w-[66px]'
        }
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span class="text-[11px] font-bold mt-0.5">Início</span>
      </button>

      <button onClick={() => navigate('/explorar')} class={navClass(active('/explorar'))} aria-current={active('/explorar') ? 'page' : undefined}>
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" stroke-linecap="round" />
        </svg>
        <span class="text-[11px] font-medium mt-0.5">Explorar</span>
      </button>

      <button onClick={goNewReport} class="flex flex-col items-center justify-center py-1 px-2 rounded-xl text-resolve-primary hover:opacity-95 transition min-w-[60px]">
        <span class="w-8 h-8 rounded-xl bg-resolve-action text-white flex items-center justify-center shadow-sm">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24">
            <line x1="12" y1="5" x2="12" y2="19" stroke-linecap="round" />
            <line x1="5" y1="12" x2="19" y2="12" stroke-linecap="round" />
          </svg>
        </span>
        <span class="text-[11px] font-semibold text-resolve-action mt-0.5">Registrar</span>
      </button>
    </nav>
  )
}
