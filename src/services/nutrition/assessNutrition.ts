import type { NutritionExtraction } from './parseNutrition'
import type { OcrResult } from '../ocr/types'
import { buildNutrientCheckView, classifyHighlights, faoContentClaim, normalizeNutrient, referencePercentage, type FoodState, type ReferenceSet } from './calculations'
import { formatNumber } from './display'
import { nutrientCheckInputs } from './nutrientCheckInputs'
import { per100Factor, portionMeasure, positive, servingMeasure } from './portions'

export { servingMeasure }

export type LabelBasis = 'unknown' | 'serving' | '100g' | '100ml'
export type Portion = 'source' | 'serving' | '100' | 'container' | 'custom'
export interface Reading { key: string; name: string; amount: string; unit: string; original: string | null }
export interface AssessmentDraft {
  basis: LabelBasis
  servingSize: string
  servingsPerContainer: string
  readings: Reading[]
}

const names: Record<string, string> = {
  energy: 'calories', energy_from_fat: 'calories from fat', total_fat: 'total fat', saturated_fat: 'saturated fat',
  trans_fat: 'trans fat', carbohydrate: 'total carbohydrates', fiber: 'dietary fiber', sugars: 'sugar', added_sugars: 'added sugar',
  thiamine: 'vitamin b1', riboflavin: 'vitamin b2', pantothenic_acid: 'vitamin b5', vitamin_b7: 'biotin',
  omega_3: 'omega-3', omega_6: 'omega-6', omega_9: 'omega-9',
}
const labels: Record<string, string> = {
  calories: 'Calories', 'calories from fat': 'Calories from fat', 'total carbohydrates': 'Total carbohydrates',
  sugar: 'Total sugar', 'added sugar': 'Added sugar', 'vitamin b1': 'Vitamin B1 (thiamine)',
  'vitamin b2': 'Vitamin B2 (riboflavin)', 'vitamin b3': 'Vitamin B3 (niacin equivalents)',
  'vitamin b5': 'Vitamin B5', 'vitamin b6': 'Vitamin B6', 'vitamin b9': 'Vitamin B9 (folate)', 'vitamin b12': 'Vitamin B12',
}
const minerals = new Set(['calcium', 'iron', 'potassium', 'sodium', 'magnesium', 'zinc', 'phosphorus', 'iodine', 'selenium', 'copper', 'manganese', 'chloride', 'chromium', 'molybdenum', 'fluoride'])
const macros = new Set(['total fat', 'saturated fat', 'trans fat', 'unsaturated fat', 'monounsaturated fat', 'polyunsaturated fat', 'cholesterol', 'total carbohydrates', 'dietary fiber', 'soluble fiber', 'insoluble fiber', 'sugar', 'added sugar', 'protein'])
export function nutrientLabel(name: string): string { return labels[name] ?? name.replace(/\b\w/g, (letter) => letter.toUpperCase()) }
export function nutrientGroup(name: string): string {
  return name.startsWith('calories') ? 'Energy' : macros.has(name) ? 'Macronutrients'
    : name.startsWith('vitamin ') || ['niacin', 'biotin', 'folate', 'folic acid'].includes(name) ? 'Vitamins'
      : minerals.has(name) ? 'Minerals' : 'Other nutrients'
}
export function defaultUnit(key: string): string {
  return key.startsWith('energy') ? 'kcal' : ['sodium', 'cholesterol', 'calcium', 'iron', 'potassium'].includes(key) ? 'mg'
    : key.startsWith('vitamin') ? 'mcg' : 'g'
}
export function inferLabelBasis(result: OcrResult, extraction: NutritionExtraction): LabelBasis {
  if (extraction.issues.some((issue) => /nutrition bases|multiple.*columns/i.test(issue.message))) return 'unknown'
  const bases = new Set<LabelBasis>()
  for (const line of result.lines) {
    if (/daily|reference|calorie diet/i.test(line.text)) continue
    if (/\bper\s*100\s*g\b/i.test(line.text)) bases.add('100g')
    if (/\bper\s*100\s*ml\b/i.test(line.text)) bases.add('100ml')
    if (/\b(?:amount\s+per\s+serving|per\s+serving)\b/i.test(line.text)) bases.add('serving')
  }
  return bases.size === 1 ? [...bases][0]! : 'unknown'
}
export function createAssessmentDraft(extraction: NutritionExtraction, result: OcrResult): AssessmentDraft {
  return {
    basis: inferLabelBasis(result, extraction),
    servingSize: extraction.data.serving.serving_size ?? '',
    servingsPerContainer: extraction.data.serving.servings_per_container ?? '',
    readings: Object.entries(extraction.data.nutrients).map(([key, original]) => {
      const match = original?.match(/^(.*?)\s*(kcal|kj|mcg(?:\s+RE)?|mg|[μµ]g(?:\s+RE)?|g|IU|%)$/i)
      return { key, name: names[key] ?? key.replace(/_/g, ' '), amount: match?.[1]?.trim() ?? original ?? '',
        unit: match?.[2] ?? defaultUnit(key), original }
    }),
  }
}

