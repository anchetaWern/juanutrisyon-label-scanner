import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { describe, expect, it } from 'vitest'
import AssessmentResults from './AssessmentResults.vue'
import { assessNutrition, createAssessmentDraft, portionOptions } from '@/services/nutrition/assessNutrition'
import { normalizeReferenceRows, referenceProvenance } from '@/services/nutrition/calculations'
import type { NutritionExtraction } from '@/services/nutrition/parseNutrition'

const extraction: NutritionExtraction = { parserVersion: 'test', issues: [], evidence: {}, data: {
  serving: { serving_size: '30 g', servings_per_container: '4' },
  nutrients: { energy: '160kcal', total_fat: '10g', saturated_fat: '5g', carbohydrate: '18g', protein: '2g', sugars: '1g', sodium: '220mg' },
} }
const heading = { text: 'Amount Per Serving', engine: 'test', lines: [{ text: 'Amount Per Serving', bbox: { x: 0, y: 0, width: 300, height: 30 } }] }

describe('assessment results', () => {
  it('shows the nutrient check, macros, highlights and table', () => {
    const draft = createAssessmentDraft(extraction, heading)
    const records = normalizeReferenceRows([{ nutrient: 'saturated fat', daily_value: 20, unit: 'g' }, { nutrient: 'sodium', daily_value: 1500, unit: 'mg' }])
    for (const [id, record] of Object.entries(records)) record.reference_metadata = referenceProvenance(id)
    const references = { records, snapshot_id: 'test', fetchedAt: '2026-10-28T00:00:00Z', cached: false }
    const wrapper = mount(AssessmentResults, {
      props: { assessment: assessNutrition(draft, references), references, options: portionOptions(draft), portion: 'source', customMultiplier: '1' },
      global: { plugins: [createVuetify()] },
    })
    const check = wrapper.find('[data-testid="nutrient-check"]')
    expect(check.text()).toContain('High in saturated fat')
    expect(check.text()).toContain('Not an official label')
    expect(wrapper.find('[data-testid="macro-summary"]').text()).toContain('160 kcal per 30 g')
    expect(wrapper.find('[data-testid="nutrition-highlights"]').text()).toContain('5 g (1 tsp)')
    expect(wrapper.find('[data-nutrient="saturated fat"]').text()).toContain('25%')
    expect(wrapper.text()).not.toContain('PNPM')
  })
})
