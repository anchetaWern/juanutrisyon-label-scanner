import { NUTRIENT_CHECK_CONFIG } from './config.js';

/**
 * @typedef {'added_sugars'|'total_sugars'} Basis
 * @typedef {'high'|'not_high'|'not_evaluated'} Status
 * @typedef {'sodium'|'sugar'|'fat'|'satFat'|'transFat'} NutrientKey
 *
 * @typedef {object} NutrientInput  Per 100 g when `per100` is true, otherwise per serving. Null = not declared.
 * @property {number|null} kcal
 * @property {number|null} sodiumMg
 * @property {number|null} fatG
 * @property {number|null} satFatG
 * @property {number|null} transFatG
 * @property {number|null} sugarG       total sugars
 * @property {number|null} addedSugarG
 * @property {number|null} [carbG]      energy plausibility and sugar chain only
 * @property {number|null} [proteinG]   energy plausibility only
 * @property {boolean} [per100]         false skips the per-100 g unit sanity checks
 * @property {number|null} [servingSize] g or ml per serving; scales the rounding tolerances (none when absent)
 * @property {string[]} [extractionIssues]
 *
 * @typedef {object} NutrientResult
 * @property {NutrientKey} key
 * @property {Status} status
 * @property {number|null} value   mg/kcal for sodium, % of energy for the rest; null unless evaluated
 * @property {number} cutoff
 * @property {number|null} ratio   value / cutoff, unrounded; null unless evaluated
 * @property {Basis} [basis]       sugar only, when a sugar value was available
 * @property {'missing_input'|'zero_energy'|'failed_validation'} [reason]
 *
 * @typedef {object} NutrientCheck
 * @property {string} methodVersion
 * @property {boolean} validationOk
 * @property {string[]} validationIssues
 * @property {NutrientResult[]} results  in display order
 * @property {number} highCount
 */

const isNum = (value) => typeof value === 'number' && Number.isFinite(value);
const num = (value) => (isNum(value) ? value : null);

function validate(input, config) {
  const v = config.validation;
  const issues = [...(input.extractionIssues || [])];
  // Rounding tolerances are per serving; on a per-100 g basis they grow as the serving shrinks.
  const servingSize = num(input.servingSize);
  const perServing = input.per100 !== false && servingSize !== null && servingSize > 0 ? 100 / servingSize : 1;
  const fields = ['kcal', 'sodiumMg', 'fatG', 'satFatG', 'transFatG', 'sugarG', 'addedSugarG', 'carbG', 'proteinG'];
  const values = Object.fromEntries(fields.map(key => [key, num(input[key])]));

  for (const key of fields) {
    if (values[key] !== null && values[key] < 0) issues.push(`negative:${key}`);
  }

  if (input.per100 !== false) {
    if (values.sodiumMg !== null && values.sodiumMg > v.maxSodiumMgPer100g) issues.push('sodium_over_max');
    for (const key of ['fatG', 'satFatG', 'transFatG', 'sugarG', 'addedSugarG', 'carbG', 'proteinG']) {
      if (values[key] !== null && values[key] > v.maxMacroGPer100g) issues.push(`macro_over_100g:${key}`);
    }
  }

  // Missing parts of a chain count as 0 here only as a lower bound for the check, never for display.
  if (values.fatG !== null && (values.satFatG !== null || values.transFatG !== null)) {
    if ((values.satFatG ?? 0) + (values.transFatG ?? 0) > values.fatG + v.fatChainToleranceG * perServing) issues.push('fat_chain');
  }
  if (values.sugarG !== null && values.carbG !== null && values.sugarG > values.carbG + v.sugarChainToleranceG * perServing) {
    issues.push('sugar_chain');
  }
  if (values.addedSugarG !== null && values.sugarG !== null && values.addedSugarG > values.sugarG + v.sugarChainToleranceG * perServing) {
    issues.push('added_sugar_chain');
  }

  // Skipped, not failed, when carbohydrate, protein or fat is missing.
  if (values.kcal !== null && values.kcal > 0 && values.carbG !== null && values.proteinG !== null && values.fatG !== null) {
    const f = config.kcalPerGram;
    const computed = f.carb * values.carbG + f.protein * values.proteinG + f.fat * values.fatG;
    const gap = (computed - values.kcal) / values.kcal;
    const absoluteGap = Math.abs(computed - values.kcal);
    if (Math.abs(gap) > v.energyMismatchFraction && absoluteGap > v.energyMismatchMinKcalPerServing * perServing) {
      issues.push(`energy_mismatch:${gap > 0 ? '+' : '-'}${Math.round(Math.abs(gap) * 100)}%`);
    }
  }

  return issues;
}

/**
 * Energy-based nutrient check (PAHO Nutrient Profile Model 2016 cutoffs). Pure; no Vue.
 * Compares unrounded values. Missing data is never treated as zero.
 *
 * @param {NutrientInput} input
 * @param {typeof NUTRIENT_CHECK_CONFIG} [config]
 * @returns {NutrientCheck}
 */
export function calculateNutrientCheck(input = {}, config = NUTRIENT_CHECK_CONFIG) {
  const kcal = num(input.kcal);
  const validationIssues = validate(input, config);
  const validationOk = validationIssues.length === 0;
  const { cutoffs, kcalPerGram } = config;

  const sugarBasis = num(input.addedSugarG) !== null ? 'added_sugars'
    : num(input.sugarG) !== null ? 'total_sugars' : undefined;
  const sugarG = sugarBasis === 'added_sugars' ? num(input.addedSugarG) : num(input.sugarG);

  // Each value as a function of kcal: mg/kcal for sodium, % of energy for the rest.
  const sources = {
    sodium: { amount: num(input.sodiumMg), compute: (amount) => amount / kcal },
    sugar: { amount: sugarG, compute: (amount) => (amount * kcalPerGram.sugar * 100) / kcal, basis: sugarBasis },
    satFat: { amount: num(input.satFatG), compute: (amount) => (amount * kcalPerGram.fat * 100) / kcal },
    fat: { amount: num(input.fatG), compute: (amount) => (amount * kcalPerGram.fat * 100) / kcal },
    transFat: { amount: num(input.transFatG), compute: (amount) => (amount * kcalPerGram.fat * 100) / kcal },
  };

  const results = config.order.map((key) => {
    const source = sources[key];
    const base = { key, cutoff: cutoffs[key], ...(source.basis ? { basis: source.basis } : {}) };
    const notEvaluated = (reason) => ({ ...base, status: 'not_evaluated', value: null, ratio: null, reason });

    if (kcal === null) return notEvaluated('missing_input');
    if (kcal === 0) return notEvaluated('zero_energy');
    if (!validationOk) return notEvaluated('failed_validation');
    if (source.amount === null) return notEvaluated('missing_input');

    const value = source.compute(source.amount);
    const ratio = value / cutoffs[key];
    const high = ratio >= 1 - config.boundaryEpsilon;
    return { ...base, status: high ? 'high' : 'not_high', value, ratio };
  });

  return {
    methodVersion: config.methodVersion,
    validationOk,
    validationIssues,
    results,
    highCount: results.filter(result => result.status === 'high').length,
  };
}
