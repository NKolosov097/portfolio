import { createContext } from 'react'

import { EAppearance } from '@/constants/theme.constants'
import { voidFunction } from '@/helpers/voidFunction'

export interface IAppearanceContext {
  /** The visitor's currently active appearance. */
  appearance: EAppearance
  /** Whether the local calendar allows the winter appearance switch. */
  isWinterSeason: boolean
  /** Switches appearance and persists the choice; see {@link import('@/providers/Theme.provider').ThemeProvider}. */
  setAppearance: (appearance: EAppearance) => void
}

export const AppearanceContext = createContext<IAppearanceContext>({
  appearance: EAppearance.original,
  isWinterSeason: false,
  // No-op fallback for consumers rendered outside ThemeProvider; keeps setAppearance safe to call.
  setAppearance: voidFunction,
})
