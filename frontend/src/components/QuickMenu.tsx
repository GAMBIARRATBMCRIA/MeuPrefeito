import { useLocation } from 'wouter-preact'
import { initials } from '../lib/format'
import { isAdmin, logout, openAuth, session } from '../store/session'
import { Modal } from './Modal'

export function QuickMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [, navigate] = useLocation()
  const user = session.value?.user

  return (
    <Modal open={open} onClose={onClose}>
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-resolve-border pb-3">
          {user ? (
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-resolve-primary text-resolve-mint font-display font-bold text-sm flex items-center justify-center shrink-0">
                {initials(user.name)}
              </div>
              <div class="min-w-0">
                <p class="font-display font-bold text-sm text-resolve-text truncate">{user.name}</p>
                <p class="text-[11px] text-resolve-muted truncate">{user.email}</p>
              </div>
            </div>
          ) : (
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-resolve-bg text-resolve-primary font-display font-bold text-sm flex items-center justify-center border border-resolve-border">?</div>
              <div>
                <p class="font-display font-bold text-sm text-resolve-text">Modo visitante</p>
                <p class="text-[11px] text-resolve-muted">Entre ou crie uma conta para participar</p>
              </div>
            </div>
          )}
          <button onClick={onClose} class="text-xs font-semibold text-resolve-muted hover:text-resolve-text p-1.5">
            Fechar
          </button>
        </div>

        {!user && (
          <div class="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onClose()
                openAuth('login')
              }}
              class="py-2.5 px-3 rounded-xl bg-resolve-action text-white text-xs font-semibold"
            >
              Entrar
            </button>
            <button
              onClick={() => {
                onClose()
                openAuth('register')
              }}
              class="py-2.5 px-3 rounded-xl bg-resolve-bg text-resolve-primary border border-resolve-border text-xs font-semibold"
            >
              Criar conta
            </button>
          </div>
        )}

        {user && (
          <div class="pt-2 border-t border-resolve-border space-y-2">
            {isAdmin.value && (
              <button
                onClick={() => {
                  onClose()
                  navigate('/admin')
                }}
                class="w-full py-2.5 px-4 rounded-xl bg-resolve-primary text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                Abrir Painel Administrativo
              </button>
            )}
            <button
              onClick={() => {
                onClose()
                logout()
              }}
              class="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold transition"
            >
              Sair da conta
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}
