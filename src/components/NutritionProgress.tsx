import { useI18n } from '../i18n'
import { num } from '../lib/format'
import type { Evaluation } from '../lib/evaluate'
import type { Plan } from '../types'

export function NutritionProgress({ plan, evaluation }: { plan: Plan; evaluation: Evaluation }) {
  const { t } = useI18n()
  const { request, response } = plan
  const nutrition = response.nutrition
  if (!nutrition) return null

  const bars = [
    {
      label: t.progress.calories,
      current: nutrition.calories,
      target: `${request.minCalories}–${request.maxCalories}`,
      unit: t.units.kcal,
      pct: evaluation.caloriesPct,
      color: '#B7791F',
    },
    {
      label: t.progress.protein,
      current: nutrition.protein,
      target: `≥ ${num(request.minProtein)}`,
      unit: t.units.g,
      pct: evaluation.proteinPct,
      color: evaluation.proteinOk ? '#176B50' : '#B7791F',
    },
    {
      label: t.progress.fat,
      current: nutrition.fat,
      target: `≤ ${num(request.maxFat)}`,
      unit: t.units.g,
      pct: evaluation.fatPct,
      color: evaluation.fatOk ? '#176B50' : '#B7791F',
    },
    {
      label: t.progress.carbs,
      current: nutrition.carbs,
      target: `≤ ${num(request.maxCarbs)}`,
      unit: t.units.g,
      pct: evaluation.carbsPct,
      color: evaluation.carbsOk ? '#176B50' : '#B7791F',
    },
  ]

  return (
    <div className="card">
      <h2 className="h2 mb-[18px] !text-xl">{t.progress.title}</h2>
      <div className="flex flex-col gap-4">
        {bars.map((bar) => (
          <div key={bar.label}>
            <p className="text-sm">
              {bar.label}{' '}
              <b>
                {num(bar.current, 1)} / {bar.target} {bar.unit}
              </b>
            </p>
            <div
              className="bar mt-2"
              role="progressbar"
              aria-label={bar.label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.round(bar.pct))}
            >
              <i style={{ width: `${Math.min(100, Math.max(0, bar.pct))}%`, background: bar.color }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
