import type { Food, OptimizerRequest, OptimizerResponse } from '../types'
import type { DietOptimizerService } from './DietOptimizerService'

const rawBaseUrl = import.meta.env.VITE_API_URL?.trim() || 'http://localhost:8000'
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface BackendFood {
  food_id: string
  food_name_ar: string
  cost_egp_per_100g: number
  calories_kcal_per_100g: number
  protein_g_per_100g: number
  carbs_g_per_100g: number
  fat_g_per_100g: number
}

interface BackendOptimizedFoodItem {
  food_id: string
  food_name_ar: string
  quantity_grams: number
  cost: number
  calories: number
  protein: number
  carbs: number
  fat: number
}

interface BackendOptimizeResponse {
  status: OptimizerResponse['status']
  total_cost: number | null
  foods: BackendOptimizedFoodItem[]
  nutrition: {
    calories: number
    protein: number
    fat: number
    carbs: number
  } | null
  message?: string | null
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json()
    if (typeof body?.detail === 'string') return body.detail
    if (Array.isArray(body?.detail)) {
      return body.detail
        .map((err: { loc?: Array<string | number>; msg?: string }) => {
          const field = Array.isArray(err.loc) ? err.loc.slice(1).join('.') : ''
          return field ? `${field}: ${err.msg ?? 'Invalid value'}` : err.msg ?? 'Validation error'
        })
        .join(' | ')
    }
  } catch {
    /* fallback to status text */
  }
  return `Request failed with status ${response.status}`
}

export async function fetchFoods(signal?: AbortSignal): Promise<Food[]> {
  const response = await fetch(`${API_BASE_URL}/foods`, { signal })
  if (!response.ok) {
    throw new ApiError(await extractErrorMessage(response), response.status)
  }
  const data: BackendFood[] = await response.json()
  return data.map((f) => ({
    foodId: f.food_id,
    nameAr: f.food_name_ar,
    costPer100g: f.cost_egp_per_100g,
    caloriesPer100g: f.calories_kcal_per_100g,
    proteinPer100g: f.protein_g_per_100g,
    carbsPer100g: f.carbs_g_per_100g,
    fatPer100g: f.fat_g_per_100g,
  }))
}

export class ApiDietService implements DietOptimizerService {
  async generatePlan(request: OptimizerRequest, signal?: AbortSignal): Promise<OptimizerResponse> {
    const payload: Record<string, unknown> = {
      min_calories: request.minCalories,
      max_calories: request.maxCalories,
      min_protein: request.minProtein,
      max_fat: request.maxFat,
      max_carbs: request.maxCarbs,
      max_budget: request.maxBudget,
      max_quantity_grams: request.maxQuantityGrams,
    }
    if (request.minQuantityGrams != null) {
      payload.min_quantity_grams = request.minQuantityGrams
    }
    if (request.foodIds && request.foodIds.length > 0) {
      payload.food_ids = request.foodIds
    }

    const response = await fetch(`${API_BASE_URL}/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    })

    if (!response.ok) {
      throw new ApiError(await extractErrorMessage(response), response.status)
    }

    const data: BackendOptimizeResponse = await response.json()
    return {
      status: data.status,
      totalCost: data.total_cost,
      items: data.foods.map((item) => ({
        foodId: item.food_id,
        foodNameAr: item.food_name_ar,
        quantityGrams: item.quantity_grams,
        cost: item.cost,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
      })),
      nutrition: data.nutrition,
      message: data.message ?? null,
    }
  }
}
