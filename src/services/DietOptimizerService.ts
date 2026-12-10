import type { OptimizerRequest, OptimizerResponse } from '../types'

/**
 * Contract between the UI and the Python + Google OR-Tools FastAPI backend.
 */
export interface DietOptimizerService {
  generatePlan(request: OptimizerRequest, signal?: AbortSignal): Promise<OptimizerResponse>
}
