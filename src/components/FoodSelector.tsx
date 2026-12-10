import { Check, ChevronDown, ChevronUp, Loader2, RefreshCw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useI18n } from '../i18n'
import { cx, num } from '../lib/format'
import type { Food, FoodId } from '../types'
import { FoodTile } from './FoodIcon'

/** 16 everyday Egyptian meal staples shown initially (8 balanced rows) before expanding all 128 foods. */
const FEATURED_FOOD_IDS: string[] = [
  'EGY_001', // أرز مصري معبأ
  'EGY_004', // مكرونة معبأة
  'EGY_011', // عيش شامي / لبناني أبيض
  'EGY_015', // رقائق الشوفان
  'EGY_023', // فول مدمس سادة معلب
  'EGY_024', // عدس بجبة معبأ
  'EGY_031', // دواجن بيضاء طازجة
  'EGY_033', // صدور دجاج فيليه
  'EGY_046', // سمك بلطي وسط
  'EGY_067', // لبن كامل الدسم معبأ
  'EGY_071', // زبادي طبيعي كامل الدسم
  'EGY_073', // جبنة قريش
  'EGY_083', // بطاطس
  'EGY_085', // طماطم
  'EGY_110', // موز بلدي
  'EGY_111', // تفاح بلدي
]

/** Concise display names for verbose CSV titles in the selector card (search & results keep full names). */
const SHORT_NAME_OVERRIDES: Record<string, string> = {
  EGY_020: 'فول تدميس معبأ',
  EGY_021: 'فول تدميس سائب',
  EGY_023: 'فول مدمس سادة',
  EGY_025: 'عدس أصفر معبأ',
  EGY_038: 'لحم بقري مفروم',
  EGY_039: 'كبدة بقري مجمدة',
  EGY_067: 'لبن كامل الدسم',
  EGY_071: 'زبادي كامل الدسم',
  EGY_072: 'زبادي يوناني',
  EGY_076: 'جبنة اسطنبولي',
  EGY_141: 'زيت زيتون بكر',
}

function shortFoodName(foodId: string, nameAr: string): string {
  if (SHORT_NAME_OVERRIDES[foodId]) return SHORT_NAME_OVERRIDES[foodId]
  return nameAr
    .replace(/\s*\([^)]*\)/g, '')
    .split('/')[0]
    .trim()
}

interface Props {
  foods: Food[]
  foodsLoading: boolean
  foodsError: string | null
  selected: FoodId[]
  onToggle: (id: FoodId) => void
  onRetryLoad: () => void
}

