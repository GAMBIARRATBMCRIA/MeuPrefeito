import type { ComponentChildren } from 'preact'
import { useLocation } from 'wouter-preact'
import { logout, session } from '../store/session'
import { Logo } from './Logo'

export function AdminShell({ children }: { children: ComponentChildren }) {
  const [, navigate] = useLocation()
  const user = session.value?.user

  return (
    <>
      <header class="bg-resolve-primary text-white px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 sticky top-0 z-40">
        <div class="flex items-center gap-2.5">
          <Logo class="w-8 h-8" />
          <div>
            <span class="font-display font-extrabold text-sm sm:text-base tracking-tight">Meu Prefeito</span>
            <p class="text-[11px] text-white/75 hidden sm:block">A cidade informa. A comunidade acompanha.</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 sm:gap-2">
          {user && <span class="hidden sm:inline text-xs font-semibold text-resolve-mint mr-1">{user.name}</span>}
          <button
            onClick={() => navigate('/')}
            class="text-xs font-semibold text-resolve-mint hover:text-white px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-resolve-mint/30 transition"
          >
            Ver app do cidadão
          </button>
          <button onClick={logout} class="text-xs font-medium text-white/80 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition">
            Sair
          </button>
        </div>
      </header>
      <section class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</section>
    </>
  )
}
