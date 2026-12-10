// Ported from the food app's helpers/TeaspoonEquivalents.js: grams (mg for sodium) per teaspoon.
const divisors = { sugar: 4, 'added sugar': 4, sodium: 2300, 'saturated fat': 4.5, 'total fat': 4.5 };

export function formatTeaspoonEquivalentShort(nutrient, amount) {
  const divisor = divisors[nutrient];
  if (!divisor || !Number.isFinite(amount) || amount < 0) return null;
  const teaspoons = amount / divisor;
  if (teaspoons <= 0) return '0 tsp';
  if (teaspoons < 0.125) return 'Less than 1/8 tsp';
  return `${Math.round(teaspoons * 4) / 4} tsp`;
}
