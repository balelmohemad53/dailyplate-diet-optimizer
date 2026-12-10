import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DietResults } from './components/DietResults'
import { FoodSelector } from './components/FoodSelector'
import { GenerateBar } from './components/GenerateBar'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { TargetForm } from './components/TargetForm'
import { Toast, type ToastKind } from './components/Toast'
import { DEFAULT_INPUTS, isValidTarget, parseTarget, sanitize, stepTarget } from './lib/targets'
import { ApiError, dietOptimizer, fetchFoods } from './services'
import type { Food, FoodId, OptimizerRequest, Plan, TargetInputs, TargetKey } from './types'

const KEYS: TargetKey[] = [
  'minCalories',
  'maxCalories',
  'minProtein',
  'maxFat',
  'maxCarbs',
  'maxBudget',
]

const MIN_SELECTED_PORTION_GRAMS = 50

function toRequest(inputs: TargetInputs, selected: FoodId[], totalFoodsCount: number): OptimizerRequest {
  const useSubset = selected.length > 0 && selected.length < totalFoodsCount
  return {
    minCalories: Number(inputs.minCalories),
    maxCalories: Number(inputs.maxCalories),
    minProtein: Number(inputs.minProtein),
    maxFat: Number(inputs.maxFat),
    maxCarbs: Number(inputs.maxCarbs),
    maxBudget: Number(inputs.maxBudget),
    maxQuantityGrams: null,
    minQuantityGrams: useSubset ? MIN_SELECTED_PORTION_GRAMS : null,
    foodIds: useSubset ? selected : null,
  }
}

export default function App() {
  const [inputs, setInputs] = useState<TargetInputs>(DEFAULT_INPUTS)
  const [touched, setTouched] = useState<Record<TargetKey, boolean>>({
    minCalories: false,
    maxCalories: false,
    minProtein: false,
    maxFat: false,
    maxCarbs: false,
    maxBudget: false,
  })
  const [foods, setFoods] = useState<Food[]>([])
  const [foodsLoading, setFoodsLoading] = useState(true)
  const [foodsError, setFoodsError] = useState<string | null>(null)
  const [selected, setSelected] = useState<FoodId[]>([])

  const [attempted, setAttempted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ kind: ToastKind; message?: string | null } | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)

  const plannerRef = useRef<HTMLElement>(null)
  const resultsRef = useRef<HTMLElement>(null)
  const runId = useRef(0)

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    setFoodsLoading(true)
    setFoodsError(null)
    try {
      const catalog = await fetchFoods(signal)
      if (signal?.aborted) return
      setFoods(catalog)
      setSelected([])

      // Compute initial real optimization across all 128 foods using the default constraints
      const initialReq = toRequest(DEFAULT_INPUTS, [], catalog.length)
      const initialRes = await dietOptimizer.generatePlan(initialReq, signal)
      if (signal?.aborted) return
      setPlan({ request: initialReq, response: initialRes })
    } catch (err) {
      if (signal?.aborted) return
      const msg = err instanceof Error ? err.message : 'Failed to load foods'
      setFoodsError(msg)
    } finally {
      if (!signal?.aborted) setFoodsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadCatalog(controller.signal)
    return () => controller.abort()
  }, [loadCatalog])

  const showErrors = useMemo(
    () =>
      KEYS.reduce(
        (acc, k) => {
          acc[k] = touched[k] || attempted
          return acc
        },
        {} as Record<TargetKey, boolean>,
      ),
    [touched, attempted],
  )

  const hasErrors = KEYS.some((k) => showErrors[k] && !isValidTarget(k, inputs[k], inputs))
  const allValid = KEYS.every((k) => isValidTarget(k, inputs[k], inputs))

  const stale = useMemo(() => {
    if (!plan) return false
    const r = plan.request
    const currentSubset = selected.length > 0 && selected.length < foods.length ? selected : null
    const prevSubset = r.foodIds ?? null

    const sameFoods =
      currentSubset === null && prevSubset === null
        ? true
        : currentSubset !== null &&
          prevSubset !== null &&
          currentSubset.length === prevSubset.length &&
          currentSubset.every((id) => prevSubset.includes(id))

    return !(
      parseTarget(inputs.minCalories) === r.minCalories &&
      parseTarget(inputs.maxCalories) === r.maxCalories &&
      parseTarget(inputs.minProtein) === r.minProtein &&
      parseTarget(inputs.maxFat) === r.maxFat &&
      parseTarget(inputs.maxCarbs) === r.maxCarbs &&
      parseTarget(inputs.maxBudget) === r.maxBudget &&
      sameFoods
    )
  }, [inputs, selected, foods.length, plan])

  const onChange = (key: TargetKey, value: string) => {
    setInputs((prev) => ({ ...prev, [key]: sanitize(value) }))
    setTouched((prev) => ({ ...prev, [key]: false }))
    if (attempted) setAttempted(false)
  }
  const onBlur = (key: TargetKey) => setTouched((prev) => ({ ...prev, [key]: true }))
  const onStep = (key: TargetKey, direction: 1 | -1) => {
    setInputs((prev) => ({ ...prev, [key]: stepTarget(key, prev[key], direction) }))
    setTouched((prev) => ({ ...prev, [key]: true }))
  }
  const onToggle = (id: FoodId) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const closeToast = useCallback(() => setToast(null), [])

  async function generate() {
    setAttempted(true)
    setApiError(null)
    if (!allValid || loading || foodsLoading || foods.length === 0) return

    const request = toRequest(inputs, selected, foods.length)
    const id = ++runId.current
    setLoading(true)
    setToast(null)
    try {
      const response = await dietOptimizer.generatePlan(request)
      if (id !== runId.current) return
      setPlan({ request, response })
      if (response.status === 'OPTIMAL' || response.status === 'FEASIBLE') {
        setToast({ kind: 'success' })
      } else {
        setToast({ kind: 'infeasible', message: response.message })
      }
      window.requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (err) {
      if (id !== runId.current) return
      const msg = err instanceof ApiError || err instanceof Error ? err.message : null
      setApiError(msg)
      setToast({ kind: 'error', message: msg })
    } finally {
      if (id === runId.current) setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-10">
        <Header />
        <Hero onStart={() => plannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />

        <section ref={plannerRef} className="mt-7 grid scroll-mt-6 grid-cols-1 items-start gap-6 lg:grid-cols-[5fr_7fr]">
          <TargetForm values={inputs} showErrors={showErrors} onChange={onChange} onBlur={onBlur} onStep={onStep} />
          <FoodSelector
            foods={foods}
            foodsLoading={foodsLoading}
            foodsError={foodsError}
            selected={selected}
            onToggle={onToggle}
            onRetryLoad={() => loadCatalog()}
          />
        </section>

        <GenerateBar
          values={inputs}
          selectedCount={selected.length}
          loading={loading}
          disabled={foodsLoading || Boolean(foodsError)}
          hasErrors={hasErrors}
          apiError={apiError}
          onGenerate={generate}
        />

        <DietResults ref={resultsRef} plan={plan} stale={stale} loading={loading} />
      </div>
      <Toast kind={toast?.kind ?? null} message={toast?.message} onClose={closeToast} />
    </div>
  )
}
