// eslint-disable-next-line import/named
import { ThemeContextProps } from '@gravity-ui/uikit'

export const themeProvider: ThemeContextProps = {
  direction: 'ltr',
  theme: 'dark',
  themeValue: 'dark',
}

/** Visitor-facing appearance, independent from Gravity UI's own (always dark) theme. */
export const enum EAppearance {
  original = 'original',
  winter = 'winter',
  /** Archived season: its scene and mascot props stay in the tree but nothing selects it any more. */
  halloween = 'halloween',
}

/** Cookie key used to remember an opt-out for one winter. */
export const APPEARANCE_COOKIE_KEY = 'portfolio-appearance'

/** Identifies winter by its December start year using the visitor's local calendar. */
export function getWinterSeason(date: Date): number | null {
  const month = date.getMonth()
  if (month === 11) return date.getFullYear()
  return month < 2 ? date.getFullYear() - 1 : null
}

/** Only the current winter's scoped opt-out overrides the local calendar. */
export function resolveCalendarAppearance(
  date: Date,
  cookieAppearance?: string | null,
): EAppearance {
  const season = getWinterSeason(date)
  return season !== null && cookieAppearance !== `original-${season}`
    ? EAppearance.winter
    : EAppearance.original
}

/** Runs before body paint; the static source is permitted by the app's existing inline-script CSP. */
export const APPEARANCE_BOOTSTRAP_SCRIPT = `(() => {
  const date = new Date();
  const month = date.getMonth();
  const season = month === 11 ? date.getFullYear() : month < 2 ? date.getFullYear() - 1 : null;
  let optedOut = false;
  try {
    optedOut = document.cookie.split(/;\\s*/).includes('${APPEARANCE_COOKIE_KEY}=original-' + season);
  } catch {}
  document.documentElement.dataset.appearance = season !== null && !optedOut ? 'winter' : 'original';
})();`
