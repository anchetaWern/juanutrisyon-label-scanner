<script setup lang="ts">
// "Nutrition highlights" of the food app's food page.
import { computed, ref } from 'vue'
import { teaspoonEquivalent, type HighlightGroup } from '@/services/nutrition/calculations'
import { formatNumber, formatPercent, highlightName } from '@/services/nutrition/display'

const props = defineProps<{ highlights: { notable: HighlightGroup; monitor: HighlightGroup } | null; portionLabel: string }>()
const helpOpen = ref(false)

const cards = computed(() => [
  { key: 'good', title: 'Notable nutrients', icon: 'mdi-check-circle-outline', color: 'success', bar: '#74B612',
    group: props.highlights?.notable, criteria: 'Only complete, compatible data is assessed.' },
  { key: 'monitor', title: 'Nutrients to monitor', icon: 'mdi-alert-circle-outline', color: 'warning', bar: '#D35400',
    group: props.highlights?.monitor, criteria: 'A contribution does not mean a daily limit is exceeded.' },
])

function amountText(card: string, item: HighlightGroup['items'][number]) {
  const text = `${formatNumber(item.amount)} ${item.unit}`
  const teaspoons = card === 'monitor' ? teaspoonEquivalent(item.name, item.amount) : null
  return teaspoons ? `${text} (${teaspoons})` : text
}
function emptyMessage(group?: HighlightGroup) {
  return group && group.evaluatedCount > 0 ? 'No assessed nutrients reach 20% of the daily reference amount for this portion.'
    : 'There is not enough complete, compatible nutrient and reference data to assess this portion.'
}
</script>

<template>
  <section class="mb-6" aria-labelledby="highlights-heading" data-testid="nutrition-highlights">
    <div class="d-flex align-center ga-1 mb-2">
      <h2 id="highlights-heading">Nutrition highlights</h2>
      <v-btn icon="mdi-help-circle-outline" variant="text" size="small" aria-label="How are nutrient highlights selected?" @click="helpOpen = true" />
    </div>
    <p class="text-body-2 text-medium-emphasis mb-3">{{ portionLabel }} · % of daily reference amount</p>
    <div class="grid">
      <section v-for="card in cards" :key="card.key" :class="['card', `card-${card.key}`]">
        <h3 class="card-title">
          <v-avatar :color="card.color" size="32"><v-icon :icon="card.icon" color="white" size="18" /></v-avatar>
          <span>{{ card.title }}</span>
        </h3>
        <div v-for="item in card.group?.items ?? []" :key="item.name" class="item">
          <div class="row">
            <span>{{ highlightName(item.name) }}</span>
            <span>{{ amountText(card.key, item) }}</span>
            <span>{{ formatPercent(item.percentage) }}</span>
          </div>
          <v-progress-linear :model-value="Math.min(item.percentage, 100)" :color="card.bar" bg-color="#d6dee6" bg-opacity="1" height="8" rounded aria-hidden="true" />
        </div>
        <p v-if="!card.group?.items.length" class="text-body-2 text-medium-emphasis">{{ emptyMessage(card.group) }}</p>
        <p class="criteria">At least 20% of the daily reference amount for the portion shown. {{ card.criteria }}</p>
      </section>
    </div>

    <v-dialog v-model="helpOpen" max-width="560">
      <v-card title="Nutrition highlights">
        <v-card-text>
          <p>Highlights list selected nutrients contributing at least 20% of the daily reference for the displayed portion. They do not assess the food’s overall healthfulness.</p>
          <p class="mt-4">Only complete amounts with compatible units and nutrient forms are assessed. Sugar highlights remain unavailable until the reference’s sugar definition can be verified. The nutrient check assesses sugar separately.</p>
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn @click="helpOpen = false">Close</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.card { border: 1px solid; border-radius: 8px; padding: 16px; min-width: 0; }
.card-good { border-color: rgba(116, 182, 18, .45); background: #fafcf6; }
.card-monitor { border-color: rgba(211, 84, 0, .4); background: #fdf9f6; }
.assessment-container .card-title { display: flex; align-items: center; gap: 10px; color: #166534; font-size: 1.25rem; font-weight: 800; margin-bottom: 16px; }
.assessment-container .card-monitor .card-title { color: #c2410c; }
.item { margin-top: 14px; }
.row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 14px; align-items: center; margin-bottom: 6px; font-size: .9rem; }
.row span:first-child { overflow-wrap: anywhere; }
.criteria { margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(0, 0, 0, .08); font-size: .75rem; line-height: 1.6; color: var(--assessment-muted); }
@media (max-width: 700px) {
  .grid { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .row { grid-template-columns: minmax(0, 1fr) auto; gap: 2px 8px; }
  .row span:first-child { grid-column: 1 / -1; font-weight: 600; }
}
</style>
