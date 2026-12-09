import { expect } from '@playwright/test'

import { test } from './helpers/test'

import { clickWhenSettled } from './helpers/interaction'
import { useWinterDate } from './helpers/appearance'

import { APPEARANCE_COOKIE_KEY, EAppearance } from '@/constants/theme.constants'

interface DrawerEntranceSample {
  slideWithoutFrost: boolean
  panelAtRest: boolean
  opacity: number
  clipStart: string
  clipMiddle: string
  clipEnd: string
  strokeWidth: string
  growthAnimating: boolean
}

test.describe('profile drawer on narrow viewports', () => {
  test('replaces the sidebar and opens and closes on demand', async ({ page }) => {
    await page.goto('/')

    const openProfileButton = page.getByTestId('header-open-profile')

    await openProfileButton.waitFor({ state: 'attached' })

    test.skip(
      !(await openProfileButton.isVisible()),
      'this viewport renders the sidebar, so there is no drawer',
    )

    await expect(page.getByTestId('aside-sidebar')).toBeHidden()
    const drawer = page.getByTestId('aside-drawer')
    // Wait for idle preparation before checking that its hidden portal leaves the page usable.
    await drawer.waitFor({ state: 'attached' })
    await expect(drawer).toBeHidden()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
    await expect(page.locator('body')).not.toHaveCSS('position', 'fixed')
    await openProfileButton.focus()
    await expect(openProfileButton).toBeFocused()

    await openProfileButton.click()

    await expect(drawer).toBeVisible()
    await expect(drawer.getByTestId('aside-ghost')).toBeVisible()

    await clickWhenSettled(drawer.getByTestId('aside-close-profile'))

    await expect(drawer).toBeHidden()
  })

  // Exercise the real seasonal toggle while guarding the decorative layer's input pass-through.
  test('shows winter edge frost with clearance for the close control', async ({
    page,
    context,
    baseURL,
  }) => {
    if (!baseURL) throw new Error('Expected a configured base URL for appearance cookies.')
    await useWinterDate(page)
    await context.addCookies([
      { name: APPEARANCE_COOKIE_KEY, value: EAppearance.winter, url: new URL('/', baseURL).href },
    ])
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')

    const opener = page.getByTestId('header-open-profile')
    await expect(opener).toBeVisible()
    await page.getByTestId('aside-drawer').waitFor({ state: 'attached' })
    // Capture native lifecycle events and seek the fade so slow runners cannot miss its middle frame.
    const entrance = await opener.evaluate(
      // Click only after installing the listener, before the drawer can begin its first transition.
      (button) =>
        new Promise<DrawerEntranceSample>((resolve) => {
          let slideWithoutFrost = false
          let slide: Animation | undefined
          // Observe the real panel transform and retain the browser's opacity interpolation.
          const capture = (event: TransitionEvent) => {
            const element = event.target
            if (!(element instanceof Element)) return
            if (element.matches('.g-drawer__item') && event.propertyName === 'transform') {
              slideWithoutFrost = !element.querySelector('[data-testid="aside-frost-mobile"]')
              // Extend the native slide past the library timer to detect premature frost insertion.
              slide = element.getAnimations()[0]
              if (slide) slide.playbackRate = 0.35
            }
            if (
              !element.matches('[data-testid="aside-frost-mobile"]') ||
              event.propertyName !== 'opacity'
            )
              return
            const reveal = element.getAnimations().filter(
              // Sample only the painted layer's two native entrance properties.
              (animation) =>
                animation instanceof CSSTransition &&
                ['opacity', 'clip-path'].includes(animation.transitionProperty),
            )
            const growth = element.querySelector('[data-testid="aside-frost-growth"]')
            if (reveal.length !== 2 || !growth) return
            const currentTimes = reveal.map((animation) => animation.currentTime)
            for (const animation of reveal) {
              animation.pause()
              animation.currentTime = 0
            }
            const clipStart = getComputedStyle(element).clipPath
            for (const animation of reveal)
              animation.currentTime = Number(animation.effect?.getTiming().duration) / 2
            const opacity = Number(getComputedStyle(element).opacity)
            const clipMiddle = getComputedStyle(element).clipPath
            for (const animation of reveal)
              animation.currentTime = Number(animation.effect?.getTiming().duration)
            const sample: DrawerEntranceSample = {
              slideWithoutFrost,
              panelAtRest: slide?.playState === 'finished',
              opacity,
              clipStart,
              clipMiddle,
              clipEnd: getComputedStyle(element).clipPath,
              strokeWidth: getComputedStyle(growth).strokeWidth,
              growthAnimating: growth.getAnimations().length > 0,
            }
            for (const [index, animation] of reveal.entries()) {
              animation.currentTime = currentTimes[index]
              animation.play()
            }
            resolve(sample)
            document.removeEventListener('transitionrun', capture)
          }
          document.addEventListener('transitionrun', capture)
          if (!(button instanceof HTMLButtonElement))
            throw new Error('Expected the profile button.')
          button.click()
        }),
    )
    expect(entrance.slideWithoutFrost).toBe(true)
    expect(entrance.panelAtRest).toBe(true)
    expect(entrance.opacity).toBeGreaterThan(0)
    expect(entrance.opacity).toBeLessThan(1)
    expect(entrance.clipMiddle).not.toBe('none')
    expect(entrance.clipStart).not.toBe(entrance.clipEnd)
    expect(entrance.clipMiddle).not.toBe(entrance.clipStart)
    expect(entrance.clipMiddle).not.toBe(entrance.clipEnd)
    expect(entrance.strokeWidth).toBe('40px')
    expect(entrance.growthAnimating).toBe(false)

    const drawer = page.getByTestId('aside-drawer')
    const frost = drawer.getByTestId('aside-frost-mobile')
    const artwork = frost.locator('svg')
    const close = drawer.getByTestId('aside-close-profile')
    await expect(frost).toBeVisible()
    await expect(drawer).toHaveCSS('border-radius', '0px')
    await expect(frost.locator('clipPath rect')).toHaveAttribute('rx', '0')
    await expect(frost).toHaveCSS('opacity', '1')
    await expect(frost).toHaveCSS('clip-path', entrance.clipEnd)
    await expect(frost.getByTestId('aside-frost-growth')).toHaveCSS('stroke-width', '40px')
    await expect(frost).toHaveAttribute('aria-hidden', 'true')
    await expect(artwork).toHaveAttribute('focusable', 'false')
    await expect(frost).toHaveCSS('pointer-events', 'none')
    await expect(artwork).toHaveCSS('mask-image', /radial-gradient\(.+24px.+32px\)/)

    // Wait for the drawer entrance before checking which element receives the close-button tap.
    await expect
      .poll(() =>
        close.evaluate((button) => {
          const bounds = button.getBoundingClientRect()
          return button.contains(
            document.elementFromPoint(
              bounds.left + bounds.width / 2,
              bounds.top + bounds.height / 2,
            ),
          )
        }),
      )
      .toBe(true)

    const definitionIds = await page
      .locator('svg defs [id]')
      .evaluateAll((definitions) => definitions.map((definition) => definition.id))
    expect(definitionIds.length).toBeGreaterThan(0)
    expect(new Set(definitionIds).size).toBe(definitionIds.length)

    await clickWhenSettled(close)
    await expect(drawer).toBeHidden()
    await page.getByTestId('appearance-toggle-switch').click()
    await expect(page.locator('html')).toHaveAttribute('data-appearance', EAppearance.original)
    await clickWhenSettled(opener)
    await expect(drawer).toBeVisible()
    await expect(frost).toHaveCSS('opacity', '0')
  })

  // A paused native exit must outlive the library timer without hiding its visible dialog.
  test('keeps a partly dismissed drawer active until its native slide finishes', async ({
    page,
  }) => {
    await useWinterDate(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const opener = page.getByTestId('header-open-profile')
    const drawer = page.getByTestId('aside-drawer')
    const close = drawer.getByTestId('aside-close-profile')
    const frost = drawer.getByTestId('aside-frost-mobile')
    await drawer.waitFor({ state: 'attached' })

    for (const opening of [1, 2]) {
      await test.step(`dismiss opening ${opening}`, async () => {
        await opener.focus()
        await clickWhenSettled(opener)
        await expect(frost).toHaveCSS('opacity', '1')
        // Arm the real exit before clicking so no browser frame can pass before it is held.
        const heldExit = await close.evaluateHandle(
          // Return the actual transition object to resume it after the timeout regression check.
          (button) =>
            new Promise<Animation>((resolve, reject) => {
              const panel = button.closest<HTMLElement>('.g-drawer__item')
              const veil = panel?.closest('.g-drawer')
              if (!panel || !veil || !(button instanceof HTMLElement))
                throw new Error('Expected the close control inside the drawer panel.')
              // Flush and hold the new transform in the class-change microtask before its first paint.
              const observer = new MutationObserver(() => {
                const slide = panel.getAnimations().find(
                  // Ignore any unrelated native effects when finding the dismissal slide.
                  (animation) =>
                    animation instanceof CSSTransition &&
                    animation.transitionProperty === 'transform',
                )
                observer.disconnect()
                if (!slide?.effect) {
                  reject(new Error('Expected a native drawer exit transition.'))
                  return
                }
                slide.pause()
                slide.currentTime = Number(slide.effect.getTiming().duration) / 2
                resolve(slide)
              })
              observer.observe(veil, { attributes: true, attributeFilter: ['class'] })
              button.click()
            }),
        )
        try {
          // Exceed Gravity's fixed 300ms deadline while the browser transition remains paused.
          await page.waitForTimeout(400)
          const dialog = page.getByRole('dialog')
          await expect(dialog).toBeVisible()
          await expect(frost).toBeVisible()
          // FloatingOverlay may freeze the body instead of suppressing overflow on iOS.
          expect(
            await page.locator('body').evaluate((body) => {
              const style = getComputedStyle(body)
              return style.overflow === 'hidden' || style.position === 'fixed'
            }),
          ).toBe(true)
          const middle = await dialog.evaluate((panel) => {
            const bounds = panel.getBoundingClientRect()
            return {
              left: bounds.left,
              right: bounds.right,
              width: bounds.width,
              hit: panel.contains(
                document.elementFromPoint(
                  bounds.right / 2,
                  Math.min(bounds.bottom, innerHeight) / 2,
                ),
              ),
            }
          })
          expect(middle.left).toBeLessThan(0)
          expect(middle.left).toBeGreaterThan(-middle.width)
          expect(middle.right).toBeGreaterThan(0)
          expect(middle.hit).toBe(true)
          await heldExit.evaluate((animation) => animation.play())
        } finally {
          await heldExit.dispose()
        }
        await expect(drawer).toBeHidden()
        await expect(opener).toBeFocused()
      })
    }

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await opener.focus()
    await clickWhenSettled(opener)
    // Reduced motion must leave the visible panel without any native transform transition.
    expect(
      await page.getByRole('dialog').evaluate((panel) =>
        panel.getAnimations().some(
          // Ignore unrelated veil or descendant effects when inspecting the panel itself.
          (animation) =>
            animation instanceof CSSTransition && animation.transitionProperty === 'transform',
        ),
      ),
    ).toBe(false)
    await expect(frost).toHaveCSS('opacity', '1')
    await clickWhenSettled(close)
    await expect(drawer).toBeHidden()
    await expect(opener).toBeFocused()
  })

  for (const width of [390, 834]) {
    // A short viewport exposes the scroll regression without changing the profile content.
    test(`keeps the close button reachable after scrolling at ${width}px`, async ({
      page,
      browserName,
    }) => {
      await page.setViewportSize({ width, height: 480 })
      await page.goto('/')

      const opener = page.getByTestId('header-open-profile')
      await clickWhenSettled(opener)

      const drawer = page.getByTestId('aside-drawer')
      const close = drawer.getByTestId('aside-close-profile')
      const ghost = drawer.getByTestId('aside-ghost-trigger')
      const home = drawer.locator('a[href="/"]')
      const avatar = drawer.getByTestId('aside-avatar-trigger')
      const scrollContent = drawer.locator('[class*="drawerScrollContent"]')
      // Only the macOS and Windows WebKit builds skip links on Tab; Linux WebKit stops on them.
      const isSkippingLinks = browserName === 'webkit' && process.platform !== 'linux'
      const controls = isSkippingLinks ? [ghost, avatar] : [ghost, home, avatar]

      await expect(close).toHaveCount(1)
      await expect(close).toHaveAccessibleName(/^(Close profile|Закрыть профиль)$/)
      // Let the drawer's deferred initial focus finish before checking the tab order.
      await expect(page.getByRole('dialog')).toBeFocused()
      await close.focus()
      await expect(close).toBeFocused()
      for (const control of controls) {
        await page.keyboard.press('Tab')
        await expect(control).toBeFocused()
      }

      // Measure relative to the drawer so its entrance animation cannot skew the offsets.
      const closePosition = () =>
        close.evaluate((button) => {
          const bounds = button.getBoundingClientRect()
          const drawerRoot = button.parentElement
          if (!drawerRoot) throw new Error('Close button must belong to the drawer')
          const drawerBounds = drawerRoot.getBoundingClientRect()

          return {
            top: bounds.top - drawerBounds.top,
            right: drawerBounds.right - bounds.right,
            width: bounds.width,
            height: bounds.height,
            hit: button.contains(
              document.elementFromPoint(
                bounds.left + bounds.width / 2,
                bounds.top + bounds.height / 2,
              ),
            ),
          }
        })

      await expect
        .poll(closePosition)
        .toEqual({ top: 10, right: 10, width: 24, height: 24, hit: true })

      // Scroll the real overflow owner to its end rather than only dispatching a wheel event.
      const scroll = await scrollContent.evaluate((node) => {
        node.scrollTop = node.scrollHeight
        return {
          top: node.scrollTop,
          maximum: node.scrollHeight - node.clientHeight,
        }
      })
      expect(scroll.maximum).toBeGreaterThan(0)
      expect(scroll.top).toBe(scroll.maximum)
      await expect
        .poll(closePosition)
        .toEqual({ top: 10, right: 10, width: 24, height: 24, hit: true })

      for (const control of controls.slice(0, -1).reverse()) {
        await page.keyboard.press('Shift+Tab')
        await expect(control).toBeFocused()
      }
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(drawer).toBeHidden()
      await expect(opener).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(drawer).toBeVisible()
      await expect.poll(() => scrollContent.evaluate((node) => node.scrollTop)).toBe(0)
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
      await expect(opener).toBeFocused()
    })
  }
})
