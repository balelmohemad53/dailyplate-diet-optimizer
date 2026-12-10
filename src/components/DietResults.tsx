import { AlertTriangle } from 'lucide-react'
import { forwardRef } from 'react'
import { useI18n } from '../i18n'
import { evaluatePlan } from '../lib/evaluate'
import { cx, num } from '../lib/format'
import type { Plan, PlanItem } from '../types'
import { FoodTile } from './FoodIcon'
import { MetricCard } from './MetricCard'
import { NutritionProgress } from './NutritionProgress'

interface Props {
  plan: Plan | null
  stale: boolean
  loading: boolean
}

export const DietResults = forwardRef<HTMLElement, Props>(function DietResults({ plan, stale, loading }, ref) {
  const { t } = useI18n()

  if (!plan) {
    return (
      <section ref={ref} aria-busy={loading} className="mt-12 scroll-mt-6">
        <div className="card text-center">
          <p className="eyebrow">{t.results.eyebrow}</p>
          <h2 className="h2 mt-1">{t.results.emptyTitle}</h2>
          <p className="sub mt-2">{t.results.emptySub}</p>
        </div>
      </section>
    )
  }

  const { request, response } = plan
  const isSolved = (response.status === 'OPTIMAL' || response.status === 'FEASIBLE') && response.nutrition !== null

  if (!isSolved) {
    return (
      <section
        ref={ref}
        aria-busy={loading}
        data-solver-status={response.status}
        className={cx('mt-12 scroll-mt-6 transition-opacity motion-reduce:transition-none', loading && 'opacity-50')}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{t.results.eyebrow}</p>
            <h2 className="h2 !text-[30px]">{t.results.title}</h2>
          </div>
          <span className="chip chip-warn">
            {t.results.statusLabel}: {response.status}
          </span>
        </div>

        <div role="alert" className="card border-amber/30 bg-warn-bg/40">
          <div className="flex items-start gap-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-warn-bg text-warn-fg">
              <AlertTriangle size={20} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-warn-fg">{t.results.infeasibleTitle}</h3>
              <p className="mt-1 text-sm text-ink">{t.results.infeasibleHint}</p>
              {response.message && <p className="mt-2 text-xs font-medium text-muted">{response.message}</p>}
            </div>
          </div>
        </div>
      </section>
    )
  }

  const ev = evaluatePlan(request, response)
  const totalCost = response.totalCost ?? 0
  const totalGrams = response.items.reduce((sum, item) => sum + item.quantityGrams, 0)
  const nutrition = response.nutrition!

  const qty = (item: PlanItem) => `${num(item.quantityGrams, 1)} ${t.units.g}`
  const share = (item: PlanItem) => (totalCost > 0 ? (item.cost / totalCost) * 100 : 0)
  const costNote = ev.budgetOk
    ? t.results.cost.note(num(request.maxBudget))
    : t.results.cost.over(num(ev.overBudget, 2))

  return (
    <section
      ref={ref}
      aria-busy={loading}
      data-solver-status={response.status}
      className={cx('mt-12 scroll-mt-6 transition-opacity motion-reduce:transition-none', loading && 'opacity-50')}
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{t.results.eyebrow}</p>
          <h2 className="h2 !text-[30px]">{t.results.title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip chip-ok">
            {t.results.statusLabel}: {response.status}
          </span>
          {stale && <span className="chip chip-warn">{t.results.stale}</span>}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <MetricCard
          tone="dark"
          title={t.results.cost.title}
          value={num(totalCost, 2)}
          unit={t.units.egp}
          percent={ev.costPct}
          note={costNote}
          ring={ev.budgetOk ? '#D6F36A' : '#F4B860'}
          track="rgba(255,255,255,.16)"
        />
        <MetricCard
          tone="light"
          title={t.results.calories.title}
          value={num(nutrition.calories, 1)}
          unit={t.units.kcal}
          percent={ev.caloriesPct}
          note={t.results.calories.note(num(request.minCalories), num(request.maxCalories))}
          ring="#B7791F"
          track="#EDE3CE"
        />
        <MetricCard
          tone="light"
          title={t.results.protein.title}
          value={num(nutrition.protein, 1)}
          unit={t.units.g}
          percent={ev.proteinPct}
          note={t.results.protein.note(num(request.minProtein))}
          ring={ev.proteinOk ? '#176B50' : '#B7791F'}
          track={ev.proteinOk ? '#E4ECE6' : '#EDE3CE'}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[7fr_5fr]">
        <div className="overflow-hidden rounded-[20px] border border-line/80 bg-white shadow-card">
          <div className="px-[22px] pb-3 pt-6 sm:px-7">
            <h2 className="h2 !text-xl">{t.table.title}</h2>
          </div>

          <table className="hidden w-full border-collapse md:table">
            <thead>
              <tr>
                {[t.table.food, t.table.qty, t.table.kcal, t.table.protein, t.table.cost].map((h) => (
                  <th key={h} scope="col" className="border-b border-rowline bg-th px-3 py-3.5 text-start text-[13.5px] font-bold text-label">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-[15px] font-medium text-ink tabular-nums">
              {response.items.map((item) => (
                <tr key={item.foodId}>
                  <td className="border-b border-rowline px-3 py-3.5">
                    <span className="flex items-center gap-3 text-[15.5px] font-semibold text-ink">
                      <FoodTile id={item.foodId} box={44} icon={30} />
                      {item.foodNameAr}
                    </span>
                  </td>
                  <td className="border-b border-rowline px-3 py-3.5 font-semibold">{qty(item)}</td>
                  <td className="border-b border-rowline px-3 py-3.5">
                    {num(item.calories, 1)} {t.units.kcal}
                  </td>
                  <td className="border-b border-rowline px-3 py-3.5">
                    {num(item.protein, 1)} {t.units.g}
                  </td>
                  <td className="min-w-[115px] border-b border-rowline px-3 py-3.5">
                    <b className="font-bold text-forest-dark">
                      {num(item.cost, 2, 2)} {t.units.egp}
                    </b>
                    <div className="bar mt-1.5 !h-1">
                      <i style={{ width: `${share(item)}%`, background: '#176B50' }} />
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="bg-th text-[15px] font-bold text-forest-dark">
                <td className="px-3 py-3.5">{t.table.total}</td>
                <td className="px-3 py-3.5">
                  {num(totalGrams, 1)} {t.units.g}
                </td>
                <td className="px-3 py-3.5">
                  {num(nutrition.calories, 1)} {t.units.kcal}
                </td>
                <td className="px-3 py-3.5">
                  {num(nutrition.protein, 1)} {t.units.g}
                </td>
                <td className="px-3 py-3.5">
                  {num(totalCost, 2, 2)} {t.units.egp}
                </td>
              </tr>
            </tbody>
          </table>

          <ul className="px-[22px] pb-5 tabular-nums md:hidden">
            {response.items.map((item) => (
              <li key={item.foodId} className="flex items-center gap-3 border-b border-rowline py-3">
                <FoodTile id={item.foodId} box={44} icon={30} />
                <span className="flex-1">
                  <b className="block text-[15.5px] font-semibold text-ink">{item.foodNameAr}</b>
                  <span className="text-[13px] font-medium text-label">
                    {qty(item)} · {num(item.calories, 1)} {t.units.kcal} · {num(item.protein, 1)} {t.units.g}
                  </span>
                </span>
                <b className="text-[15px] font-bold text-forest-dark">
                  {num(item.cost, 2, 2)} {t.units.egp}
                </b>
              </li>
            ))}
            <li className="flex justify-between pt-3.5 text-[15px] font-bold">
              <span>{t.table.total}</span>
              <span>
                {num(totalCost, 2, 2)} {t.units.egp}
              </span>
            </li>
          </ul>
        </div>

        <NutritionProgress plan={plan} evaluation={ev} />
      </div>
    </section>
  )
})
