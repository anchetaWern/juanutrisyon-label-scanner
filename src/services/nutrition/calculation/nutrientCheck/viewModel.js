import { calculateNutrientCheck } from './calculateNutrientCheck.js';
import { NUTRIENT_CHECK_COPY as COPY } from './copy.js';
import { SCANNER_COPY } from './scannerCopy.js';

/** Where the cutoff marker sits on the bar track. The track runs from 0 to 2× the cutoff. */
export const MARKER_PERCENT = 50;

const group = (value, maxFractionDigits) => value.toLocaleString('en-US', { maximumFractionDigits: maxFractionDigits });

/** Amounts: 3,000 / 45.5 / 0.04. Enough precision to read, never rounded across a cutoff in logic (display only). */
export function formatAmount(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  if (value === 0) return '0';
  const abs = Math.abs(value);
  return group(value, abs >= 100 ? 0 : abs >= 1 ? 1 : 2);
}

/** Ratio to cutoff: 0.04 / 1.5 / 18. */
export function formatRatio(ratio) {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return null;
  if (ratio === 0) return '0';
  return group(ratio, ratio >= 10 ? 0 : ratio >= 1 ? 1 : 2);
}

const AMOUNT_UNITS = { sodium: 'mg', sugar: 'g', satFat: 'g', fat: 'g', transFat: 'g' };

function amountFor(key, input, basis) {
  const raw = {
    sodium: input.sodiumMg,
    sugar: basis === 'added_sugars' ? input.addedSugarG : input.sugarG,
    satFat: input.satFatG,
    fat: input.fatG,
    transFat: input.transFatG,
  }[key];
  const text = formatAmount(raw);
  return text === null ? null : `${text} ${AMOUNT_UNITS[key]}`;
}

function basisText(input) {
  if (!input.per100) return COPY.basisPer.serving;
  return /^\s*(ml|milliliter)/i.test(String(input.servingUnit ?? '')) ? COPY.basisPer.ml : COPY.basisPer.g;
}

/**
 * Everything the card shows, as plain data. No Vue, so it is easy to test.
 *
 * state:
 *   'checked'     verdicts shown
 *   'no_basis'    the label column is not known: numbers only
 *   'gate_failed' label data failed validation: numbers only
 *   'no_energy'   no calories read: numbers only
 *   'zero_energy' declared 0 kcal: numbers only
 *
 * @param {{ input: import('./calculateNutrientCheck.js').NutrientInput & { servingUnit?: string }, basisKnown?: boolean }} args
 */
export function buildNutrientCheckView({ input, basisKnown = true }) {
  const check = calculateNutrientCheck(input);
  const kcalMissing = input.kcal === null || input.kcal === undefined;

  // A food whose energy unit could not be read is a data error, not a food without calories.
  const energyUnitProblem = (input.extractionIssues || []).includes('energy_unit_unreadable');

  let state = 'checked';
  if (!basisKnown) state = 'no_basis';
  else if (!check.validationOk) state = 'gate_failed';
  else if (kcalMissing && !energyUnitProblem) state = 'no_energy';
  else if (input.kcal === 0) state = 'zero_energy';
  const showVerdicts = state === 'checked';

  const basis = basisText(input);
  const rows = check.results.map((result) => {
    const name = COPY.names[result.key];
    const amount = amountFor(result.key, input, result.basis);
    const sugarBasis = result.key === 'sugar' && result.basis ? COPY.sugarBasis[result.basis] : null;
    // The natural-sugar note only matters when there is sugar to explain.
    const sugarAmount = result.basis === 'added_sugars' ? input.addedSugarG : input.sugarG;
    const sugarNote = result.key === 'sugar' && result.basis === 'total_sugars' && sugarAmount > 0 ? COPY.sugarTotalNote : null;
    const valueText = result.value === null ? null
      : result.key === 'sodium' ? `${group(result.value, 1)} mg/kcal`
        : `${group(result.value, 1)}${COPY.energyUnit}`;

    const row = { key: result.key, name, amount, valueText, status: null, statusLabel: null, ratio: null, ratioText: null,
      fillPercent: null, markerPercent: MARKER_PERCENT, reason: null, sugarBasis, sugarNote, sentence: '' };

    if (!showVerdicts) {
      row.valueText = null;
      row.sentence = `${name}: ${amount ?? SCANNER_COPY.notRead.toLowerCase()}`;
    } else if (result.status === 'not_evaluated') {
      row.status = 'not_evaluated';
      row.statusLabel = COPY.status.not_evaluated;
      row.reason = result.reason === 'missing_input' ? SCANNER_COPY.notRead : COPY.reasons[result.reason];
      row.sentence = `${name}: ${COPY.status.not_evaluated.toLowerCase()}, ${row.reason.toLowerCase()}`;
    } else {
      const ratioNumber = formatRatio(result.ratio);
      row.status = result.status;
      row.statusLabel = COPY.status[result.status];
      row.ratio = result.ratio;
      row.ratioText = COPY.ratio(ratioNumber);
      // The fill is capped at the track width; the text carries the true ratio.
      row.fillPercent = Math.min(100, (result.ratio / 2) * 100);
      row.sentence = `${name}: ${row.statusLabel.toLowerCase()}, ${COPY.ratioSpoken(ratioNumber)}`;
    }
    return row;
  });

  const highRows = showVerdicts ? check.results.filter(result => result.status === 'high') : [];
  const uncheckedCount = showVerdicts ? check.results.filter(result => result.status === 'not_evaluated').length : 0;

  let summary = null;
  let message = null;
  if (state === 'checked') {
    if (highRows.length) summary = COPY.summaryHigh(highRows.length, basis);
    else if (uncheckedCount === check.results.length) summary = SCANNER_COPY.nothingChecked;
    else summary = uncheckedCount ? SCANNER_COPY.summaryNonePartial : COPY.summaryNone;
    if (uncheckedCount) message = SCANNER_COPY.unchecked(uncheckedCount, check.results.length);
  } else if (state === 'no_basis') message = SCANNER_COPY.noBasis;
  else if (state === 'gate_failed') message = COPY.gateFailed;
  else if (state === 'no_energy') message = SCANNER_COPY.noEnergy;
  else message = COPY.zeroEnergy;

  return {
    state,
    showVerdicts,
    methodVersion: check.methodVersion,
    validationIssues: check.validationIssues,
    basis,
    summary,
    message,
    chips: highRows.map(result => ({ key: result.key, text: COPY.chip(COPY.chipNames[result.key]) })),
    rows,
  };
}