export function FoodSelector({
  foods,
  foodsLoading,
  foodsError,
  selected,
  onToggle,
  onRetryLoad,
}: Props) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)

  const selectedSet = useMemo(() => new Set(selected), [selected])

  const featuredFoods = useMemo(() => {
    const byId = new Map(foods.map((f) => [f.foodId, f]))
    const picked = FEATURED_FOOD_IDS.map((id) => byId.get(id)).filter((f): f is Food => Boolean(f))
    return picked.length > 0 ? picked : foods.slice(0, 16)
  }, [foods])

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q) {
      return foods.filter(
        (f) => f.nameAr.toLowerCase().includes(q) || f.foodId.toLowerCase().includes(q),
      )
    }
    return showAll ? foods : featuredFoods
  }, [foods, featuredFoods, query, showAll])

  const isSearching = query.trim().length > 0
  const hasMore = foods.length > featuredFoods.length

  return (
    <div className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{t.food.eyebrow}</p>
          <h2 className="h2 mt-1.5">{t.food.title}</h2>
        </div>
        <span className="chip chip-ok shrink-0 tabular-nums">{t.food.count(selected.length, foods.length)}</span>
      </div>

      {!foodsLoading && !foodsError && foods.length > 0 && (
        <div className="mt-4">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.food.searchPlaceholder}
              aria-label={t.food.searchPlaceholder}
              className="h-10 w-full rounded-[12px] border border-line-strong bg-white pe-3 ps-9 text-sm font-normal text-ink outline-none transition focus:border-forest focus:shadow-sel"
            />
          </div>
        </div>
      )}

      {foodsLoading ? (
        <div className="mt-6 flex items-center justify-center gap-2.5 py-16 text-sm font-medium text-muted">
          <Loader2 size={18} className="animate-spin text-forest" aria-hidden="true" />
          <span>{t.food.loading}</span>
        </div>
      ) : foodsError ? (
        <div className="mt-6 rounded-2xl border border-danger/30 bg-danger/5 p-5 text-center">
          <p className="text-sm font-bold text-danger">{t.food.loadError}</p>
          <p className="mt-1 text-xs font-normal text-muted">{foodsError}</p>
          <button
            type="button"
            onClick={onRetryLoad}
            className="mt-4 inline-flex items-center gap-1.5 rounded-[12px] bg-forest px-4 py-2 text-xs font-bold text-white transition hover:bg-forest-deep"
          >
            <RefreshCw size={14} aria-hidden="true" />
            {t.food.retry}
          </button>
        </div>
      ) : filteredFoods.length === 0 ? (
        <p className="mt-6 py-10 text-center text-sm font-normal text-muted">{t.food.emptySearch}</p>
      ) : (
        <>
          <div
            className={cx(
              'mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2',
              (showAll || isSearching) && filteredFoods.length > 16 && 'max-h-[540px] overflow-y-auto pe-1',
            )}
          >
            {filteredFoods.map((food) => {
              const on = selectedSet.has(food.foodId)
              return (
                <button
                  key={food.foodId}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(food.foodId)}
                  className={cx(
                    'relative flex items-center gap-3.5 rounded-2xl border-[1.5px] p-3.5 text-start transition motion-reduce:transition-none',
                    on
                      ? 'border-[#1a4033] bg-[#1a4033] text-white shadow-[0_6px_18px_-6px_rgba(26,64,51,0.45)]'
                      : 'border-line-food bg-white shadow-[0_1px_2px_rgba(0,0,0,.04)] hover:border-forest/50',
                  )}
                >
                  <span
                    className={cx(
                      'absolute end-3 top-3 grid h-[22px] w-[22px] place-items-center rounded-full border-[1.5px] transition-colors',
                      on ? 'border-lime bg-lime text-[#1a4033]' : 'border-check bg-white',
                    )}
                  >
                    {on && <Check size={12} strokeWidth={3.5} aria-hidden="true" />}
                  </span>
                  <FoodTile id={food.foodId} box={60} icon={44} selected={on} />
                  <span className="min-w-0 flex-1">
                    <b
                      title={food.nameAr}
                      className={cx(
                        'block pe-8 text-[16.5px] font-semibold leading-[1.35]',
                        on ? 'text-white' : 'text-ink',
                      )}
                    >
                      {shortFoodName(food.foodId, food.nameAr)}
                    </b>
                    <span
                      className={cx(
                        'mt-0.5 block text-[13px] font-normal tabular-nums',
                        on ? 'text-[#C5DDD1]' : 'text-muted',
                      )}
                    >
                      {num(food.costPer100g, 2)} {t.units.egp} / {t.units.per100g}
                    </span>
                    <span className="mt-1.5 flex flex-nowrap items-center gap-1.5 whitespace-nowrap tabular-nums">
                      <span
                        className={cx(
                          'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium',
                          on ? 'bg-white/15 text-[#FDE6B8]' : 'bg-[#FEF3DC] text-[#8C5300]',
                        )}
                      >
                        {num(food.caloriesPer100g, 0)} {t.units.kcal}
                      </span>
                      <span
                        className={cx(
                          'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium',
                          on ? 'bg-lime/20 text-lime' : 'bg-[#E3F3EA] text-[#115E43]',
                        )}
                      >
                        {num(food.proteinPer100g, 1)} {t.units.g} {t.food.proteinWord}
                      </span>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          {!isSearching && hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-stepper px-5 text-xs font-medium text-forest-dark transition hover:bg-[#E7E4D8]"
              >
                {showAll ? (
                  <>
                    <ChevronUp size={15} aria-hidden="true" />
                    {t.food.showLess(featuredFoods.length)}
                  </>
                ) : (
                  <>
                    <ChevronDown size={15} aria-hidden="true" />
                    {t.food.showAll(foods.length)}
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
