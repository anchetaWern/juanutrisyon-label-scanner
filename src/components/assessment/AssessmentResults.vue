<script setup lang="ts">
import type { Assessment, Portion } from '@/services/nutrition/assessNutrition'
import type { ReferenceSet } from '@/services/nutrition/calculations'
import MacroSummary from './MacroSummary.vue'
import NutrientCheckCard from './NutrientCheckCard.vue'
import NutrientsTable from './NutrientsTable.vue'
import NutritionHighlights from './NutritionHighlights.vue'

defineProps<{ assessment: Assessment; references: ReferenceSet | null; options: Array<{ value: Portion; title: string }> }>()
const portion = defineModel<Portion>('portion', { required: true })
const customMultiplier = defineModel<string>('customMultiplier', { required: true })
</script>

<template>
  <NutrientCheckCard :view="assessment.nutrientCheck" />
  <MacroSummary :summary="assessment.summary" />
  <NutritionHighlights :highlights="assessment.highlights" :portion-label="assessment.portionLabel" />

  <section class="mb-6" aria-labelledby="nutrients-heading" data-testid="nutrient-breakdown">
    <h2 id="nutrients-heading">All nutrients</h2>
    <p class="text-body-2 text-medium-emphasis mt-2 mb-4">Daily references are for a male aged 19. Individual needs may vary.</p>
    <div class="portion-controls">
      <v-btn-toggle v-model="portion" mandatory color="primary" variant="outlined" density="comfortable" aria-label="Nutrition portion">
        <v-btn v-for="option in options" :key="option.value" :value="option.value">{{ option.title }}</v-btn>
      </v-btn-toggle>
      <v-text-field v-if="portion === 'custom'" v-model="customMultiplier" label="Multiple of label amount" inputmode="decimal" variant="outlined" density="compact" hide-details class="custom-portion" />
    </div>
    <v-alert v-if="assessment.factor === null" type="warning" variant="tonal" class="mb-5">Enter a positive portion multiplier to calculate amounts.</v-alert>
    <NutrientsTable :rows="assessment.rows" :factor="assessment.factor" />
    <p class="section-note">“Not read” means missing or unreadable, not zero. Printed label percentages use the package’s own references and are not converted into nutrient amounts.</p>
  </section>

  <section class="assessment-section source-notes" aria-labelledby="source-heading">
    <h2 id="source-heading">Source &amp; notes</h2>
    <p class="text-body-2 mt-3">Values come from your label photo and any corrections you make. Compare readings with the package before relying on the assessment.</p>
    <p class="text-body-2 mt-3">Daily percentages use Juan Nutrisyon’s combined PDRI, stored FDA, and fixed references for a male aged 19; they are not the package’s printed %DV.</p>
    <p class="text-body-2 mt-3">Levels such as Low or High follow FAO nutrient content claim rules, applied per 100 g or 100 mL.</p>
    <p v-if="references" class="section-note">{{ references.cached ? 'Cached references' : 'References loaded' }}: {{ new Date(references.fetchedAt).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila' }) }}. <a href="https://api.juanutrisyon.info/api/consolidated-recommended-daily-nutrient-intake?gender=male&amp;age=19" target="_blank" rel="noopener noreferrer">View daily references</a>.</p>
  </section>
</template>
