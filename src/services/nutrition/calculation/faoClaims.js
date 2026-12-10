// FAO nutrient content claims, ported from the food app's helpers/Nutrients.js.
// faoClaims.json is a snapshot of GET /api/fao-nutrient-content-claims (see provenance.json).
// Differs from the food page in two places, where its code does not apply the rules as written:
// protein percentage thresholds are read as numbers, and cholesterol (mg) is compared in grams.
import claims from './faoClaims.json';

const mineralNames = ['calcium', 'chloride', 'chromium', 'copper', 'iodine', 'iron', 'magnesium', 'manganese',
  'molybdenum', 'phosphorus', 'potassium', 'selenium', 'sodium', 'zinc'];

const isNumeric = n => !Number.isNaN(parseFloat(n)) && Number.isFinite(Number(n));

function calculatePercentage(number, total) {
  if (!Number.isFinite(number) || !Number.isFinite(total) || total <= 0) return 0;
  const percent = (number / total) * 100;
  return percent < 1 ? percent : Math.floor(percent);
}

function getValueAndUnit(text) {
  const matches = text.match(/^([\d.]+)(\D+)/);
  return matches ? { value: parseFloat(matches[1]), unit: matches[2] } : { value: 1, unit: 'g' };
}

function findRule(rules, component, claim) {
  return rules.find(item => item.component === component && item.claim === claim) ?? null;
}

function referenceValue(rules, component, claim) {
  const match = findRule(rules, component, claim);
  if (!match) return { value: null, unit: null };
  return match.condition_type === 'amount' ? getValueAndUnit(match.condition) : match.condition;
}

/**
 * @param {string} component nutrient id, or 'energy'
 * @param {number|null} amount per 100 g or 100 mL, in the nutrient's canonical unit
 * @param {{ foodState: 'solid'|'liquid', percentage?: number|null, calories?: number|null, saturatedFat?: number|null }} context
 *   percentage, calories and saturatedFat are also per 100 g or 100 mL.
 * @returns {string|null}
 */
export function faoContentClaim(component, amount, { foodState, percentage = null, calories = null, saturatedFat = null }) {
  if (amount === null || !Number.isFinite(amount)) return null;
  const rules = claims.filter(item => item.food_state === foodState);
  const value = (name, claim) => referenceValue(rules, name, claim);

  if (component === 'energy') {
    if (amount <= value('energy', 'low').value) return 'low';
    if (foodState === 'liquid' && amount <= value('energy', 'free').value) return 'free';
  } else if (component === 'total fat') {
    if (amount <= value('fat', 'low').value) return 'low';
    if (amount <= value('fat', 'free').value) return 'free';
  } else if (component === 'sugar') {
    if (amount <= value('sugars', 'free').value) return 'free';
  } else if (component === 'sodium') {
    const grams = amount / 1000;
    if (grams <= value('sodium', 'free').value) return 'free';
    if (grams <= value('sodium', 'very low').value) return 'very low';
    if (grams <= value('sodium', 'low').value) return 'low';
  } else if (component.startsWith('vitamin') || mineralNames.includes(component)) {
    const reference = findRule(rules, 'vitamins and minerals', 'source')?.reference_values
      ?.find(item => item.nutrient === component);
    if (reference) {
      const share = calculatePercentage(amount, reference.daily_value);
      if (share > value('vitamins and minerals', 'high')) return 'high';
      if (share > value('vitamins and minerals', 'source')) return 'source';
    }
  } else if (component === 'dietary fiber') {
    if (amount > value('dietary fiber', 'high').value) return 'high';
    if (amount > value('dietary fiber', 'source').value) return 'source';
  } else if (component === 'protein') {
    // Percent conditions are plain strings such as '20', unlike the amount conditions.
    if (percentage > Number(value('protein', 'high'))) return 'high';
    if (percentage > Number(value('protein', 'source'))) return 'source';
  } else if (component === 'saturated fat') {
    if (!isNumeric(calories)) return null;
    if (amount <= value('saturated fat', 'free').value) return 'free';
    if (amount <= value('saturated fat', 'low').value && amount * 9 < calories * 0.1) return 'low';
  } else if (component === 'cholesterol') {
    if (!isNumeric(saturatedFat) || !isNumeric(calories)) return null;
    const saturatedFatIsLow = saturatedFat <= value('saturated fat', 'low').value && saturatedFat * 9 < calories * 0.1;
    const grams = amount / 1000; // cholesterol is in mg; the rules are in grams
    if (grams <= value('cholesterol', 'free').value && saturatedFatIsLow) return 'free';
    if (grams <= value('cholesterol', 'low').value) return 'low';
  }
  return null;
}
