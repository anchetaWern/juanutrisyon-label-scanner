/**
 * Nutrient check method settings (nutrient-flags-migration-spec.md sections 3 and 6).
 * Cutoffs, row order and validation tolerances live only here, so the method can change
 * without touching components. Bump `methodVersion` whenever a cutoff or rule changes.
 */
export const NUTRIENT_CHECK_CONFIG = Object.freeze({
  methodVersion: 'paho-2016-v1',

  // A nutrient is high when its value is at or above the cutoff.
  // Sodium is mg per kcal; the rest are percent of declared energy.
  cutoffs: Object.freeze({
    sodium: 1,
    sugar: 10,
    satFat: 10,
    fat: 30,
    transFat: 1,
  }),

  // Display order of the rows.
  order: Object.freeze(['sodium', 'sugar', 'satFat', 'fat', 'transFat']),

  // Energy factors, kcal per gram.
  kcalPerGram: Object.freeze({ fat: 9, sugar: 4, carb: 4, protein: 4 }),

  validation: Object.freeze({
    // Label rounding happens per serving, so chain tolerances are grams PER SERVING and are scaled
    // to the per-100 g basis (a 0.5 g step on a 20 ml serving is 2.5 g per 100 ml).
    // sat fat + trans fat may exceed total fat by this much before failing.
    fatChainToleranceG: 0.5,
    // sugar may exceed carbohydrate, and added sugars may exceed sugar, by this much.
    sugarChainToleranceG: 0.5,
    // Declared kcal may differ from 4×(carb + protein) + 9×fat by this fraction (tuned in phase 2) ...
    energyMismatchFraction: 0.25,
    // ... but only when the gap is also larger than this many kcal per serving (labels round tiny energy values).
    energyMismatchMinKcalPerServing: 5,
    // Pure salt is about 39,300 mg sodium per 100 g.
    maxSodiumMgPer100g: 39300,
    maxMacroGPer100g: 100,
  }),

  // Treat values within this relative distance of a cutoff as at the cutoff, so that
  // floating-point noise (e.g. 29.999999999999996) does not move an exact boundary below it.
  // Far smaller than any label precision, so "a hair below" stays below.
  boundaryEpsilon: 1e-9,
});
