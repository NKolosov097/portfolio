import { expect, type Page } from '@playwright/test'

import { test } from './helpers/test'

import { useWinterDate, WINTER_OPT_OUT } from './helpers/appearance'

/** Probe worker WebGL2 independently, so the app's own fallback decision cannot mask a regression. */
function canRenderInWorker(page: Page) {
  return page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        if (typeof HTMLCanvasElement.prototype.transferControlToOffscreen !== 'function') {
          resolve(false)
          return
        }
        const source = `postMessage(typeof OffscreenCanvas !== 'undefined' && new OffscreenCanvas(1, 1).getContext('webgl2') !== null)`
        const worker = new Worker(URL.createObjectURL(new Blob([source])))
        const finish = (isCapable: boolean) => {
          worker.terminate()
          resolve(isCapable)
        }
        worker.onmessage = ({ data }: MessageEvent<boolean>) => finish(data === true)
        worker.onerror = () => finish(false)
      }),
  )
}

test.describe('winter Santa flight', () => {
  // Every Santa scenario needs winter, including preview routes and worker failures.
  test.beforeEach(async ({ page }) => {
    await useWinterDate(page)
  })

  test('previews the actual model and route in one decorative canvas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/santa-preview')
    const host = page.getByTestId('santa-flight')
    if (!(await canRenderInWorker(page))) {
      // Headless Firefox and WebKit on CI runners lack worker WebGL2: verify the documented fallback.
      await expect(host).toHaveAttribute('data-status', 'unavailable')
      await expect(host.locator('canvas')).toHaveCount(0)
      const model = page.getByRole('button', { name: 'Model', exact: true })
      await page.getByRole('button', { name: 'Near', exact: true }).click()
      await model.focus()
      await page.keyboard.press('Enter')
      await expect(model).toHaveAttribute('aria-pressed', 'true')
      expect(errors).toEqual([])
      return
    }
    await expect(host).toHaveAttribute('data-status', 'ready', { timeout: 30_000 })
    await expect(host).toHaveAttribute('data-backend', 'worker')
    await expect(host).toHaveAttribute('data-phase', 'model')
    const original = await host.locator('canvas').elementHandle()
    await expect(host).toHaveAttribute('aria-hidden', 'true')
    await expect(host).toHaveCSS('pointer-events', 'none')
    await page.getByRole('button', { name: 'Distant', exact: true }).click()
    await expect(host).toHaveAttribute('data-phase', 'distant')
    expect(await host.evaluate((node) => node.parentElement === document.body)).toBe(true)
    await expect(host).toHaveCSS('position', 'fixed')
    const viewport = await page.evaluate(() => ({
      // A stable scrollbar gutter can remain included in clientWidth; use the rendered root width.
      width: document.documentElement.getBoundingClientRect().width,
      height: innerHeight,
    }))
    await expect(host.locator('canvas')).toHaveCSS('width', `${viewport.width}px`)
    await expect(host.locator('canvas')).toHaveCSS('height', `${viewport.height}px`)
    const flightBounds = await host.boundingBox()
    expect(flightBounds).toEqual({ x: 0, y: 0, width: viewport.width, height: viewport.height })
    expect(await host.locator('canvas').boundingBox()).toEqual(flightBounds)
    await page.getByRole('button', { name: 'Near', exact: true }).click()
    await expect(host).toHaveAttribute('data-phase', 'near')
    expect(await host.boundingBox()).toEqual(flightBounds)
    expect(
      await host.locator('canvas').evaluate((canvas, previous) => canvas === previous, original),
    ).toBe(true)
    await expect(page.getByRole('heading', { name: 'I’m Nikita Kolosov' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: test.info().outputPath('near.png') })
    await page.getByRole('button', { name: 'Model', exact: true }).click()
    await expect(host).toHaveAttribute('data-phase', 'model')
    expect(await host.evaluate((node) => node.parentElement === document.body)).toBe(false)
    expect(
      await host.locator('canvas').evaluate((canvas, previous) => canvas === previous, original),
    ).toBe(true)
    await expect(page.getByRole('button', { name: 'Model', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.screenshot({ path: test.info().outputPath('model.png') })
    await page.getByRole('button', { name: 'Live', exact: true }).click()
    await expect(host).toHaveAttribute('data-running', 'true')
    expect(await host.boundingBox()).toEqual(flightBounds)
    expect(errors).toEqual([])
  })

  test('never loads WebGL for reduced motion or original appearance', async ({
    page,
    context,
    baseURL,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const rendererPayloads: Promise<string>[] = []
    const modelRequests: string[] = []
    const workers: string[] = []
    page.on('worker', (worker) => workers.push(worker.url()))
    page.on('request', (request) => {
      if (/natural-(deer|santa).*\.glb/i.test(request.url())) modelRequests.push(request.url())
    })
    page.on('response', (response) => {
      if (/santaRenderer|santaModel|three.*\.js/i.test(response.url())) {
        rendererPayloads.push(response.text().catch(() => ''))
      }
    })
    await page.goto('/santa-preview')
    await expect(page.getByRole('button', { name: 'Model', exact: true })).toBeVisible()
    await page.waitForTimeout(800)
    await expect(page.getByTestId('santa-flight').locator('canvas')).toHaveCount(0)
    // Turbopack's eager async-loader metadata contains no renderer or Three implementation.
    const payloads = await Promise.all(rendererPayloads)
    expect(payloads.filter((source) => !source.includes('(ecmascript, async loader)'))).toEqual([])
    if (!baseURL) throw new Error('Expected an application origin.')
    await context.addCookies([
      { name: 'portfolio-appearance', value: WINTER_OPT_OUT, url: baseURL },
    ])
    await page.goto('/')
    await expect(page.getByTestId('santa-flight')).toHaveCount(0)
    expect(modelRequests).toEqual([])
    expect(workers).toEqual([])
  })

  test('puts the body portal above the heading and below usable shell controls, then cleans up', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const host = page.getByTestId('santa-flight')
    await expect(host).toBeAttached()
    // Production admission may deny Santa on a slow browser; shell input must remain available.
    await page.waitForTimeout(3_000)
    expect(await host.evaluate((node) => node.parentElement === document.body)).toBe(true)
    await expect(host).toHaveCSS('position', 'fixed')
    await expect(host).toHaveCSS('z-index', '0')
    await expect(page.getByTestId('appearance-toggle-switch')).toBeEnabled()
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect(host).toHaveCSS('visibility', 'hidden')
    await expect(host).toHaveAttribute('data-running', 'false')
    await page.getByTestId('appearance-toggle-switch').focus()
    await expect(page.getByTestId('appearance-toggle-switch')).toBeFocused()
    await page.evaluate(() => scrollTo(0, 0))
    await expect(host).toHaveCSS('visibility', 'visible')
    await page.getByTestId('appearance-toggle-switch').click()
    await expect(host).toHaveCount(0)
  })
  for (const failure of ['unsupported', 'constructor'] as const) {
    test(`omits Santa without model requests after worker ${failure}`, async ({ page }) => {
      await page.addInitScript((mode) => {
        if (mode === 'unsupported') {
          Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
            value: undefined,
            configurable: true,
          })
        } else {
          Object.defineProperty(window, 'Worker', {
            configurable: true,
            value: class {
              /** Reproduce a browser rejecting an otherwise supported worker constructor. */
              constructor() {
                throw new Error('Worker startup rejected')
              }
            },
          })
        }
      }, failure)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const errors: string[] = []
      const workers: string[] = []
      const models: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('worker', (worker) => workers.push(worker.url()))
      page.on('request', (request) => {
        if (/natural-(deer|santa).*\.glb/i.test(request.url())) models.push(request.url())
      })
      await page.goto('/santa-preview')
      const host = page.getByTestId('santa-flight')
      await expect(host).toHaveAttribute('data-status', 'unavailable')
      await expect(host).toHaveAttribute('data-backend', 'unavailable')
      await expect(host.locator('canvas')).toHaveCount(0)
      await page.getByRole('button', { name: 'Near', exact: true }).click()
      await expect(host.locator('canvas')).toHaveCount(0)
      await page.getByRole('button', { name: 'Model', exact: true }).focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('button', { name: 'Model', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(workers).toEqual([])
      expect(models).toEqual([])
      expect(errors).toEqual([])
    })
  }
})
