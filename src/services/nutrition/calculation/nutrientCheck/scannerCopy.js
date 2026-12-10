/**
 * Scanner-only wording, layered over the food app's copy.js (kept verbatim).
 * The food app checks curated label data, where a missing value is not on the label. Here a
 * missing value usually means the photo could not be read, so it must not read as "clear".
 * Same banned words as copy.js. DRAFT: needs the same RND sign-off.
 */
export const SCANNER_COPY = Object.freeze({
  noBasis: 'Choose whether the amounts are per serving, per 100 g, or per 100 mL to run this check.',
  noEnergy: 'We couldn’t read the calories, so this can’t be checked.',
  notRead: 'Not read from the label',
  summaryNonePartial: 'No nutrients above the cutoffs among those we could check.',
  nothingChecked: 'We couldn’t read enough of the label to check any nutrient.',
  unchecked: (count, total) => `${count} of ${total} nutrients couldn’t be checked. Compare the values with your photo.`,
});
