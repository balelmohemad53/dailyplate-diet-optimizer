import type { DietOptimizerService } from './DietOptimizerService'
import { ApiDietService } from './apiDietService'

/**
 * The single place the UI gets its optimization plans from.
 */
export const dietOptimizer: DietOptimizerService = new ApiDietService()

export type { DietOptimizerService } from './DietOptimizerService'
export { API_BASE_URL, ApiError, fetchFoods } from './apiDietService'
