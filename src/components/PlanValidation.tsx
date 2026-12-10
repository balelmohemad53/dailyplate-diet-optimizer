import { Check } from 'lucide-react'
import { useI18n } from '../i18n'
import { cx, num } from '../lib/format'
import type { Evaluation } from '../lib/evaluate'
import type { Plan } from '../types'

function Row({ ok, title, text }: { ok: boolean; title: string; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', ok ? 'bg-ok-bg text-forest-deep' : 'bg-warn-bg text-warn-fg')}>
        {ok ? (
          <Check size={16} strokeWidth={3} aria-hidden="true" />
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M12 7v6M12 17h.01" />
          </svg>
        )}
      </span>
      <span>
        <b className="block text-[15px] font-medium">{title}</b>
        <span className="sub">{text}</span>
      </span>
    </div>
  )
}

export function PlanValidation({ plan, evaluation }: { plan: Plan; evaluation: Evaluation }) {
  const { t } = useI18n()
  const v = t.validation
  const { request, response } = plan
  const nutrition = response.nutrition
  const totalCost = response.totalCost ?? 0
  if (!nutrition) return null

  const caloriesText =
    evaluation.caloriesState === 'ok'
      ? v.caloriesOk(num(nutrition.calories), num(request.minCalories), num(request.maxCalories))
      : evaluation.caloriesState === 'short'
        ? v.caloriesShort(num(evaluation.calorieGap))
        : v.caloriesOver(num(evaluation.calorieGap))

  return (
    <div className="card">
      <h2 className="h2 mb-[18px] !text-xl">{v.title}</h2>
      <div className="flex flex-col gap-4">
        <Row ok={evaluation.caloriesState === 'ok'} title={v.caloriesTitle} text={caloriesText} />
        <Row
          ok={evaluation.proteinOk}
          title={v.proteinTitle}
          text={(evaluation.proteinOk ? v.proteinOk : v.proteinFail)(num(nutrition.protein), num(request.minProtein))}
        />
        <Row
          ok={evaluation.fatOk}
          title={v.fatTitle}
          text={(evaluation.fatOk ? v.fatOk : v.fatFail)(num(nutrition.fat), num(request.maxFat))}
        />
        <Row
          ok={evaluation.carbsOk}
          title={v.carbsTitle}
          text={(evaluation.carbsOk ? v.carbsOk : v.carbsFail)(num(nutrition.carbs), num(request.maxCarbs))}
        />
        <Row
          ok={evaluation.budgetOk}
          title={v.budgetTitle}
          text={
            evaluation.budgetOk
              ? v.budgetOk(num(totalCost, 2), num(request.maxBudget), num(evaluation.remaining, 2))
              : v.budgetFail(num(totalCost, 2), num(request.maxBudget), num(evaluation.overBudget, 2))
          }
        />
        <Row ok title={v.foodsTitle} text={v.foodsOk(response.items.length)} />
      </div>
    </div>
  )
}
