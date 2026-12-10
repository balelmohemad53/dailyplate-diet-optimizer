import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useI18n } from '../i18n'

export type ToastKind = 'success' | 'infeasible' | 'error'

interface Props {
  kind: ToastKind | null
  message?: string | null
  onClose: () => void
}

export function Toast({ kind, message, onClose }: Props) {
  const { t } = useI18n()

  useEffect(() => {
    if (!kind) return
    const id = window.setTimeout(onClose, 6000)
    return () => window.clearTimeout(id)
  }, [kind, onClose])

  const defaultText =
    kind === 'success' ? t.toast.success : kind === 'infeasible' ? t.toast.infeasible : t.toast.error

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {kind && (
        <div className="pointer-events-auto flex max-w-[520px] animate-toast-in items-center gap-3 rounded-[14px] bg-forest-dark py-3 pe-3 ps-4 text-sm font-medium text-white shadow-toast motion-reduce:animate-none">
          <span
            className={
              kind === 'success'
                ? 'h-2 w-2 shrink-0 rounded-full bg-lime'
                : 'h-2 w-2 shrink-0 rounded-full bg-amber-soft'
            }
          />
          <span>{message || defaultText}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.toast.close}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-dark-muted transition hover:bg-white/10 motion-reduce:transition-none"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
