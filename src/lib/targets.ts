import type { TargetInputs, TargetKey } from '../types'

export const LIMITS: Record<TargetKey, { min: number; max: number; step: number }> = {
  minCalories: { min: 0, max: 10000, step: 50 },
  maxCalories: { min: 1, max: 10000, step: 50 },
  minProtein: { min: 0, max: 500, step: 5 },
  maxFat: { min: 0, max: 500, step: 5 },
  maxCarbs: { min: 0, max: 1000, step: 10 },
  maxBudget: { min: 1, max: 5000, step: 10 },
}

export const DEFAULT_INPUTS: TargetInputs = {
  minCalories: '1500',
  maxCalories: '2000',
  minProtein: '60',
  maxFat: '70',
  maxCarbs: '250',
  maxBudget: '150',
}

/** Accepts Arabic-Indic digits and drops anything that is not a digit or a dot. */
export function sanitize(raw: string): string {
  const latin = raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
  const cleaned = latin.replace(/[^\d.]/g, '')
  const firstDot = cleaned.indexOf('.')
  return firstDot === -1 ? cleaned : cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '')
}

export function parseTarget(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '' || trimmed === '.') return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}

export function isValidTarget(key: TargetKey, raw: string, allInputs?: TargetInputs): boolean {
  const cfg = LIMITS[key]
  const value = parseTarget(raw)
  if (value === null || value < cfg.min || value > cfg.max) return false

  if (allInputs && (key === 'minCalories' || key === 'maxCalories')) {
    const minCal = parseTarget(allInputs.minCalories)
    const maxCal = parseTarget(allInputs.maxCalories)
    if (minCal !== null && maxCal !== null && minCal > maxCal) return false
  }

  return true
}

export function stepTarget(key: TargetKey, raw: string, direction: 1 | -1): string {
  const { min, max, step } = LIMITS[key]
  const current = parseTarget(raw)
  const base = current === null ? Number(DEFAULT_INPUTS[key]) : current
  const next = Math.min(max, Math.max(min, base + direction * step))
  return String(Math.round(next * 10) / 10)
}
