import { expect, type Page, test } from '@playwright/test'

import en from '@public/locales/en.json'

import { clickWhenSettled } from './helpers/interaction'
import { WINTER_DATE, WINTER_OPT_OUT } from './helpers/appearance'

import { ETabID } from '@/constants/header.constants'
import { APPEARANCE_COOKIE_KEY, EAppearance } from '@/constants/theme.constants'

declare global {
  interface Window {
    /** Transfer counts retained after their canvas is removed, to detect lifecycle ownership reuse. */
    __sparkleCanvasTransfers: number[]
  }
}

/** Keep the real worker transport while recording every irreversible surface handoff. */
async function trackCanvasOwnership(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    const transfer = HTMLCanvasElement.prototype.transferControlToOffscreen
    const owners = new WeakMap<HTMLCanvasElement, number>()
    window.__sparkleCanvasTransfers = []
    if (typeof transfer !== 'function') return
    /** Reject a repeated handoff before the browser can hide it behind an unrelated renderer error. */
    HTMLCanvasElement.prototype.transferControlToOffscreen = function () {
      let index = owners.get(this)
      if (index === undefined) {
        index = window.__sparkleCanvasTransfers.length
        owners.set(this, index)
        window.__sparkleCanvasTransfers.push(0)
      }
      window.__sparkleCanvasTransfers[index] += 1
      if (window.__sparkleCanvasTransfers[index] !== 1)
        throw new Error('Sparkle canvas transferred more than once.')
      const offscreen = transfer.call(this)
      this.dataset.offscreenTransfers = '1'
      return offscreen
    }
  })
  return errors
}

/** This suite exercises the original sparkle field, which only renders in the original appearance. */
test.beforeEach(async ({ context, page }) => {
  await page.clock.setFixedTime(WINTER_DATE)
  await context.addCookies([
    { name: APPEARANCE_COOKIE_KEY, value: WINTER_OPT_OUT, domain: 'localhost', path: '/' },
  ])
})

