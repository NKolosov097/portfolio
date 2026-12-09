import { type Locator, type Page } from '@playwright/test'

// Return the active profile only after its mobile SVG can participate in layout and animation.
export const revealAside = async (page: Page): Promise<Locator> => {
  const openProfileButton = page.getByTestId('header-open-profile')

  await openProfileButton.waitFor({ state: 'attached' })

  if (await openProfileButton.isVisible()) {
    await openProfileButton.click()

    const drawer = page.getByTestId('aside-drawer')
    await drawer.waitFor({ state: 'visible' })
    return drawer
  }

  return page.getByTestId('aside-sidebar')
}
