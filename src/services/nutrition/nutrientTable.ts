// Section order, nesting and guidance chips of the food app's nutrients table.
import { nutrientDisplayName } from './display'
import type { AssessmentRow } from './assessNutrition'

export type Guidance = { key: 'get-enough' | 'limit' | 'monitor'; label: string }
export type TableRow = AssessmentRow & { depth: number; displayName: string; guidance: Guidance | null }
export interface TableSection { key: string; label: string; rows: TableRow[] }

const macroOrder: Array<[string, number]> = [
  ['calories', 0], ['calories from fat', 1],
  ['total fat', 0], ['saturated fat', 1], ['trans fat', 1], ['polyunsaturated fat', 1], ['monounsaturated fat', 1],
  ['unsaturated fat', 1], ['cholesterol', 1],
  ['total carbohydrates', 0], ['dietary fiber', 1], ['soluble fiber', 1], ['insoluble fiber', 1], ['sugar', 1], ['added sugar', 1],
  ['protein', 0],
]
const minerals = new Set(['calcium', 'chloride', 'chromium', 'copper', 'fluoride', 'iodine', 'iron', 'magnesium', 'manganese',
  'molybdenum', 'phosphorus', 'potassium', 'selenium', 'sodium', 'zinc'])

const limited = new Set(['sodium', 'saturated fat', 'cholesterol', 'sugar'])
const encouraged = new Set(['calories', 'total fat', 'polyunsaturated fat', 'monounsaturated fat', 'unsaturated fat',
  'total carbohydrates', 'dietary fiber', 'protein', 'potassium', 'calcium', 'fluoride', 'iron', 'magnesium', 'zinc',
  'selenium', 'phosphorus', 'chloride', 'choline', 'chromium', 'copper', 'iodine', 'manganese', 'molybdenum', 'biotin',
  'vitamin a', 'vitamin c', 'vitamin d', 'vitamin e', 'vitamin k', 'vitamin b1', 'vitamin b2', 'vitamin b3',
  'vitamin b5', 'vitamin b6', 'vitamin b9', 'vitamin b12'])

export function guidanceFor(name: string): Guidance | null {
  if (name === 'trans fat') return { key: 'monitor', label: 'Monitor' }
  if (limited.has(name)) return { key: 'limit', label: 'Limit' }
  return encouraged.has(name) ? { key: 'get-enough', label: 'Get enough' } : null
}

export function buildNutrientSections(rows: AssessmentRow[]): TableSection[] {
  const decorate = (row: AssessmentRow, depth: number): TableRow => ({ ...row, depth,
    displayName: nutrientDisplayName(row.node.nutrient_id), guidance: guidanceFor(row.node.nutrient_id) })
  const macroRows = macroOrder.flatMap(([id, depth]) => rows.filter((row) => row.node.nutrient_id === id).map((row) => decorate(row, depth)))
  const rest = rows.filter((row) => !macroOrder.some(([id]) => id === row.node.nutrient_id))
    .sort((a, b) => a.node.nutrient_id.localeCompare(b.node.nutrient_id))
  const isVitamin = (id: string) => id.startsWith('vitamin ') || ['biotin', 'choline', 'folate', 'folic acid', 'niacin'].includes(id)
  const section = (key: string, label: string, matches: (id: string) => boolean) => ({
    key, label, rows: rest.filter((row) => matches(row.node.nutrient_id)).map((row) => decorate(row, 0)),
  })
  return [
    { key: 'macros', label: 'Macronutrients', rows: macroRows },
    section('vitamins', 'Vitamins', isVitamin),
    section('minerals', 'Minerals', (id) => minerals.has(id)),
    section('others', 'Others', (id) => !isVitamin(id) && !minerals.has(id)),
  ].filter((item) => item.rows.length)
}
