<script setup lang="ts">
// Nutrients table of the food app's food page. Narrow screens stack each row.
import { computed } from 'vue'
import type { Assessment } from '@/services/nutrition/assessNutrition'
import { formatNumber, formatPercent } from '@/services/nutrition/display'
import { buildNutrientSections, type TableRow } from '@/services/nutrition/nutrientTable'

const props = defineProps<{ rows: Assessment['rows']; factor: number | null }>()
const sections = computed(() => buildNutrientSections(props.rows))

const claimColors: Record<string, string> = { free: '#9ca3af', 'very low': '#6b7280', low: '#52525b', source: '#3f3f46', high: '#27272a' }

function amountText(row: TableRow) {
  if (row.value !== null) return `${formatNumber(row.value)} ${row.node.unit}`
  if (!row.amount) return 'Not read'
  if (props.factor === 1) return `${row.amount} ${row.unit}`
  return 'Unavailable for this portion'
}
</script>

<template>
  <div class="table-surface">
    <table class="nutrients">
      <thead>
        <tr>
          <th scope="col">Nutrient</th><th scope="col">Amount</th><th scope="col">% Daily target</th>
          <th scope="col">Guidance</th><th scope="col">Level</th>
        </tr>
      </thead>
      <tbody v-for="section in sections" :key="section.key">
        <tr class="section-row"><th colspan="5" scope="colgroup">{{ section.label }}</th></tr>
        <tr v-for="row in section.rows" :key="row.key" class="nutrient-row" :data-nutrient="row.node.nutrient_id">
          <th scope="row" class="name" :class="{ nested: row.depth > 0 }">
            {{ row.displayName }}<span v-if="row.edited" class="edited">Edited</span>
            <span v-if="row.value === null && row.amount" class="note">{{ row.unit === '%' ? 'Printed label percentage' : 'Exact amount not assessed' }}</span>
          </th>
          <td class="amount">{{ amountText(row) }}</td>
          <td class="target">
            <template v-if="row.percentage !== null">
              <span class="target-value">{{ formatPercent(row.percentage) }}<span class="target-suffix"> of daily target</span></span>
              <v-progress-linear :model-value="Math.min(row.percentage, 100)" color="#4B5563" bg-color="#E5E7EB" bg-opacity="1" height="8" rounded aria-hidden="true" />
            </template>
            <span v-else>-</span>
          </td>
          <td class="guidance">
            <v-chip v-if="row.guidance" size="small" density="comfortable" variant="flat" :class="['role', `role-${row.guidance.key}`]">{{ row.guidance.label }}</v-chip>
          </td>
          <td class="level">
            <v-chip v-if="row.claim" size="small" density="comfortable" :color="claimColors[row.claim]" class="claim">{{ row.claim }}</v-chip>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-surface { border: 1px solid #e8eaed; border-radius: 14px; background: #fff; overflow: hidden; }
.nutrients { width: 100%; border-collapse: collapse; text-align: left; }
.nutrients th, .nutrients td { padding: 8px 18px; border-bottom: 1px solid #e6e8ea; text-align: left; font-size: .95rem; overflow-wrap: anywhere; }
thead th { height: 56px; color: #8a8f93; font-weight: 700; }
.section-row th { height: 56px; background: #fafafa; font-size: 1rem; font-weight: 800; }
.nutrient-row > * { height: 58px; color: #1f2328; font-weight: 400; }
.nutrient-row .nested { padding-left: 38px; color: #697077; }
.target { min-width: 130px; }
.target-value { display: block; margin-bottom: 2px; }
.target-suffix { display: none; }
.note { display: block; font-size: .75rem; color: var(--assessment-muted); }
.edited { font-size: .65rem; color: var(--assessment-primary-text); margin-left: 7px; }
.role, .claim { font-weight: 700; }
.claim { text-transform: capitalize; }
.role-get-enough { background: #e8f5ec; color: #24833e; }
.role-limit { background: #fff2da; color: #9b6516; }
.role-monitor { background: #fde8e8; color: #a33b3b; }

@media (max-width: 700px) {
  .nutrients, .nutrients tbody, .section-row, .section-row th { display: block; }
  .nutrients thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .section-row th { height: auto; padding: 12px 14px; }
  .nutrient-row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 4px 8px; padding: 12px 14px; border-bottom: 1px solid #e6e8ea; }
  .nutrient-row > * { height: auto; padding: 0 !important; border: 0 !important; }
  .nutrient-row .name { font-weight: 600; grid-column: 1; grid-row: 1; }
  .nutrient-row .amount { grid-column: 2 / -1; grid-row: 1; text-align: right; }
  .nutrient-row .target { grid-column: 1 / -1; grid-row: 2; }
  .nutrient-row .guidance { grid-column: 2; grid-row: 3; }
  .nutrient-row .level { grid-column: 3; grid-row: 3; }
  .nutrient-row .nested { box-shadow: -14px 0 0 -11px #d1d5db; margin-left: 12px; }
  .target-suffix { display: inline; }
}
</style>
