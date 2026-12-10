// Serving-size parsing and the conversions between label columns.
import type { AssessmentDraft } from './assessNutrition'

export function positive(value: string): number | null {
  if (!/^\d+(?:\.\d+)?$/.test(value.trim())) return null
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}
export function servingMeasure(size: string): { amount: number; unit: 'g' | 'mL' } | null {
  const measures = [...size.matchAll(/(?:^|[\s(])(\d+(?:\.\d+)?)\s*(g|ml)\b/gi)]
  if (measures.length !== 1) return null
  const amount = positive(measures[0]![1]!)
  return amount === null ? null : { amount, unit: measures[0]![2]!.toLowerCase() === 'g' ? 'g' : 'mL' }
}

/** Multiplier from the label column to 100 g or 100 mL; null when it cannot be derived. */
export function per100Factor(draft: AssessmentDraft): number | null {
  if (draft.basis === '100g' || draft.basis === '100ml') return 1
  const measure = draft.basis === 'serving' ? servingMeasure(draft.servingSize) : null
  return measure ? 100 / measure.amount : null
}

/** Weight or volume of a portion that is `factor` times the label column. */
export function portionMeasure(draft: AssessmentDraft, factor: number | null): { amount: number; unit: 'g' | 'mL' } | null {
  if (factor === null) return null
  if (draft.basis === '100g') return { amount: factor * 100, unit: 'g' }
  if (draft.basis === '100ml') return { amount: factor * 100, unit: 'mL' }
  const measure = draft.basis === 'serving' ? servingMeasure(draft.servingSize) : null
  return measure ? { amount: factor * measure.amount, unit: measure.unit } : null
}
