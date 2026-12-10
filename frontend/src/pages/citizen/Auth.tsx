import { useState } from 'preact/hooks'
import { ApiError } from '../../api/client'
import { login, register } from '../../api/endpoints'
import type { AuthResponse } from '../../api/types'
import { BackButton } from '../../components/BackButton'
import { Logo } from '../../components/Logo'
import { initials } from '../../lib/format'
import { go } from '../../lib/nav'
import { toast } from '../../lib/toast'
import { authContextMessage, authMode, postAuthRedirect, setSession } from '../../store/session'

// Contas do seed para testes no navegador. Só existem no modo DEV (removidas do build).
const DEV_ACCOUNTS = import.meta.env.DEV
  ? [
      { name: 'Maria Silva', email: 'maria@resolveai.dev', password: 'Citizen@123', note: 'Cidadã' },
      { name: 'João Costa', email: 'joao@resolveai.dev', password: 'Citizen@123', note: 'Cidadão' },
      { name: 'Ana Ferreira', email: 'ana@resolveai.dev', password: 'Citizen@123', note: 'Cidadã' },
      { name: 'Pedro Souza', email: 'pedro@resolveai.dev', password: 'Citizen@123', note: 'Cidadão' },
      { name: 'Admin ResolveAI', email: 'admin@resolveai.dev', password: 'Admin@123', note: 'Gestão Urbana' },
    ]
  : []

const inputCls =
  'w-full px-3.5 py-2.5 bg-resolve-bg/50 border border-resolve-border rounded-xl text-base sm:text-sm text-resolve-text focus:outline-none focus:border-resolve-action'

const FIELD_MESSAGES: Record<string, string> = {
  name: 'Informe um nome entre 2 e 100 caracteres.',
  email: 'Informe um endereço de e-mail válido.',
  password: 'A senha precisa de 8+ caracteres, 1 letra maiúscula e 1 número.',
}

type Errors = Partial<Record<string, string>>

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p class="text-[11px] text-rose-700 mt-1 font-medium">{msg}</p> : null
}

export function finishAuth(res: AuthResponse, welcome: string) {
  setSession(res)
  authContextMessage.value = ''
  toast(welcome)
  const target = postAuthRedirect.value ?? (res.user.role === 'ADMIN' ? '/admin' : '/')
  postAuthRedirect.value = null
  go(target)
}

function handleApiError(e: unknown, setErrors: (e: Errors) => void) {
  if (e instanceof ApiError) {
    if (e.code === 'VALIDATION_ERROR' && e.details) {
      const errs: Errors = {}
      for (const d of e.details) errs[d.field] = FIELD_MESSAGES[d.field] ?? d.message
      setErrors(errs)
    }
    toast(e.message, 'danger')
  } else {
    toast('Erro inesperado. Tente novamente.', 'danger')
  }
}

