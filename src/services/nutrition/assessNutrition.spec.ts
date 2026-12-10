import { describe, expect, it } from 'vitest'
import { assessNutrition, createAssessmentDraft, portionOptions, type AssessmentDraft } from './assessNutrition'
import { normalizeReferenceRows, referenceProvenance, type ReferenceSet } from './calculations'
import { parseNutrition, type NutritionExtraction } from './parseNutrition'
import fixtures from './fixtures/mobile-ocr.json'

function draft(nutrients: Record<string, string | null> = {}, heading = 'Amount Per Serving'): AssessmentDraft {
  const extraction: NutritionExtraction = { parserVersion: 'test', data: {
    serving: { serving_size: '30 g', servings_per_container: '4' }, nutrients: {
      energy: '160kcal', total_fat: '10g', saturated_fat: '5g', carbohydrate: '18g', protein: '2g', sugars: '1g', sodium: '220mg', ...nutrients,
    },
  }, issues: [], evidence: {} }
  return createAssessmentDraft(extraction, { text: heading, engine: 'test', lines: [{ text: heading, bbox: { x: 0, y: 0, width: 300, height: 30 } }] })
}
function references(): ReferenceSet {
  const records = normalizeReferenceRows([
    { nutrient: 'protein', daily_value: 71, unit: 'g' }, { nutrient: 'dietary fiber', daily_value: 20, unit: 'g' },
    { nutrient: 'sodium', daily_value: 1500, unit: 'mg' }, { nutrient: 'sugar', daily_value: 63, unit: 'g' },
    { nutrient: 'vitamin a', daily_value: 700, unit: 'µgRE' },
  ])
  for (const [id, record] of Object.entries(records)) record.reference_metadata = referenceProvenance(id)
  return { records, snapshot_id: 'test', fetchedAt: '2026-10-28T00:00:00Z', cached: false }
}
type Result = ReturnType<typeof assessNutrition>
const high = (result: Result) => result.nutrientCheck.rows.filter(row => row.status === 'high').map(row => row.key).sort()
const unchecked = (result: Result) => result.nutrientCheck.rows.filter(row => row.status === 'not_evaluated').map(row => row.key).sort()

