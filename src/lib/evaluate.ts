import type { OptimizerRequest, OptimizerResponse } from '../types'

export type CaloriesState = 'ok' | 'short' | 'over'

export interface Evaluation {
  caloriesState: CaloriesState
  caloriesPct: number
  calorieGap: number
  proteinOk: boolean
  proteinPct: number
  fatOk: boolean
  fatPct: number
  carbsOk: boolean
  carbsPct: number
  budgetOk: boolean
  costPct: number
  remaining: number
  overBudget: number
}

const EPS = 0.05

/**
 * Computes constraint satisfaction from the real OR-Tools solver totals
 * against the user's dynamic request limits.
 */
export function evaluatePlan(request: OptimizerRequest, response: OptimizerResponse): Evaluation {
  const totalCalories = response.nutrition?.calories ?? 0
  const totalProtein = response.nutrition?.protein ?? 0
  const totalFat = response.nutrition?.fat ?? 0
  const totalCarbs = response.nutrition?.carbs ?? 0
  const totalCost = response.totalCost ?? 0

  const caloriesState: CaloriesState =
    totalCalories < request.minCalories - EPS ? 'short' : totalCalories > request.maxCalories + EPS ? 'over' : 'ok'

  const calorieGap =
    caloriesState === 'short'
      ? Math.round(request.minCalories - totalCalories)
      : caloriesState === 'over'
        ? Math.round(totalCalories - request.maxCalories)
        : 0

  const round1 = (n: number) => Math.round(n * 10) / 10

  return {
    caloriesState,
    caloriesPct: request.maxCalories > 0 ? (totalCalories / request.maxCalories) * 100 : 0,
    calorieGap,
    proteinOk: totalProtein >= request.minProtein - EPS,
    proteinPct: request.minProtein > 0 ? (totalProtein / request.minProtein) * 100 : 100,
    fatOk: totalFat <= request.maxFat + EPS,
    fatPct: request.maxFat > 0 ? (totalFat / request.maxFat) * 100 : totalFat === 0 ? 0 : 100,
    carbsOk: totalCarbs <= request.maxCarbs + EPS,
    carbsPct: request.maxCarbs > 0 ? (totalCarbs / request.maxCarbs) * 100 : totalCarbs === 0 ? 0 : 100,
    budgetOk: totalCost <= request.maxBudget + EPS,
    costPct: request.maxBudget > 0 ? (totalCost / request.maxBudget) * 100 : 0,
    remaining: round1(Math.max(0, request.maxBudget - totalCost)),
    overBudget: round1(Math.max(0, totalCost - request.maxBudget)),
  }
}
