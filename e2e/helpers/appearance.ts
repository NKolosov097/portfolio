/** Match the server's year and birthday-relative age to avoid unrelated text hydration mismatches. */
const RUN_DATE = new Date()

/** Preserve January's birthday boundary; otherwise December retains this year's profile age. */
export const WINTER_DATE = new Date(
  RUN_DATE.getFullYear(),
  RUN_DATE.getMonth() === 0 ? 0 : 11,
  RUN_DATE.getMonth() === 0 ? RUN_DATE.getDate() : 15,
  12,
)

/** January belongs to the winter that began the preceding December. */
export const WINTER_OPT_OUT = `original-${
  WINTER_DATE.getFullYear() - (WINTER_DATE.getMonth() === 0 ? 1 : 0)
}`
