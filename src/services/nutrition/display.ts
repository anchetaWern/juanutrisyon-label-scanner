// Display formatting and names matching the food app (helpers/Numbers.js, NutrientFormat.js, Str.js).
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, useGrouping: false })

export function formatNumber(value: number): string {
  const rounded = numberFormat.format(value)
  return rounded === '-0' ? '0' : rounded
}
export const formatPercent = (value: number): string => `${formatNumber(Math.max(0, value))}%`

const displayNames: Record<string, string> = {
  'vitamin a': 'Vitamin A (RAE)', 'vitamin b3': 'Niacin equivalents (B3)',
  'monounsaturated fat': 'MUFA', 'polyunsaturated fat': 'PUFA',
}
export function nutrientDisplayName(name: string): string {
  return displayNames[name] ?? name.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

const highlightNames: Record<string, string> = {
  'total carbohydrates': 'Carbohydrate', 'total fat': 'Total fat', 'saturated fat': 'Saturated fat', 'dietary fiber': 'Fiber',
}
export const highlightName = (name: string): string => highlightNames[name] ?? nutrientDisplayName(name)