test.describe('home sparkle field', () => {
  test('fades the field in behind the hero', async ({ page }) => {
    await page.goto('/')

    const canvas = page.getByTestId('home-sparkle-field')

    await expect(canvas).toBeAttached()

    const field = page.locator('[data-testid="home-sparkle-field"]').locator('..')

    await expect(field).toHaveAttribute('data-ready', 'true')
    await expect(field).toHaveAttribute('data-motion', 'animated')
  })

  test('leaves the headline fully readable', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByTestId('home-sparkle-field')).toBeAttached()
    await expect(page.locator(`section#${ETabID.home} h2`)).toBeVisible()
    await expect(page.locator(`section#${ETabID.home} h3`)).toBeVisible()
  })

  test('holds a still frame when the visitor prefers reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const field = page.locator('[data-testid="home-sparkle-field"]').locator('..')

    await expect(field).toBeAttached()
    await expect(field).toHaveAttribute('data-motion', 'static')
  })

  test('stops animating once the hero is scrolled away', async ({ page }) => {
    await page.goto('/')

    const field = page.locator('[data-testid="home-sparkle-field"]').locator('..')

    await expect(field).toHaveAttribute('data-ready', 'true')

    await clickWhenSettled(page.getByRole('tab', { name: en.headerTabs.resume }))
    await expect(page.locator(`section#${ETabID.resume}`)).toBeInViewport({ timeout: 10_000 })

    await expect(field).toHaveAttribute('data-running', 'false', { timeout: 10_000 })
  })

  test('never blocks the pointer from reaching the hero', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByTestId('home-sparkle-field')).toBeAttached()

    const isTransparentToPointer = await page
      .locator('[data-testid="home-sparkle-field"]')
      .locator('..')
      .evaluate((node) => getComputedStyle(node).pointerEvents === 'none')

    expect(isTransparentToPointer).toBe(true)
  })

  test('preserves real worker canvas ownership through repeated crossfades', async ({ page }) => {
    const errors = await trackCanvasOwnership(page)
    await page.goto('/')
    const isOffscreenSupported = await page.evaluate(
      () => typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function',
    )
    test.skip(
      !isOffscreenSupported,
      'This browser does not support transferring a canvas to a worker.',
    )
    const canvas = page.getByTestId('home-sparkle-field')
    await expect(canvas).toHaveAttribute('data-offscreen-transfers', '1')
    const original = await canvas.locator('..').elementHandle()
    if (!original) throw new Error('Expected the original field container.')
    for (let index = 0; index < 6; index += 1) {
      if (index === 1)
        await original.evaluate((node) => {
          const toggle = document.querySelector('[data-testid="appearance-toggle-switch"]')
          if (!toggle) throw new Error('Expected the appearance toggle before returning.')
          // Observe actual dispatch because actionability waits may outlast outgoing-layer cleanup.
          toggle.addEventListener(
            'click',
            () => node.setAttribute('data-connected-at-return', String(node.isConnected)),
            { capture: true, once: true },
          )
        })
      await page.getByTestId('appearance-toggle-switch').click()
      await expect(canvas.locator('..')).toHaveAttribute(
        'data-preset',
        index % 2 === 0 ? 'snow' : 'sparkles',
      )
      await expect(canvas.locator('..')).toHaveAttribute('data-ready', 'true')
      await expect(canvas).toHaveAttribute('data-offscreen-transfers', '1')
      if (index === 1 && (await original.getAttribute('data-connected-at-return')) === 'true')
        expect(
          await canvas.evaluate((node, initial) => node.parentElement === initial, original),
        ).toBe(true)
    }
    const transfers = await page.evaluate(() => window.__sparkleCanvasTransfers)
    expect(transfers.length).toBeGreaterThanOrEqual(2)
    expect(transfers.every((count) => count === 1)).toBe(true)
    expect(errors).toEqual([])
  })

  test('creates fresh worker and main-thread surfaces for live reduced-motion cycles', async ({
    page,
  }) => {
    const errors = await trackCanvasOwnership(page)
    await page.goto('/')
    const isOffscreenSupported = await page.evaluate(
      () => typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function',
    )
    const canvas = page.getByTestId('home-sparkle-field')
    await expect(canvas.locator('..')).toHaveAttribute('data-ready', 'true')
    if (isOffscreenSupported) await expect(canvas).toHaveAttribute('data-offscreen-transfers', '1')
    else
      expect(
        await canvas.evaluate(
          (node) => node instanceof HTMLCanvasElement && node.getContext('2d') !== null,
        ),
      ).toBe(true)
    for (let index = 0; index < 3; index += 1) {
      const workerCanvas = await canvas.elementHandle()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(canvas.locator('..')).toHaveAttribute('data-motion', 'static')
      await expect(canvas.locator('..')).toHaveAttribute('data-ready', 'true')
      await expect(canvas).not.toHaveAttribute('data-offscreen-transfers')
      expect(
        await canvas.evaluate(
          (node, previous) =>
            node instanceof HTMLCanvasElement &&
            node !== previous &&
            node.getContext('2d') !== null,
          workerCanvas,
        ),
      ).toBe(true)
      const staticCanvas = await canvas.elementHandle()
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect(canvas.locator('..')).toHaveAttribute(
        'data-motion',
        isOffscreenSupported ? 'animated' : 'static',
      )
      await expect(canvas.locator('..')).toHaveAttribute('data-ready', 'true')
      if (isOffscreenSupported)
        await expect(canvas).toHaveAttribute('data-offscreen-transfers', '1')
      else
        expect(
          await canvas.evaluate(
            (node) => node instanceof HTMLCanvasElement && node.getContext('2d') !== null,
          ),
        ).toBe(true)
      expect(await canvas.evaluate((node, previous) => node !== previous, staticCanvas)).toBe(true)
    }
    const transfers = await page.evaluate(() => window.__sparkleCanvasTransfers)
    if (isOffscreenSupported) expect(transfers.length).toBeGreaterThanOrEqual(4)
    else expect(transfers).toEqual([])
    expect(transfers.every((count) => count === 1)).toBe(true)
    expect(errors).toEqual([])
  })

  test('replaces a transferred worker surface before main-thread fallback', async ({ page }) => {
    const errors = await trackCanvasOwnership(page)
    await page.addInitScript(() => {
      const NativeWorker = window.Worker
      /** Exercise the existing worker error path only after the real surface handoff has completed. */
      window.Worker = class extends NativeWorker {
        /** Keep the actual worker handshake and rendering context instead of replacing the transport. */
        constructor(url: string | URL, options?: WorkerOptions) {
          super(url, options)
          this.addEventListener(
            'message',
            (event: MessageEvent<unknown>) => {
              if (
                typeof event.data === 'object' &&
                event.data !== null &&
                Reflect.get(event.data, 'type') === 'ready'
              ) {
                window.setTimeout(
                  () =>
                    this.dispatchEvent(
                      new ErrorEvent('error', {
                        cancelable: true,
                        message: 'Expected test worker failure',
                      }),
                    ),
                  0,
                )
              }
            },
            { once: true },
          )
        }
      }
    })
    await page.goto('/')
    const isOffscreenSupported = await page.evaluate(
      () => typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function',
    )
    test.skip(
      !isOffscreenSupported,
      'This browser does not support transferring a canvas to a worker.',
    )
    const canvas = page.getByTestId('home-sparkle-field')
    await expect
      .poll(() => page.evaluate(() => window.__sparkleCanvasTransfers.length))
      .toBeGreaterThan(0)
    await expect(canvas).toBeAttached()
    await expect(canvas).not.toHaveAttribute('data-offscreen-transfers')
    await expect(canvas.locator('..')).toHaveAttribute('data-ready', 'true')
    expect(
      await canvas.evaluate(
        (node) => node instanceof HTMLCanvasElement && node.getContext('2d') !== null,
      ),
    ).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(canvas.locator('..')).toHaveAttribute('data-motion', 'static')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(canvas.locator('..')).toHaveAttribute('data-motion', 'static')
    await expect(canvas.locator('..')).toHaveAttribute('data-tier', 'static')
    await expect(canvas.locator('..')).toHaveAttribute('data-backend', 'main')
    await expect(canvas.locator('..')).toHaveAttribute('data-running', 'false')
    await expect(canvas.locator('..')).toHaveAttribute('data-ready', 'true')
    expect(
      await canvas.evaluate(
        (node) => node instanceof HTMLCanvasElement && node.getContext('2d') !== null,
      ),
    ).toBe(true)
    expect(
      (await page.evaluate(() => window.__sparkleCanvasTransfers)).every((count) => count === 1),
    ).toBe(true)
    expect(errors).toEqual([])
  })

  test('keeps unsupported-worker snow visible and static while shell input remains usable', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      { name: APPEARANCE_COOKIE_KEY, value: EAppearance.winter, domain: 'localhost', path: '/' },
    ])
    await page.addInitScript(() => {
      Object.defineProperty(window, 'Worker', { configurable: true, value: undefined })
    })
    await page.goto('/')
    const canvas = page.getByTestId('home-sparkle-field')
    const field = canvas.locator('..')
    await expect(field).toHaveAttribute('data-ready', 'true')
    await expect(field).toHaveAttribute('data-backend', 'main')
    await expect(field).toHaveAttribute('data-tier', 'static')
    await expect(field).toHaveAttribute('data-running', 'false')
    expect(
      await canvas.evaluate((node) => {
        if (!(node instanceof HTMLCanvasElement)) return false
        const context2d = node.getContext('2d')
        if (!context2d) return false
        const pixels = context2d.getImageData(0, 0, node.width, node.height).data
        return pixels.some((alpha, index) => index % 4 === 3 && alpha > 0)
      }),
    ).toBe(true)
    await page.getByTestId('appearance-toggle-switch').focus()
    await page.keyboard.press('Space')
    await expect(field).toHaveAttribute('data-preset', 'sparkles')
    await clickWhenSettled(page.getByRole('tab', { name: en.headerTabs.resume }))
    await expect(page.locator(`section#${ETabID.resume}`)).toBeInViewport({ timeout: 10_000 })
  })
})