export function Auth() {
  const mode = authMode.value
  const [step, setStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirm, setRegConfirm] = useState('')
  const [terms, setTerms] = useState(true)

  function switchMode(m: 'login' | 'register') {
    authMode.value = m
    setStep(1)
    setErrors({})
  }

  async function doLogin(email: string, password: string) {
    setBusy(true)
    try {
      const res = await login(email, password)
      finishAuth(res, `Bem-vindo(a) de volta, ${res.user.name}!`)
    } catch (e) {
      handleApiError(e, setErrors)
    } finally {
      setBusy(false)
    }
  }

  function onLogin(e: Event) {
    e.preventDefault()
    if (!loginEmail.trim() || !loginPassword) {
      toast('Informe seu e-mail e sua senha para entrar.', 'warning')
      return
    }
    doLogin(loginEmail.trim().toLowerCase(), loginPassword)
  }

  function onNextStep() {
    const errs: Errors = {}
    if (regName.trim().length < 2) errs.name = 'Informe seu nome completo para continuar.'
    if (!/^\S+@\S+\.\S+$/.test(regEmail.trim())) errs.email = 'Informe um endereço de e-mail válido.'
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast(Object.values(errs)[0]!, 'warning')
      return
    }
    setStep(2)
  }

  async function onRegister(e: Event) {
    e.preventDefault()
    const errs: Errors = {}
    if (regPassword.length < 8 || !/[A-Z]/.test(regPassword) || !/[0-9]/.test(regPassword)) errs.password = FIELD_MESSAGES.password
    else if (regPassword !== regConfirm) errs.confirm = 'As senhas digitadas não coincidem.'
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast(Object.values(errs)[0]!, 'warning')
      return
    }
    if (!terms) {
      toast('Confirme o aceite de participação e privacidade.', 'warning')
      return
    }
    setBusy(true)
    try {
      const res = await register(regName.trim(), regEmail.trim().toLowerCase(), regPassword)
      finishAuth(res, `Conta criada com sucesso! Bem-vindo(a), ${res.user.name}.`)
    } catch (e) {
      handleApiError(e, (errs) => {
        setErrors(errs)
        if (errs.name || errs.email) setStep(1)
      })
    } finally {
      setBusy(false)
    }
  }

  // Preact tipa <input> como união discriminada por `type`; o cast evita o falso erro.
  const pwType = (showPassword ? 'text' : 'password') as 'text'

  const eyeButton = (
    <button
      type="button"
      onClick={() => setShowPassword(!showPassword)}
      aria-label="Mostrar ou ocultar senha"
      class="absolute right-3 top-1/2 -translate-y-1/2 text-resolve-muted hover:text-resolve-text p-1"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    </button>
  )

  return (
    <div class="min-h-full flex flex-col justify-between px-4 pt-4 pb-6 space-y-4 fade-in">
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <BackButton label="Voltar ao início" onClick={() => go('/')} />
          <span class="text-[11px] font-medium text-resolve-muted">Identificação cidadã</span>
        </div>

        <div class="bg-resolve-primary text-white rounded-2xl p-4 shadow-card">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-xl bg-white/10 border border-resolve-mint/30 flex items-center justify-center shrink-0">
              <Logo class="w-7 h-7" />
            </div>
            <div>
              <h1 class="font-display font-extrabold text-base leading-tight">
                {mode === 'register' ? 'Crie sua conta no Meu Prefeito' : 'Bem-vindo de volta'}
              </h1>
              <p class="text-xs text-white/80 mt-0.5 leading-snug">
                {mode === 'register'
                  ? 'Participe registrando problemas e validando melhorias no seu bairro.'
                  : 'A cidade informa. A comunidade acompanha.'}
              </p>
            </div>
          </div>
        </div>

        {authContextMessage.value && (
          <div data-testid="auth-context" class="p-3 rounded-xl bg-teal-50 border border-resolve-mint text-xs text-resolve-primary flex items-start gap-2.5">
            <svg class="w-4 h-4 text-resolve-action shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span class="leading-relaxed font-medium">{authContextMessage.value}</span>
          </div>
        )}

        <div class="grid grid-cols-2 gap-1.5 bg-white p-1.5 rounded-2xl border border-resolve-border shadow-xs" role="tablist">
          {(['login', 'register'] as const).map((m) => (
            <button
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              class={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
                mode === m ? 'bg-resolve-primary text-white shadow-xs' : 'text-resolve-muted hover:text-resolve-text'
              }`}
            >
              {m === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
          ))}
        </div>

        {mode === 'login' && (
          <>
            <form onSubmit={onLogin} class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-3.5">
              <div>
                <label for="authLoginEmail" class="block text-xs font-semibold text-resolve-text mb-1">E-mail *</label>
                <input
                  id="authLoginEmail"
                  type="email"
                  autoComplete="email"
                  value={loginEmail}
                  onInput={(e) => setLoginEmail(e.currentTarget.value)}
                  placeholder="seuemail@exemplo.com"
                  class={inputCls}
                />
                <FieldError msg={errors.email} />
              </div>
              <div>
                <label for="authLoginPassword" class="block text-xs font-semibold text-resolve-text mb-1">Senha *</label>
                <div class="relative">
                  <input
                    id="authLoginPassword"
                    type={pwType}
                    autoComplete="current-password"
                    value={loginPassword}
                    onInput={(e) => setLoginPassword(e.currentTarget.value)}
                    placeholder="Digite sua senha"
                    class={`${inputCls} pl-3.5 pr-11`}
                  />
                  {eyeButton}
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                class="w-full py-3 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-sm shadow-sm transition disabled:opacity-70"
              >
                {busy ? 'Entrando...' : 'Entrar na conta'}
              </button>
            </form>

            {DEV_ACCOUNTS.length > 0 && (
              <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-2.5">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-resolve-text">Acesso rápido (contas do seed)</span>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-resolve-bg text-resolve-primary">Só em DEV</span>
                </div>
                <p class="text-[11px] text-resolve-muted leading-relaxed">Use uma identidade pronta para testar confirmações e validações independentes:</p>
                <div class="space-y-1.5">
                  {DEV_ACCOUNTS.map((u) => (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => doLogin(u.email, u.password)}
                      class="w-full flex items-center justify-between p-2.5 rounded-xl border border-resolve-border hover:border-resolve-mint bg-resolve-bg/40 hover:bg-resolve-bg text-left transition"
                    >
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-7 h-7 rounded-lg bg-resolve-primary text-resolve-mint font-display font-bold text-xs flex items-center justify-center shrink-0">
                          {initials(u.name)}
                        </span>
                        <div class="min-w-0">
                          <p class="text-xs font-semibold text-resolve-text truncate">{u.name}</p>
                          <p class="text-[11px] text-resolve-muted truncate">{u.note}</p>
                        </div>
                      </div>
                      <span class="text-xs font-semibold text-resolve-action shrink-0">Entrar →</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {mode === 'register' && (
          <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-4">
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-[11px] font-semibold">
                <span class="text-resolve-action uppercase tracking-wider">Passo {step} de 2</span>
                <span class="text-resolve-muted">{step === 1 ? 'Identificação básica' : 'Segurança da conta'}</span>
              </div>
              <div class="w-full h-1.5 bg-resolve-bg rounded-full overflow-hidden">
                <div class="h-full bg-resolve-action transition-all duration-300 rounded-full" style={{ width: `${step * 50}%` }} />
              </div>
            </div>

            {step === 1 ? (
              <div class="space-y-3.5">
                <div>
                  <label for="regNameInput" class="block text-xs font-semibold text-resolve-text mb-1">Nome completo *</label>
                  <input id="regNameInput" type="text" value={regName} onInput={(e) => setRegName(e.currentTarget.value)} placeholder="Ex.: João Pedro Silva" class={inputCls} />
                  <FieldError msg={errors.name} />
                  <p class="text-[11px] text-resolve-muted mt-1">Seu nome identifica suas contribuições de forma transparente na comunidade.</p>
                </div>
                <div>
                  <label for="regEmailInput" class="block text-xs font-semibold text-resolve-text mb-1">E-mail *</label>
                  <input id="regEmailInput" type="email" value={regEmail} onInput={(e) => setRegEmail(e.currentTarget.value)} placeholder="voce@exemplo.com" class={inputCls} />
                  <FieldError msg={errors.email} />
                </div>
                <button
                  type="button"
                  onClick={onNextStep}
                  class="w-full py-3 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-sm shadow-sm transition"
                >
                  Continuar
                </button>
              </div>
            ) : (
              <form onSubmit={onRegister} class="space-y-3.5">
                <div>
                  <label for="regPasswordInput" class="block text-xs font-semibold text-resolve-text mb-1">Crie uma senha *</label>
                  <div class="relative">
                    <input
                      id="regPasswordInput"
                      type={pwType}
                      autoComplete="new-password"
                      value={regPassword}
                      onInput={(e) => setRegPassword(e.currentTarget.value)}
                      placeholder="Mínimo de 8 caracteres"
                      class={`${inputCls} pl-3.5 pr-11`}
                    />
                    {eyeButton}
                  </div>
                  {errors.password ? (
                    <FieldError msg={errors.password} />
                  ) : (
                    <p class="text-[11px] text-resolve-muted mt-1">Use ao menos 8 caracteres, com 1 letra maiúscula e 1 número.</p>
                  )}
                </div>
                <div>
                  <label for="regPasswordConfirmInput" class="block text-xs font-semibold text-resolve-text mb-1">Confirme a senha *</label>
                  <input
                    id="regPasswordConfirmInput"
                    type={pwType}
                    autoComplete="new-password"
                    value={regConfirm}
                    onInput={(e) => setRegConfirm(e.currentTarget.value)}
                    placeholder="Repita a senha"
                    class={inputCls}
                  />
                  <FieldError msg={errors.confirm} />
                </div>
                <label class="flex items-start gap-2.5 p-2.5 rounded-xl bg-resolve-bg/70 border border-resolve-border cursor-pointer">
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.currentTarget.checked)} class="mt-0.5 rounded accent-resolve-action" />
                  <span class="text-[11px] text-resolve-muted leading-snug">
                    Concordo em participar de forma colaborativa e sei que meus dados pessoais não serão expostos publicamente.
                  </span>
                </label>
                <div class="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    class="flex-1 py-3 px-3 rounded-xl bg-white border border-resolve-border text-resolve-text font-semibold text-xs sm:text-sm hover:bg-resolve-bg transition"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    class="flex-[2] py-3 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-xs sm:text-sm shadow-sm transition disabled:opacity-70"
                  >
                    {busy ? 'Criando conta...' : 'Concluir cadastro'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      <div class="text-center pt-2">
        <button type="button" onClick={() => go('/explorar')} class="text-xs font-medium text-resolve-muted hover:text-resolve-primary underline">
          Explorar ocorrências sem entrar agora
        </button>
      </div>
    </div>
  )
}
