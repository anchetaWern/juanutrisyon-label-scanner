<script setup lang="ts">
// Calorie and macro card of the food app's food page.
import { computed } from 'vue'
import type { Assessment } from '@/services/nutrition/assessNutrition'
import { formatNumber, formatPercent } from '@/services/nutrition/display'

const props = defineProps<{ summary: Assessment['summary'] }>()
const segments = computed(() => props.summary.macros.filter((macro) => (macro.percentage ?? 0) > 0))
const legend = computed(() => props.summary.complete ? segments.value : props.summary.macros)
</script>

<template>
  <section class="assessment-section" aria-labelledby="calories-heading" data-testid="macro-summary">
    <h2 id="calories-heading" class="calories">{{ summary.calories === null ? 'Calories not read' : `${formatNumber(summary.calories)} kcal ${summary.per}` }}</h2>
    <p v-if="summary.caloriesFromFat !== null" class="from-fat">Calories from Fat: {{ formatNumber(summary.caloriesFromFat) }} kcal {{ summary.per }}</p>

    <div v-if="segments.length" class="bar" role="img" aria-label="Share of carbohydrate, fat, and protein by weight">
      <div v-for="macro in segments" :key="macro.key" :class="['segment', `macro-${macro.key}`]" :style="{ width: `${macro.percentage}%` }">
        {{ formatPercent(macro.percentage!) }}
      </div>
    </div>

    <ul v-if="legend.length" class="legend">
      <li v-for="macro in legend" :key="macro.key">
        <span :class="['dot', `macro-${macro.key}`]" aria-hidden="true"></span>
        <span>{{ macro.label }}</span>
        <span v-if="macro.percentage !== null">{{ formatPercent(macro.percentage) }} •</span>
        <span>{{ macro.amount === null ? 'Not read' : `${formatNumber(macro.amount)} g` }}</span>
      </li>
    </ul>
    <p v-if="!summary.complete" class="section-note">The macro chart needs carbohydrate, fat, and protein amounts.</p>
  </section>
</template>

<style scoped>
.assessment-container .calories { color: #14532d; font-size: 2rem; font-weight: 800; line-height: 1.2; }
.from-fat { margin-top: 8px; }
.bar { display: flex; width: 100%; height: 40px; overflow: hidden; border-radius: 8px; background: #e5e7eb; margin-top: 16px; }
.segment { display: flex; align-items: center; justify-content: center; min-width: 44px; color: #fff; font-weight: 700; line-height: 1; }
.macro-carbs { background: #2563eb; }
.macro-fat { background: #f59e0b; }
.macro-protein { background: #74b612; }
.legend { display: flex; flex-wrap: wrap; column-gap: 24px; row-gap: 10px; margin-top: 16px; padding: 0; list-style: none; }
.legend li { display: inline-flex; align-items: center; gap: 8px; }
.dot { width: 14px; height: 14px; border-radius: 50%; flex: 0 0 auto; }
@media (max-width: 599px) {
  .assessment-container .calories { font-size: 1.5rem; }
  .bar { height: 36px; }
}
</style>
