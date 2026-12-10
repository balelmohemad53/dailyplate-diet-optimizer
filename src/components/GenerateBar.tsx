import { Loader2 } from 'lucide-react'
import { useI18n } from '../i18n'
import { parseTarget } from '../lib/targets'
import type { TargetInputs } from '../types'

interface Props {
  values: TargetInputs
  selectedCount: number
  loading: boolean
  disabled?: boolean
  hasErrors: boolean
  apiError?: string | null
  onGenerate: () => void
}

export function GenerateBar({ values, selectedCount, loading, disabled, hasErrors, apiError, onGenerate }: Props) {
  const { t } = useI18n()
  const show = (raw: string) => {
    const v = parseTarget(raw)
    return v === null ? '—' : String(v)
  }

  return (
    <section className="card mt-6 flex flex-col items-stretch justify-between gap-4 !px-7 !py-5 sm:flex-row sm:items-center sm:gap-6">
      <div>
        <p className="sub !text-[15px]">
          {t.generate.summary(
            show(values.minCalories),
            show(values.maxCalories),
            show(values.minProtein),
            show(values.maxBudget),
            selectedCount,
          )}
        </p>
        {hasErrors && (
          <p role="alert" className="mt-1 text-[13px] font-medium text-danger">
            {t.generate.invalid}
          </p>
        )}
        {apiError && (
          <p role="alert" className="mt-1 text-[13px] font-medium text-danger">
            {apiError}
          </p>
        )}
      </div>
      <button
        type="button"
        className="btn-primary"
        onClick={onGenerate}
        disabled={loading || disabled}
        aria-busy={loading}
      >
        {loading && <Loader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
        {loading ? t.generate.loading : t.generate.button}
      </button>
    </section>
  )
}
