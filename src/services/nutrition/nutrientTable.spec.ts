import { describe, expect, it } from 'vitest'
import { assessNutrition, createAssessmentDraft } from './assessNutrition'
import { buildNutrientSections } from './nutrientTable'
import { parseNutrition } from './parseNutrition'

describe('nutrients table', () => {
  it('follows the food page order, nesting and guidance chips', () => {
    const ocr = { text: '', lines: [], engine: 'test' }
    const draft = createAssessmentDraft(parseNutrition(ocr), ocr)
    draft.readings.push({ key: 'iron', name: 'iron', amount: '1', unit: 'mg', original: null },
      { key: 'vitamin_c', name: 'vitamin c', amount: '', unit: 'mg', original: null })
    const sections = buildNutrientSections(assessNutrition(draft, null).rows)
    expect(sections.map(section => section.label)).toEqual(['Macronutrients', 'Vitamins', 'Minerals'])
    expect(sections[0]!.rows.map(row => `${'  '.repeat(row.depth)}${row.displayName}`)).toEqual([
      'Calories', 'Total Fat', '  Saturated Fat', '  Trans Fat', '  Cholesterol',
      'Total Carbohydrates', '  Dietary Fiber', '  Sugar', 'Protein',
    ])
    expect(sections[2]!.rows.map(row => row.displayName)).toEqual(['Iron', 'Sodium'])
    expect(sections[0]!.rows.find(row => row.key === 'trans_fat')?.guidance?.label).toBe('Monitor')
    expect(sections[2]!.rows.find(row => row.key === 'sodium')?.guidance?.label).toBe('Limit')
    expect(sections[1]!.rows[0]?.guidance?.label).toBe('Get enough')
  })
})