describe('scanned food assessment', () => {
  it('shows gram shares of the macros, as the food page does, with declared calories', () => {
    const { summary, calories, nutrientCheck } = assessNutrition(draft(), references())
    expect(calories).toBe(160)
    expect(summary).toMatchObject({ calories: 160, caloriesFromFat: 90, per: 'per 30 g', complete: true })
    expect(summary.macros.map(macro => macro.percentage)).toEqual([60, 33, 6])
    expect(nutrientCheck.state).toBe('checked')
    expect(nutrientCheck.chips.map(chip => chip.key)).toEqual(['sodium', 'satFat', 'fat'])
    expect(nutrientCheck.summary).toBe('High in 3 nutrients (per 100 g)')
    expect(unchecked(assessNutrition(draft(), references()))).toEqual(['transFat'])
  })
  it('does not turn unknown macros into zeros or a complete chart', () => {
    const result = assessNutrition(draft({ protein: null }), references())
    expect(result.summary.complete).toBe(false)
    expect(result.summary.macros.every(macro => macro.percentage === null)).toBe(true)
    expect(result.summary.macros[0]?.amount).toBe(18)
    expect(result.rows.find(row => row.key === 'protein')?.value).toBeNull()
  })
  it('preserves explicit zeros and rejects negative, bounded, and percent-only amounts', () => {
    const result = assessNutrition(draft({ total_fat: '0g', saturated_fat: '-1g', sugars: '<1g', protein: '5%', calcium: '25%' }), references())
    expect(result.rows.find(row => row.key === 'total_fat')?.value).toBe(0)
    for (const key of ['saturated_fat', 'sugars', 'protein', 'calcium']) expect(result.rows.find(row => row.key === key)?.value).toBeNull()
    expect(unchecked(result)).toEqual(['satFat', 'sugar', 'transFat'])
    expect(result.nutrientCheck.state).toBe('checked')
  })
  it('does not invent a basis from serving size or choose between multiple columns', () => {
    for (const heading of ['Nutrition Facts', 'Per 100 g Per serving']) {
      const result = assessNutrition(draft({}, heading), references())
      expect(result.basisKnown).toBe(false)
      expect(result.nutrientCheck.state).toBe('no_basis')
      expect(result.nutrientCheck.chips).toEqual([])
      expect(result.rows.every(row => row.claim === null)).toBe(true)
      expect(result.highlights).toBeNull()
      expect(result.rows.every(row => row.percentage === null)).toBe(true)
    }
  })
  it('scales a serving to 100g/container without changing the check or the serving summary', () => {
    const input = draft()
    const serving = assessNutrition(input, references())
    const per100 = assessNutrition(input, references(), '100')
    expect(per100.calories).toBeCloseTo(160 / 30 * 100)
    expect(assessNutrition(input, references(), 'container').calories).toBe(640)
    expect(per100.nutrientCheck).toEqual(serving.nutrientCheck)
    expect(per100.summary).toEqual(serving.summary)
    expect(per100.portionLabel).toBe('Per 100 g')
    expect(serving.portionLabel).toBe('Per serving (30 g)')
    expect(assessNutrition(input, references(), 'container').portionLabel).toBe('Per container (120 g)')
    input.readings.find(row => row.key === 'sodium')!.amount = '0.22'
    input.readings.find(row => row.key === 'sodium')!.unit = 'g'
    expect(assessNutrition(input, references()).rows.find(row => row.key === 'sodium')?.value).toBe(220)
  })
  it('supports per-100mL but never assumes mL and g are interchangeable', () => {
    const input = draft({}, 'Per 100 mL')
    expect(portionOptions(input).some(option => option.value === 'serving')).toBe(false)
    input.servingSize = '125 mL'
    expect(assessNutrition(input, null, 'serving').calories).toBe(200)
    expect(assessNutrition(input, null, 'container').calories).toBe(800)
  })
  it('assesses same-basis ratios with missing serving weight but disables weight conversion', () => {
    const input = draft()
    input.servingSize = ''
    expect(portionOptions(input).some(option => option.value === '100')).toBe(false)
    const result = assessNutrition(input, null)
    expect(high(result)).toEqual(['fat', 'satFat', 'sodium'])
    expect(result.nutrientCheck.summary).toContain('per serving')
    expect(result.summary.per).toBe('per serving')
    expect(result.highlights).toBeNull()
  })
  it('uses the local 20% highlight policy and skips unverified sugar and vitamin forms', () => {
    const result = assessNutrition(draft({ protein: '14.2g', fiber: '4g', sodium: '300mg', sugars: '63g', vitamin_a: '700mcg RE' }), references())
    expect(result.highlights?.notable.items.map(row => row.name)).toEqual(['protein', 'dietary fiber'])
    expect(result.highlights?.monitor.items.map(row => row.name)).toEqual(['sodium'])
    expect(result.rows.find(row => row.key === 'vitamin_a')?.percentage).toBeNull()
  })
  it('handles zero totals, invalid energy, and invalid custom portions without division by zero', () => {
    const input = draft({ energy: '0kcal', total_fat: '0g', carbohydrate: '0g', protein: '0g' })
    const zero = assessNutrition(input, null)
    expect(zero.summary.macros.every(macro => macro.percentage === null)).toBe(true)
    expect(zero.nutrientCheck.state).toBe('gate_failed')
    const invalid = assessNutrition(input, references(), 'custom', '-1')
    expect(invalid.factor).toBeNull()
    expect(invalid.rows.every(row => row.value === null)).toBe(true)
  })
  it('applies the PAHO cutoffs inclusively', () => {
    const input = draft({ energy: '90kcal', total_fat: '3g', saturated_fat: '1g', trans_fat: '0.1g', carbohydrate: '15g', sugars: '2.25g', sodium: '90mg' })
    expect(high(assessNutrition(input, null))).toEqual(['fat', 'satFat', 'sodium', 'sugar', 'transFat'])
    input.readings.forEach(row => { if (['total_fat', 'saturated_fat', 'trans_fat', 'sugars', 'sodium'].includes(row.key)) row.amount = '0' })
    const none = assessNutrition(input, null).nutrientCheck
    expect(none.chips).toEqual([])
    expect(none.message).toBeNull()
    expect(none.summary).toBe('No nutrients above the cutoffs, based on the label.')
  })
  it('never reports unread values as clear', () => {
    const partial = assessNutrition(draft({ total_fat: '0g', saturated_fat: '0g', sugars: null, sodium: null, energy: '80kcal', carbohydrate: '18g' }), null).nutrientCheck
    expect(partial.summary).toBe('No nutrients above the cutoffs among those we could check.')
    expect(partial.message).toContain('3 of 5 nutrients couldn’t be checked')
    expect(partial.rows.find(row => row.key === 'sodium')?.reason).toBe('Not read from the label')
    const empty = assessNutrition(draft({ total_fat: null, saturated_fat: null, sugars: null, sodium: null }), null).nutrientCheck
    expect(empty.summary).toBe('We couldn’t read enough of the label to check any nutrient.')
    expect(assessNutrition(draft({ energy: null }), null).nutrientCheck.state).toBe('no_energy')
  })
  it('withholds verdicts when the readings do not add up or a unit is unreadable', () => {
    expect(assessNutrition(draft({ saturated_fat: '15g' }), null).nutrientCheck.state).toBe('gate_failed')
    const input = draft()
    input.readings.find(row => row.key === 'sodium')!.unit = 'IU'
    expect(assessNutrition(input, null).nutrientCheck.validationIssues).toContain('unit_unreadable:sodium')
    input.readings.find(row => row.key === 'sodium')!.unit = '%'
    expect(assessNutrition(input, null).nutrientCheck.state).toBe('checked')
  })
  it('adds FAO levels from per-100 g amounts', () => {
    const levels = (input: AssessmentDraft) => Object.fromEntries(
      assessNutrition(input, references()).rows.filter(row => row.claim).map(row => [row.key, row.claim]))
    // The food page example: 8.44 g serving, 533.33 kcal and 6.67 g fiber per 100 g.
    const input = draft({ energy: '45.01kcal', total_fat: '2.81g', saturated_fat: '1.41g', carbohydrate: '5.06g', protein: '0.56g',
      sugars: '0.28g', sodium: '62mg', cholesterol: '0mg', fiber: '0.563g' })
    input.servingSize = '8.44 g'
    expect(levels(input)).toEqual({ cholesterol: 'low', fiber: 'high' })
    expect(levels({ ...input, servingSize: '' })).toEqual({})
    expect(levels(draft({ energy: '10kcal', total_fat: '0g', sugars: '0g', sodium: '1mg' }, 'Per 100 mL')))
      .toMatchObject({ energy: 'low', total_fat: 'low', sugars: 'free', sodium: 'free' })
  })
  it('reads protein percentage thresholds and compares cholesterol in grams', () => {
    // A 100 g serving makes each amount its own per-100 g value.
    const level = (key: 'protein' | 'cholesterol', amount: string, heading?: string) => {
      const input = draft({ [key]: amount }, heading)
      input.servingSize = heading === 'Per 100 mL' ? '100 mL' : '100 g'
      return assessNutrition(input, references()).rows.find(row => row.key === key)?.claim
    }
    // Daily protein is 71 g: more than 10% of it is a source, more than 20% is high.
    expect([level('protein', '7g'), level('protein', '8g'), level('protein', '15g')]).toEqual([null, 'source', 'high'])
    expect(level('protein', '8g', 'Per 100 mL')).toBe('high')
    expect([level('cholesterol', '20mg'), level('cholesterol', '21mg')]).toEqual(['low', null])
    expect([level('cholesterol', '10mg', 'Per 100 mL'), level('cholesterol', '11mg', 'Per 100 mL')]).toEqual(['low', null])
  })
  it('integrates with existing frozen extraction without modifying the OCR or its evidence', () => {
    const ocr = fixtures.IMG_3587
    const before = JSON.stringify(ocr)
    const extraction = parseNutrition(ocr)
    const input = createAssessmentDraft(extraction, ocr)
    const result = assessNutrition(input, references())
    expect(result.calories).toBe(133)
    expect(result.rows.find(row => row.key === 'sodium')?.value).toBe(77)
    expect(JSON.stringify(ocr)).toBe(before)
    expect(extraction.evidence.sodium?.text).toBeTruthy()
  })
})
