// Typed boundary for the food app's pure helpers. See calculation/provenance.json.
import { normalizeNutrient as normalize } from './calculation/nutrients.js'
import { normalizeReferenceRows as normalizeRows, referencePercentage as percentage } from './calculation/references.js'
import { referenceProvenance as provenance } from './calculation/reference-provenance.js'
import { classifyNutrientHighlights as highlights } from './calculation/highlights.js'
import { buildNutrientCheckView as checkView } from './calculation/nutrientCheck/viewModel.js'
import { faoContentClaim as contentClaim } from './calculation/faoClaims.js'
import { formatTeaspoonEquivalentShort as teaspoons } from './calculation/teaspoons.js'

export interface NutrientNode {
  nutrient_id: string
  value: number | null
  unit: string | null
  state: string
  reason?: string
  source?: Record<string, unknown>
  composition?: NutrientNode[]
}
export interface ReferenceNode extends NutrientNode {
  reference_metadata?: Record<string, unknown>
}
export interface ReferenceSet {
  records: Record<string, ReferenceNode>
  snapshot_id: string
  fetchedAt: string
  cached: boolean
}
export interface HighlightGroup {
  items: Array<{ name: string; amount: number; unit: string; percentage: number }>
  evaluatedCount: number
  state: string
}
export interface NutrientCheckInput {
  kcal: number | null
  sodiumMg: number | null
  fatG: number | null
  satFatG: number | null
  transFatG: number | null
  sugarG: number | null
  addedSugarG: number | null
  carbG: number | null
  proteinG: number | null
  per100: boolean
  servingSize: number | null
  servingUnit: string
  extractionIssues: string[]
}
export interface NutrientCheckRow {
  key: string
  name: string
  amount: string | null
  valueText: string | null
  status: 'high' | 'not_high' | 'not_evaluated' | null
  statusLabel: string | null
  ratioText: string | null
  fillPercent: number | null
  markerPercent: number
  reason: string | null
  sugarBasis: string | null
  sugarNote: string | null
  sentence: string
}
export interface NutrientCheckView {
  state: 'checked' | 'no_basis' | 'gate_failed' | 'no_energy' | 'zero_energy'
  methodVersion: string
  validationIssues: string[]
  summary: string | null
  message: string | null
  chips: Array<{ key: string; text: string }>
  rows: NutrientCheckRow[]
}
export type FoodState = 'solid' | 'liquid'

export const normalizeNutrient = normalize as (input: Record<string, unknown>) => NutrientNode
export const normalizeReferenceRows = normalizeRows as (rows: Array<{ nutrient: string; daily_value: number; unit: string }>) => Record<string, ReferenceNode>
export const referencePercentage = percentage as (nutrient: NutrientNode, reference?: ReferenceNode) => { percentage: number | null }
export const referenceProvenance = provenance as (name: string) => Record<string, unknown>
export const classifyHighlights = highlights as unknown as (nodes: NutrientNode[], references: ReferenceSet) => { notable: HighlightGroup; monitor: HighlightGroup }
export const buildNutrientCheckView = checkView as unknown as (args: { input: NutrientCheckInput; basisKnown: boolean }) => NutrientCheckView
export const faoContentClaim = contentClaim as (component: string, amount: number | null, context: {
  foodState: FoodState; percentage?: number | null; calories?: number | null; saturatedFat?: number | null
}) => string | null
export const teaspoonEquivalent = teaspoons as (nutrient: string, amount: number) => string | null
