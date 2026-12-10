// Builds the PAHO nutrient check input from the label column the user is reviewing.
// Ratios use one column only, so the selected portion never changes a verdict.
import type { NutrientCheckInput, NutrientNode } from './calculations'
import type { AssessmentDraft } from './assessNutrition'
import { per100Factor, servingMeasure } from './portions'

export function nutrientCheckInputs(draft: AssessmentDraft, nodes: NutrientNode[]): NutrientCheckInput {
  const issues: string[] = []
  const factor = per100Factor(draft)
  const measure = servingMeasure(draft.servingSize)
  const unit = draft.basis === '100g' ? 'g' : draft.basis === '100ml' ? 'mL' : measure?.unit ?? ''
  const read = (id: string, issue: string): number | null => {
    const matches = nodes.map((node, index) => ({ node, reading: draft.readings[index]! })).filter((item) => item.node.nutrient_id === id)
    if (matches.length !== 1) return null
    const { node, reading } = matches[0]!
    // A unit that cannot be read is a data error. A printed %DV is only an absent amount.
    if (node.state === 'unsupported_unit' && reading.amount.trim() && reading.unit.trim() !== '%') issues.push(issue)
    return node.value === null ? null : node.value * (factor ?? 1)
  }
  return {
    kcal: read('calories', 'energy_unit_unreadable'),
    sodiumMg: read('sodium', 'unit_unreadable:sodium'),
    fatG: read('total fat', 'unit_unreadable:fat'),
    satFatG: read('saturated fat', 'unit_unreadable:satFat'),
    transFatG: read('trans fat', 'unit_unreadable:transFat'),
    sugarG: read('sugar', 'unit_unreadable:sugar'),
    addedSugarG: read('added sugar', 'unit_unreadable:addedSugar'),
    carbG: read('total carbohydrates', 'unit_unreadable:carb'),
    proteinG: read('protein', 'unit_unreadable:protein'),
    per100: factor !== null,
    // Scales the label-rounding tolerances; only meaningful when the serving is in the basis dimension.
    servingSize: factor !== null && measure?.unit === unit ? measure.amount : null,
    servingUnit: unit,
    extractionIssues: issues,
  }
}
