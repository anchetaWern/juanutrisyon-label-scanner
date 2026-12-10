<script setup lang="ts">
// The food app's NutrientCheckCard.vue (PAHO cutoffs), without reporting and label-photo parts.
import { ref } from 'vue'
import { NUTRIENT_CHECK_COPY as copy } from '@/services/nutrition/calculation/nutrientCheck/copy.js'
import type { NutrientCheckView } from '@/services/nutrition/calculations'

defineProps<{ view: NutrientCheckView }>()
const infoOpen = ref(false)
const sourcesOpen = ref(false)
</script>

<template>
  <v-card class="nutrient-check" variant="outlined" data-testid="nutrient-check">
    <v-card-text class="nutrient-check__body">
      <div class="nutrient-check__main">
        <div class="nutrient-check__text">
          <h2 class="nutrient-check__title">{{ copy.title }}</h2>
          <p v-if="view.summary" class="nutrient-check__summary">{{ view.summary }}</p>
          <p v-if="view.message" class="nutrient-check__summary">{{ view.message }}</p>
          <p class="nutrient-check__note-line">
            <span>{{ copy.unofficialShort }}</span>
            <v-btn
              icon="mdi-information-outline"
              size="x-small"
              variant="text"
              density="comfortable"
              class="nutrient-check__info-btn"
              :aria-label="copy.infoLabel"
              @click="infoOpen = true"
            />
          </p>
        </div>

        <ul v-if="view.chips.length" class="nutrient-check__chips" :aria-label="copy.title">
          <li v-for="chip in view.chips" :key="chip.key" class="nutrient-check__chip">{{ chip.text }}</li>
        </ul>
      </div>
    </v-card-text>

    <v-dialog v-model="infoOpen" max-width="600" scrollable>
      <v-card class="nutrient-check__dialog">
        <v-card-title class="nutrient-check__dialog-title">
          <span>{{ copy.explainerTitle }}</span>
          <v-btn icon="mdi-close" size="small" variant="text" :aria-label="copy.closeLabel" @click="infoOpen = false" />
        </v-card-title>
        <v-card-text>
          <p v-for="paragraph in copy.explainer" :key="paragraph" class="nutrient-check__dialog-copy">{{ paragraph }}</p>

          <h3 class="nutrient-check__section-title">{{ copy.detailsTitle }}</h3>
          <ul class="nutrient-check__rows">
            <li v-for="row in view.rows" :key="row.key" class="nutrient-check__row" :data-status="row.status || 'numbers'">
              <div class="nutrient-check__sr">{{ row.sentence }}</div>
              <div class="nutrient-check__row-main" aria-hidden="true">
                <div class="nutrient-check__row-text">
                  <span class="nutrient-check__name">{{ row.name }}</span>
                  <span class="nutrient-check__amount">
                    <template v-if="row.amount">{{ row.amount }}</template><template v-else>—</template><template v-if="row.valueText"> · {{ row.valueText }}</template>
                  </span>
                  <span v-if="row.sugarBasis" class="nutrient-check__basis">({{ row.sugarBasis }})</span>
                </div>
                <div v-if="row.status" class="nutrient-check__status">
                  <svg class="nutrient-check__icon" viewBox="0 0 24 24" width="18" height="18" focusable="false">
                    <path v-if="row.status === 'high'" d="M12 4l7 8h-4.5v8h-5v-8H5z" />
                    <path v-else-if="row.status === 'not_high'" d="M5 11h14v2H5z" />
                    <path v-else d="M11 17h2v2h-2zm1-13a4.5 4.5 0 0 0-4.5 4.5h2a2.5 2.5 0 1 1 3.9 2.07C12.1 11.4 11 12.2 11 14h2c0-.9.6-1.3 1.3-1.9A4.5 4.5 0 0 0 12 4z" />
                  </svg>
                  <span class="nutrient-check__status-label">{{ row.statusLabel }}</span>
                </div>
              </div>
              <div v-if="row.fillPercent !== null" class="nutrient-check__bar-line" aria-hidden="true">
                <div class="nutrient-check__track">
                  <div class="nutrient-check__fill" :style="{ width: `${row.fillPercent}%` }" />
                  <div class="nutrient-check__marker" :style="{ left: `${row.markerPercent}%` }" />
                </div>
                <span class="nutrient-check__ratio">{{ row.ratioText }}</span>
              </div>
              <p v-else-if="row.reason" class="nutrient-check__reason" aria-hidden="true">{{ row.reason }}</p>
              <p v-if="row.sugarNote" class="nutrient-check__note">{{ row.sugarNote }}</p>
            </li>
          </ul>

          <div class="nutrient-check__footer">
            <p>{{ copy.methodLine }}</p>
            <p>{{ copy.unofficialLine }}</p>
            <p class="nutrient-check__links">
              <span class="nutrient-check__method-version">{{ copy.methodVersion(view.methodVersion) }}</span>
              <button type="button" class="nutrient-check__link" @click="sourcesOpen = true">{{ copy.sources }}</button>
            </p>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="sourcesOpen" max-width="560">
      <v-card class="nutrient-check__dialog">
        <v-card-title class="nutrient-check__dialog-title">
          <span>{{ copy.sourcesTitle }}</span>
          <v-btn icon="mdi-close" size="small" variant="text" :aria-label="copy.closeLabel" @click="sourcesOpen = false" />
        </v-card-title>
        <v-card-text>
          <ul class="nutrient-check__sources">
            <li v-for="source in copy.sourcesList" :key="source.url">
              <a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }}</a>
              <span v-if="source.note" class="nutrient-check__dialog-copy"> — {{ source.note }}</span>
            </li>
          </ul>
        </v-card-text>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<style scoped>
