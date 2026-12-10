export type FoodId = string

export interface Food {
  foodId: FoodId
  nameAr: string
  costPer100g: number
  caloriesPer100g: number
  proteinPer100g: number
  carbsPer100g: number
  fatPer100g: number
}

export interface OptimizerRequest {
  minCalories: number
  maxCalories: number
  minProtein: number
  maxFat: number
  maxCarbs: number
  maxBudget: number
  maxQuantityGrams: number | null
  minQuantityGrams?: number | null
  foodIds?: FoodId[] | null
}

export type SolverStatus =
  | 'OPTIMAL'
  | 'FEASIBLE'
  | 'INFEASIBLE'
  | 'UNBOUNDED'
  | 'ABNORMAL'
  | 'NOT_SOLVED'

export interface PlanItem {
  foodId: FoodId
  foodNameAr: string
  quantityGrams: number
  cost: number
  calories: number
  protein: number
  carbs: number
  fat: number
}

export interface NutritionTotals {
  calories: number
  protein: number
  fat: number
  carbs: number
}

export interface OptimizerResponse {
  status: SolverStatus
  totalCost: number | null
  items: PlanItem[]
  nutrition: NutritionTotals | null
  message?: string | null
}

export interface Plan {
  request: OptimizerRequest
  response: OptimizerResponse
}

export type TargetKey =
  | 'minCalories'
  | 'maxCalories'
  | 'minProtein'
  | 'maxFat'
  | 'maxCarbs'
  | 'maxBudget'

export type TargetInputs = Record<TargetKey, string>
