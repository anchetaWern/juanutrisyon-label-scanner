/**
 * All visible Nutrient check copy (English) in one place.
 * DRAFT: every string here awaits RND sign-off (Grace) before launch, per
 * nutrient-flags-migration-spec.md sections 7.4 and 10 (phase 5).
 * Banned words (spec 7.4): warning, babala, unhealthy, bawal, iwasan, and anything telling people
 * what to do about a named brand. A test enforces this on the rendered card.
 */
export const NUTRIENT_CHECK_COPY = Object.freeze({
  title: 'Nutrient check',
  infoLabel: 'How the nutrient check works',
  closeLabel: 'Close',

  summaryHigh: (count, basis) => `High in ${count} ${count === 1 ? 'nutrient' : 'nutrients'} (${basis})`,
  summaryNone: 'No nutrients above the cutoffs, based on the label.',
  noEnergy: 'The label has no calories, so this can\u2019t be checked.',
  zeroEnergy: 'The label says 0 kcal, so the energy-based checks can\u2019t be run.',
  gateFailed: 'The label data has an error, so we haven\u2019t checked it yet.',
  numbersOnly: 'Showing the numbers from the label for now. The check is not shown.',

  basisPer: { g: 'per 100 g', ml: 'per 100 ml', serving: 'per serving' },
  chip: (name) => `High in ${name}`,

  names: { sodium: 'Sodium', sugar: 'Sugar', satFat: 'Saturated fat', fat: 'Total fat', transFat: 'Trans fat' },
  chipNames: { sodium: 'sodium', sugar: 'sugar', satFat: 'saturated fat', fat: 'total fat', transFat: 'trans fat' },

  status: { high: 'High', not_high: 'Not high', not_evaluated: 'Can\u2019t check' },
  reasons: {
    missing_input: 'Not on the label',
    zero_energy: '0 kcal on the label',
    failed_validation: 'Data error',
    missing_energy: 'No calories on the label',
  },
  ratio: (text) => `${text}\u00d7 the cutoff`,
  ratioSpoken: (text) => `${text} times the cutoff`,
  energyUnit: '% of energy',

  sugarBasis: { added_sugars: 'added sugars', total_sugars: 'total sugars' },
  sugarTotalNote: 'Includes natural sugars (for example in milk and fruit), so it may be higher than the sugar actually added.',

  methodLine: 'Based on the PAHO Nutrient Profile Model (2016), which comes from WHO intake goals.',
  unofficialShort: 'Calculated by Juan Nutrisyon from the label. Not an official label.',
  unofficialLine: 'Calculated by Juan Nutrisyon from the nutrition label. This is not an official label and is not endorsed by WHO, PAHO, or any government agency.',
  labelDate: (date) => `Label checked on ${date}`,
  viewPhoto: 'View photo',
  sources: 'View sources',
  report: 'Wrong data? Report it',
  methodVersion: (version) => `Method: ${version}`,
  detailsTitle: 'Breakdown by nutrient',

  explainerTitle: 'About the nutrient check',
  explainer: [
    'The nutrient check compares the food\u2019s sodium, sugar, saturated fat, total fat, and trans fat against cutoffs based on its calories (energy), not on weight alone.',
    'A nutrient is high when it reaches or goes over the cutoff: 1 mg of sodium per kcal, and 10% (sugar), 10% (saturated fat), 30% (total fat), or 1% (trans fat) of energy.',
    'This is for information only, not a personalized advice. Label data can be wrong due to change in formulation.',
  ],

  sourcesTitle: 'Sources',
  sourcesList: [
    { label: 'PAHO Nutrient Profile Model (2016)', note: 'Source of the energy-based cutoffs', url: 'https://paho.org/sites/default/files/9789275118733_eng.pdf' },
    { label: 'WHO: Sodium intake guideline (2012)', url: 'https://www.who.int/publications/i/item/9789241504836' },
    { label: 'WHO: Sugars intake guideline (2015)', url: 'https://www.who.int/publications/i/item/9789241549028' },
    { label: 'WHO: Total fat intake guideline (2023)', url: 'https://www.who.int/publications/i/item/9789240073654' },
    { label: 'WHO: Saturated fat and trans fat intake guideline (2023)', url: 'https://www.who.int/publications/i/item/9789240073630' },
  ],

  reportTitle: 'Wrong data?',
  reportIntro: 'Tell us what looks wrong in this food\u2019s label data. We will take a look.',
  reportLabel: 'What looks wrong?',
  reportSubmit: 'Send',
  reportThanks: 'Thank you! We received your report.',
  reportFailed: 'Could not send. Please try again later.',
});

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