export function portionOptions(draft: AssessmentDraft): Array<{ value: Portion; title: string; factor: number }> {
  const sourceTitle = draft.basis === 'serving' ? 'Per serving' : draft.basis === '100g' ? 'Per 100 g'
    : draft.basis === '100ml' ? 'Per 100 mL' : 'As read on label'
  const options: Array<{ value: Portion; title: string; factor: number }> = [{ value: 'source', title: sourceTitle, factor: 1 }]
  if (draft.basis === 'unknown') return options
  const measure = servingMeasure(draft.servingSize)
  const sameDimension = measure && (draft.basis === 'serving' || (draft.basis === '100g' ? measure.unit === 'g' : measure.unit === 'mL'))
  const servingFactor = draft.basis === 'serving' ? 1 : sameDimension ? measure.amount / 100 : null
  if (draft.basis !== 'serving' && servingFactor !== null) options.push({ value: 'serving', title: 'Per serving', factor: servingFactor })
  if (draft.basis === 'serving' && measure) options.push({ value: '100', title: `Per 100 ${measure.unit}`, factor: 100 / measure.amount })
  const count = positive(draft.servingsPerContainer)
  if (count !== null && servingFactor !== null) options.push({ value: 'container', title: 'Per container', factor: servingFactor * count })
  options.push({ value: 'custom', title: 'Explore', factor: 1 })
  return options
}

const macroDefinitions = [
  { key: 'carbs', name: 'total carbohydrates', label: 'Carbs' },
  { key: 'fat', name: 'total fat', label: 'Fat' },
  { key: 'protein', name: 'protein', label: 'Protein' },
]

// Matches the food page: shares of macro grams, whole percentages rounded down.
function macroShare(amount: number, total: number): number {
  const share = amount / total * 100
  return share < 1 ? share : Math.floor(share)
}

export function assessNutrition(draft: AssessmentDraft, references: ReferenceSet | null, portion: Portion = 'source', customMultiplier = '1') {
  const options = portionOptions(draft)
  const option = options.find((item) => item.value === portion) ?? options[0]!
  const factor = option.value === 'custom' ? positive(customMultiplier) : option.factor
  const basisKnown = draft.basis !== 'unknown'

  // Amounts exactly as the label column states them, before any portion scaling.
  const column = draft.readings.map((reading) => normalizeNutrient({ name: reading.name, amount: reading.amount, unit: reading.unit }))
  const exactValue = (index: number) => ['known', 'explicit_zero'].includes(column[index]!.state) ? column[index]!.value : null
  const columnAmount = (name: string): number | null => {
    const matches = column.map((node, index) => ({ node, index })).filter((item) => item.node.nutrient_id === name)
    return matches.length === 1 ? exactValue(matches[0]!.index) : null
  }
  const toPer100 = per100Factor(draft)
  const per100 = (value: number | null) => value === null || toPer100 === null ? null : value * toPer100
  const foodState: FoodState = draft.basis === '100ml' || (draft.basis === 'serving' && servingMeasure(draft.servingSize)?.unit === 'mL') ? 'liquid' : 'solid'

  const rows = draft.readings.map((reading, index) => {
    const node = column[index]!
    const amountInColumn = exactValue(index)
    const value = amountInColumn !== null && factor !== null ? amountInColumn * factor : null
    const safeValue = value !== null && Number.isFinite(value) ? value : null
    const scaled = { ...node, value: safeValue, state: safeValue === null && node.state === 'known' ? 'invalid' : node.state }
    const reference = references?.records[node.nutrient_id]
    const hundred = per100(amountInColumn)
    const claim = hundred === null ? null : faoContentClaim(node.nutrient_id === 'calories' ? 'energy' : node.nutrient_id, hundred, {
      foodState,
      percentage: reference ? referencePercentage({ ...node, value: hundred }, reference).percentage : null,
      calories: per100(columnAmount('calories')),
      saturatedFat: per100(columnAmount('saturated fat')),
    })
    return { ...reading, node: scaled, value: safeValue, claim, label: nutrientLabel(reading.name), group: nutrientGroup(reading.name),
      percentage: basisKnown && references && safeValue !== null ? referencePercentage(scaled, reference).percentage : null,
      edited: `${reading.amount}${reading.unit}` !== (reading.original ?? '') && reading.amount !== '',
    }
  })

  // The calorie and macro card stays on one serving, as on the food page.
  const serving = options.find((item) => item.value === 'serving') ?? options[0]!
  const measure = portionMeasure(draft, serving.factor)
  const servingAmount = (name: string) => {
    const amount = columnAmount(name)
    return amount === null ? null : amount * serving.factor
  }
  const amounts = macroDefinitions.map((macro) => ({ ...macro, amount: servingAmount(macro.name) }))
  const complete = amounts.every((macro) => macro.amount !== null)
  const total = complete ? amounts.reduce((sum, macro) => sum + macro.amount!, 0) : 0
  const fat = servingAmount('total fat')
  const summary = {
    calories: servingAmount('calories'),
    caloriesFromFat: fat === null ? null : fat * 9,
    per: measure ? `per ${formatNumber(measure.amount)} ${measure.unit}` : draft.basis === 'serving' ? 'per serving' : 'as read on label',
    complete,
    macros: amounts.map((macro) => ({ ...macro, percentage: total > 0 ? macroShare(macro.amount!, total) : null })),
  }

  const portionTitle = option.value === 'custom' ? `${customMultiplier} × label amount` : option.title
  const selected = portionMeasure(draft, factor)
  const repeatsTitle = option.value === '100' || (option.value === 'source' && draft.basis !== 'serving')
  return {
    rows, factor, basisKnown, summary, portionTitle,
    portionLabel: selected && !repeatsTitle ? `${portionTitle} (${formatNumber(selected.amount)} ${selected.unit})` : portionTitle,
    calories: rows.find((row) => row.node.nutrient_id === 'calories')?.value ?? null,
    highlights: basisKnown && references ? classifyHighlights(rows.map((row) => row.node), references) : null,
    nutrientCheck: buildNutrientCheckView({ input: nutrientCheckInputs(draft, column), basisKnown }),
  }
}

export type Assessment = ReturnType<typeof assessNutrition>
export type AssessmentRow = Assessment['rows'][number]