.nutrient-check {
  margin-bottom: 24px;
  border-color: rgba(17, 24, 39, 0.16);
  border-radius: 8px;
  background: #fff;
  color: #111827;
}

.nutrient-check__body {
  padding: 14px 18px;
}

.nutrient-check__main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.nutrient-check__text {
  min-width: 0;
  flex: 1;
}

.nutrient-check__title {
  margin: 0;
  color: #4b5563;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1.2;
  text-transform: uppercase;
}

.nutrient-check__note-line {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 4px 0 0;
  color: #4b5563;
  font-size: 0.8rem;
  line-height: 1.35;
}

.nutrient-check__section-title {
  margin: 16px 0 4px;
  font-size: 0.95rem;
  font-weight: 800;
}

/* The info button keeps its size; only the area that can be tapped grows. */
.nutrient-check__info-btn {
  overflow: visible;
}

.nutrient-check__info-btn::before {
  content: "";
  position: absolute;
  top: calc(50% - 22px);
  left: calc(50% - 22px);
  width: 44px;
  height: 44px;
}

.nutrient-check__summary {
  margin: 4px 0 0;
  color: #111827;
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.3;
}

.nutrient-check__chips {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* The same black rectangle with white text for every nutrient. */
.nutrient-check__chip {
  padding: 7px 12px;
  border-radius: 4px;
  background: #000;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 800;
  line-height: 1.1;
}

.nutrient-check__rows {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.nutrient-check__row {
  position: relative;
  padding: 10px 0;
  border-top: 1px solid rgba(17, 24, 39, 0.1);
}

.nutrient-check__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.nutrient-check__row-main {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.nutrient-check__row-text {
  min-width: 0;
}

.nutrient-check__name {
  display: block;
  font-size: 0.95rem;
  font-weight: 800;
}

.nutrient-check__amount {
  color: #4b5563;
  font-size: 0.86rem;
}

.nutrient-check__basis {
  margin-left: 4px;
  color: #6b7280;
  font-size: 0.8rem;
}

.nutrient-check__status {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  color: #111827;
  font-size: 0.86rem;
  font-weight: 700;
}

.nutrient-check__icon {
  fill: currentColor;
}

.nutrient-check__bar-line {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}

.nutrient-check__track {
  position: relative;
  flex: 1;
  height: 8px;
  border-radius: 4px;
  background: #e5e7eb;
  overflow: visible;
}

.nutrient-check__fill {
  height: 100%;
  border-radius: 4px;
  background: #4b5563;
}

.nutrient-check__marker {
  position: absolute;
  top: -3px;
  width: 2px;
  height: 14px;
  background: #111827;
}

.nutrient-check__ratio {
  flex: none;
  min-width: 96px;
  color: #374151;
  font-size: 0.8rem;
  text-align: right;
}

.nutrient-check__reason,
.nutrient-check__note {
  margin: 6px 0 0;
  color: #6b7280;
  font-size: 0.82rem;
  line-height: 1.4;
}

.nutrient-check__footer {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(17, 24, 39, 0.1);
  color: #4b5563;
  font-size: 0.8rem;
  line-height: 1.5;
}

.nutrient-check__footer p {
  margin: 0 0 4px;
}

.nutrient-check__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;
}

.nutrient-check__link,
.nutrient-check__footer a,
.nutrient-check__sources a {
  min-height: 24px;
  padding: 0;
  border: 0;
  background: none;
  color: #1f2937;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.nutrient-check__dialog {
  border-radius: 8px;
}

.nutrient-check__dialog-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 1rem;
  font-weight: 800;
}

.nutrient-check__dialog-copy {
  margin: 0 0 10px;
  color: #4b5563;
  font-size: 0.94rem;
  line-height: 1.5;
}

.nutrient-check__sources {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 8px;
}

@media (max-width: 599px) {
  .nutrient-check__body {
    padding: 12px 14px;
  }

  .nutrient-check__main {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .nutrient-check__chips {
    justify-content: flex-start;
  }

  .nutrient-check__dialog-title .v-btn {
    width: 44px;
    height: 44px;
  }

  .nutrient-check__bar-line {
    flex-wrap: wrap;
    gap: 4px;
  }

  .nutrient-check__track {
    flex-basis: 100%;
  }

  .nutrient-check__ratio {
    min-width: 0;
    text-align: left;
  }
}
</style>
