import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { useLocation } from 'wouter-preact'
import { BottomNav } from './BottomNav'

/** Moldura de celular do mockup (no mobile vira tela cheia). */
export function CitizenShell({ children }: { children: ComponentChildren }) {
  const [location] = useLocation()
  const isAuth = location === '/entrar'
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [location])

  return (
    <section class="flex-1 flex flex-col items-center justify-center sm:py-6 sm:px-4">
      <div class="w-full sm:max-w-[420px] flex-1 sm:flex-initial sm:h-[812px] sm:max-h-[calc(100vh-48px)] bg-resolve-bg sm:rounded-[34px] sm:shadow-phone sm:border-[6px] sm:border-[#1B2B26] flex flex-col overflow-hidden relative">
        <div ref={scrollRef} id="citizenContent" class={`flex-1 overflow-y-auto custom-scroll bg-resolve-bg ${isAuth ? 'pb-6' : 'pb-24'}`}>
          {children}
        </div>
        {!isAuth && <BottomNav />}
        <div id="sheet-root" />
      </div>
    </section>
  )
}
