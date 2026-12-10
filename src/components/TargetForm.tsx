import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../i18n'
import { cx } from '../lib/format'
import { isValidTarget } from '../lib/targets'
import type { TargetInputs, TargetKey } from '../types'

interface Props {
  values: TargetInputs
  showErrors: Record<TargetKey, boolean>
  onChange: (key: TargetKey, value: string) => void
  onBlur: (key: TargetKey) => void
  onStep: (key: TargetKey, direction: 1 | -1) => void
}

const KEYS: TargetKey[] = [
  'minCalories',
  'maxCalories',
  'minProtein',
  'maxFat',
  'maxCarbs',
  'maxBudget',
]

const ids: Record<TargetKey, string> = {
  minCalories: 'target-min-calories',
  maxCalories: 'target-max-calories',
  minProtein: 'target-min-protein',
  maxFat: 'target-max-fat',
  maxCarbs: 'target-max-carbs',
  maxBudget: 'target-max-budget',
}

export function TargetForm({ values, showErrors, onChange, onBlur, onStep }: Props) {
  const { t } = useI18n()
  const [focusedKey, setFocusedKey] = useState<TargetKey | null>(null)

  return (
    <div className="card">
      <p className="eyebrow">{t.targets.eyebrow}</p>
      <h2 className="h2 mt-1.5">{t.targets.title}</h2>
      <div className="mt-6 flex flex-col gap-[22px]">
        {KEYS.map((key) => {
          const copy = t.targets[key]
          const invalid = focusedKey !== key && showErrors[key] && !isValidTarget(key, values[key], values)
          const noteId = `${ids[key]}-note`

          return (
            <div key={key}>
              <label htmlFor={ids[key]} className="text-sm font-medium text-label">
                {copy.label}
              </label>
              <div
                className={cx(
                  'mt-2 flex h-[54px] items-center overflow-hidden rounded-[14px] border-[1.5px] bg-white transition-shadow',
                  invalid ? 'border-danger' : 'border-line-strong focus-within:border-forest focus-within:shadow-sel',
                )}
              >
                <button
                  type="button"
                  aria-label={`${t.targets.increase}: ${copy.label}`}
                  onClick={() => onStep(key, 1)}
                  className="grid h-full w-[46px] place-items-center bg-stepper text-forest-dark transition hover:bg-[#E4EDE6] ltr:order-3 motion-reduce:transition-none"
                >
                  <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
                </button>
                <div className="min-w-0 flex-1 ltr:order-2">
                  <input
                    id={ids[key]}
                    dir="ltr"
                    value={values[key]}
                    inputMode="decimal"
                    autoComplete="off"
                    aria-invalid={invalid}
                    aria-describedby={noteId}
                    onFocus={() => setFocusedKey(key)}
                    onChange={(e) => onChange(key, e.target.value)}
                    onBlur={() => {
                      setFocusedKey((prev) => (prev === key ? null : prev))
                      onBlur(key)
                    }}
                    className="h-full w-full bg-transparent text-center text-xl font-bold tabular-nums text-ink outline-none"
                  />
                </div>
                <button
                  type="button"
                  aria-label={`${t.targets.decrease}: ${copy.label}`}
                  onClick={() => onStep(key, -1)}
                  className="grid h-full w-[46px] place-items-center bg-stepper text-forest-dark transition hover:bg-[#E4EDE6] ltr:order-1 motion-reduce:transition-none"
                >
                  <Minus size={18} strokeWidth={2.5} aria-hidden="true" />
                </button>
                <span className="px-3.5 text-[13px] font-medium text-muted ltr:order-4">{copy.unit}</span>
              </div>
              <p id={noteId} className={cx('mt-1.5 text-[13px]', invalid ? 'font-medium text-danger' : 'font-normal text-muted')}>
                {invalid ? copy.error : copy.hint}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
