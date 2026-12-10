import type { ComponentChildren } from 'preact'
import { createPortal } from 'preact/compat'

interface Props {
  open: boolean
  onClose: () => void
  /** sheet: dentro da moldura do cidadão; center: modal do admin */
  variant?: 'sheet' | 'center'
  children: ComponentChildren
}

export function Modal({ open, onClose, variant = 'sheet', children }: Props) {
  if (!open) return null
  const backdrop =
    variant === 'sheet'
      ? 'absolute inset-0 bg-black/50 z-40 flex items-end sm:items-center justify-center p-3'
      : 'fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4'
  const panel =
    variant === 'sheet'
      ? 'w-full bg-white rounded-2xl p-4 sm:p-5 shadow-xl max-h-[86%] overflow-y-auto custom-scroll fade-in'
      : 'w-full max-w-xl bg-white rounded-2xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scroll fade-in'
  // Portal: o conteúdo das páginas tem transform (animação fade-in), que prenderia o
  // posicionamento do modal à página em vez da moldura do celular / da janela.
  const target = (variant === 'sheet' && document.getElementById('sheet-root')) || document.body
  return createPortal(
    <div
      class={backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div class={panel} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    target,
  )
}
