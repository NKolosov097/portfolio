import { expect, type Locator, type Page } from '@playwright/test'

import { test } from './helpers/test'

import { revealAside } from './helpers/aside'
import { waitForPaint } from './helpers/frames'
import { useWinterDate, WINTER_OPT_OUT } from './helpers/appearance'

import { APPEARANCE_COOKIE_KEY, EAppearance } from '@/constants/theme.constants'

/** Frost accent the winter palette drives, which the snow's baked glow is tinted with. */
const WINTER_BRAND_COLOR = '#8fd3ff'

interface SeasonalTransitionCase {
  selector: string
  pseudo: string
  property: string
  configured: string
  hover?: boolean
  aside?: boolean
}

interface SeasonalTransitionGroup {
  name: string
  needsActionFixture: boolean
  cases: readonly SeasonalTransitionCase[]
}

/** Check the snow raster reaches past its section without creating sideways scrolling. */
async function expectSnowOverflow(canvas: Locator) {
  await expect(async () => {
    const geometry = await canvas.evaluate((node) => {
      const field = node.parentElement
      const section = field?.parentElement
      if (!field || !section) throw new Error('Expected the snow field and its section.')
      const bounds = node.getBoundingClientRect()
      const sectionBounds = section.getBoundingClientRect()
      const root = document.documentElement
      const fieldStyle = getComputedStyle(field)
      const veilStyle = getComputedStyle(field, '::after')
      return {
        left: bounds.left,
        right: bounds.right,
        top: bounds.top,
        bottom: bounds.bottom,
        fadeHeader: Number.parseFloat(fieldStyle.getPropertyValue('--snow-header-bottom')),
        veilPosition: veilStyle.position,
        veilTop: Number.parseFloat(veilStyle.top),
        veilHeight: Number.parseFloat(veilStyle.height),
        canvasHeight: bounds.height,
        clipPath: fieldStyle.clipPath,
        headerBottom: document.getElementById('page-header')?.getBoundingClientRect().bottom ?? 0,
        sectionTop: sectionBounds.top,
        sectionBottom: sectionBounds.bottom,
        viewportWidth: root.clientWidth,
        scrollWidth: root.scrollWidth,
        pointerEvents: getComputedStyle(field).pointerEvents,
        mask: getComputedStyle(node).maskImage,
      }
    })

    expect(geometry.left).toBeCloseTo(0, 0)
    expect(geometry.right).toBeCloseTo(geometry.viewportWidth, 0)
    expect(geometry.top).toBeLessThan(geometry.sectionTop)
    expect(geometry.bottom).toBeGreaterThan(geometry.sectionBottom)
    expect(geometry.fadeHeader).toBeCloseTo(geometry.headerBottom, 0)
    expect(geometry.veilPosition).toBe('fixed')
    expect(geometry.veilTop).toBe(0)
    expect(geometry.veilHeight).toBeCloseTo(geometry.headerBottom + geometry.canvasHeight * 0.18, 0)
    expect(geometry.clipPath).toBe('inset(0px)')
    expect(geometry.mask.match(/linear-gradient/g)).toHaveLength(1)
    expect(geometry.mask).toContain('82%')
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.viewportWidth)
    expect(geometry.pointerEvents).toBe('none')
  }).toPass()
}

/** Seek the real winter tracks while holding unrelated idle motion at its initial pose. */
async function seekWinterPose(ghost: Locator, progress: number) {
  await ghost.evaluate((node, fraction) => {
    // Finish a mobile drawer entrance before comparing geometry across sampled poses.
    for (const animation of document.getAnimations()) {
      const effect = animation.effect as KeyframeEffect | null
      if (
        animation.playState === 'running' &&
        effect?.getTiming().iterations !== Infinity &&
        effect?.target instanceof Element &&
        effect.target.contains(node)
      ) {
        animation.finish()
      }
    }
    const winterTracks = [
      ...node.querySelectorAll(
        '[data-testid="aside-ghost-winter-hat"], [data-testid="aside-ghost-winter-hand"], [data-testid="aside-ghost-winter-clip"], [data-testid="aside-ghost-winter-hand-reveal"]',
      ),
    ].flatMap((part) => part.getAnimations())
    if (winterTracks.length !== 4) throw new Error('Expected all four winter animation tracks.')
    for (const animation of node.getAnimations({ subtree: true })) {
      // Preserve finite seasonal tracks at their stowed endpoint while sampling winter motion.
      if (animation.effect?.getTiming().iterations !== Infinity) continue
      animation.pause()
      // Cycle-relative poses compensate for CSS delay; global-clock checks deliberately do not.
      const delay = animation.effect.getTiming().delay ?? 0
      animation.currentTime = winterTracks.includes(animation) ? fraction * 12000 + delay : 0
    }
  }, progress)
}

/** Hold only the finite hat gesture; body motion remains independently inspectable. */
async function seekWinterGesture(ghost: Locator, progress: number) {
  await ghost.evaluate((node, fraction) => {
    const tracks = node
      .getAnimations({ subtree: true })
      .filter((animation) => animation.id.startsWith('winter-gesture-'))
    if (tracks.length !== 6) throw new Error('Expected six owned winter gesture tracks.')
    for (const animation of tracks) {
      animation.pause()
      animation.currentTime = fraction * 1_200
    }
  }, progress)
}

/** Use the same user control without moving the mobile drawer during geometric samples. */
async function toggleAppearance(page: Page) {
  await page.getByTestId('appearance-toggle-switch').evaluate((node) => {
    if (!(node instanceof HTMLElement)) throw new Error('Expected the appearance control.')
    node.click()
  })
}

/** Toggle and hold the started gesture, which a slow engine could finish before the next check. */
async function toggleAndHoldGesture(ghost: Locator) {
  await expect(ghost.page().getByTestId('appearance-toggle-switch')).toBeVisible()
  await expect(ghost).toHaveAttribute(
    'data-winter-state',
    /^(wearing|stowed|taking-off|putting-on)$/,
  )
  await ghost.evaluate(
    // Mutation delivery follows the gesture start before the browser advances another frame.
    (node) =>
      new Promise<void>((resolve, reject) => {
        const toggle = document.querySelector<HTMLElement>(
          '[data-testid="appearance-toggle-switch"]',
        )
        if (!toggle) throw new Error('Expected the appearance control.')
        const expectedState =
          document.documentElement.dataset.appearance === 'winter' ? 'taking-off' : 'putting-on'
        // Hold only this ghost once its controller publishes the requested intermediate state.
        const observer = new MutationObserver(() => {
          observer.disconnect()
          const state = node.getAttribute('data-winter-state')
          if (state !== expectedState) {
            reject(new Error(`Expected winter gesture ${expectedState}, received ${state}.`))
            return
          }
          const tracks = node
            .getAnimations({ subtree: true })
            .filter((animation) => animation.id.startsWith('winter-gesture-'))
          if (tracks.length !== 6) {
            reject(new Error('Expected six owned winter gesture tracks.'))
            return
          }
          for (const animation of tracks) animation.pause()
          resolve()
        })
        observer.observe(node, { attributes: true, attributeFilter: ['data-winter-state'] })
        toggle.click()
      }),
  )
}

/** Read the fixed body layers and preserve an ID on the actual animation objects across toggles. */
async function idleSnapshot(ghost: Locator, isFrozen = false) {
  return ghost.evaluate(async (node, freeze) => {
    const idle = node
      .getAnimations({ subtree: true })
      .filter(
        (animation): animation is CSSAnimation =>
          animation instanceof CSSAnimation &&
          /winter-(bob|sway|breathe)/.test(animation.animationName),
      )
    await Promise.all(idle.map((animation) => animation.ready))
    for (const [index, animation] of idle.entries()) {
      animation.id ||= `winter-idle-check-${index}`
      if (freeze) {
        animation.pause()
        // Rejoining inside the earlier fall window must postpone the accessory correction.
        animation.currentTime = 6_500
      }
    }
    const outline = node.querySelector<SVGPathElement>('[data-testid="aside-ghost-outline"]')
    const matrix = outline?.getCTM()
    if (!matrix) throw new Error('Expected the body matrix.')
    return {
      tracks: idle.map((animation) => ({ id: animation.id, startTime: animation.startTime })),
      matrix: [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f],
    }
  }, isFrozen)
}

/** The whole rear hat, including its pompom, must fit within the filled occluding silhouette. */
async function expectHiddenRearHat(ghost: Locator) {
  const isContained = await ghost.evaluate((node) => {
    const hat = node.querySelector<SVGGElement>('[data-testid="aside-ghost-winter-hat"]')
    const silhouette = node.querySelector<SVGPathElement>(
      '[data-testid="aside-ghost-winter-depth"] path',
    )
    const outline = node.querySelector<SVGPathElement>('[data-testid="aside-ghost-outline"]')
    const hatMatrix = hat?.getScreenCTM()
    const bodyMatrix = outline?.getScreenCTM()
    if (!hat || !silhouette || !hatMatrix || !bodyMatrix)
      throw new Error('Expected the rear occlusion geometry.')
    const { x, y, width, height } = hat.getBBox()
    return [
      new DOMPoint(x, y),
      new DOMPoint(x + width, y),
      new DOMPoint(x, y + height),
      new DOMPoint(x + width, y + height),
    ].every((corner) =>
      silhouette.isPointInFill(
        corner.matrixTransform(hatMatrix).matrixTransform(bodyMatrix.inverse()),
      ),
    )
  })
  expect(isContained).toBe(true)
  await expect(ghost.getByTestId('aside-ghost-winter-depth')).toHaveCSS('opacity', '1')
}

/** Retrieval may leave the silhouette only at the lower right before rising outside the body. */
async function expectLowerRightRearLeg(ghost: Locator) {
  const exposed = await ghost.evaluate((node) => {
    const hat = node.querySelector<SVGGElement>('[data-testid="aside-ghost-winter-hat"]')
    const silhouette = node.querySelector<SVGPathElement>(
      '[data-testid="aside-ghost-winter-depth"] path',
    )
    const outline = node.querySelector<SVGPathElement>('[data-testid="aside-ghost-outline"]')
    const hatMatrix = hat?.getScreenCTM()
    const bodyMatrix = outline?.getScreenCTM()
    if (!hat || !silhouette || !hatMatrix || !bodyMatrix)
      throw new Error('Expected the rear travel geometry.')
    const { x, y, width, height } = hat.getBBox()
    return [0, 0.25, 0.5, 0.75, 1]
      .flatMap((horizontal) =>
        [0, 0.25, 0.5, 0.75, 1].map((vertical) =>
          new DOMPoint(x + width * horizontal, y + height * vertical)
            .matrixTransform(hatMatrix)
            .matrixTransform(bodyMatrix.inverse()),
        ),
      )
      .filter((point) => !silhouette.isPointInFill(point))
      .map(({ x: pointX, y: pointY }) => ({ x: pointX, y: pointY }))
  })
  for (const { x, y } of exposed) {
    expect(x).toBeGreaterThan(13.5)
    expect(y).toBeGreaterThan(5.3)
  }
}

/** Read visible geometry in the ghost frame so drawer movement cannot separate sampled poses. */
async function winterGeometry(ghost: Locator) {
  return ghost.evaluate((node) => {
    if (!(node instanceof SVGSVGElement)) throw new Error('Expected the ghost SVG.')
    const outline = node.querySelector<SVGPathElement>('[data-testid="aside-ghost-outline"]')
    const clip = node.querySelector<SVGRectElement>('[data-testid="aside-ghost-winter-clip"]')
    const brim = node.querySelector<SVGRectElement>('[data-testid="aside-ghost-winter-brim"]')
    const hand = node.querySelector<SVGGElement>('[data-testid="aside-ghost-winter-hand"]')
    const reveal = node.querySelector<SVGRectElement>(
      '[data-testid="aside-ghost-winter-hand-reveal"]',
    )
    const outlineMatrix = outline?.getScreenCTM()
    const brimMatrix = brim?.getScreenCTM()
    const handMatrix = hand?.getScreenCTM()
    const clipMatrix = clip?.getScreenCTM()
    const svgMatrix = node.getScreenCTM()
    if (
      !clip ||
      !outlineMatrix ||
      !brim ||
      !brimMatrix ||
      !hand ||
      !handMatrix ||
      !reveal ||
      !clipMatrix ||
      !svgMatrix
    )
      throw new Error('Expected the complete winter artwork.')
    const screenToSvg = svgMatrix.inverse()
    const handOrigin = new DOMPoint(14.1, 10).matrixTransform(handMatrix)
    const bodyOrigin = handOrigin.matrixTransform(outlineMatrix.inverse())
    const finger = new DOMPoint(14.1, 9)
      .matrixTransform(handMatrix)
      .matrixTransform(outlineMatrix.inverse())
    const contact = handOrigin.matrixTransform(brimMatrix.inverse())
    return {
      // Compare both ends through their own matrices; Firefox inflates rotated bounding boxes.
      edges: [1.5, 14.5].map((x) => {
        const clipped = new DOMPoint(x, clip.y.baseVal.value)
          .matrixTransform(clipMatrix)
          .matrixTransform(screenToSvg)
          .matrixTransform(outlineMatrix)
          .matrixTransform(screenToSvg)
        const padded = new DOMPoint(
          x,
          brim.y.baseVal.value + brim.height.baseVal.value,
        ).matrixTransform(brimMatrix)
        const local = padded.matrixTransform(outlineMatrix.inverse())
        const svgBrim = padded.matrixTransform(screenToSvg)
        return {
          clip: { x: clipped.x, y: clipped.y },
          brim: { x: svgBrim.x, y: svgBrim.y },
          bodyLocal: { x: local.x, y: local.y },
        }
      }),
      hand: {
        x: bodyOrigin.x,
        y: bodyOrigin.y,
        fingerY: finger.y - bodyOrigin.y,
        opacity: Number(getComputedStyle(hand).opacity),
      },
      contact: { x: contact.x, y: contact.y },
      revealX: new DOMMatrix(getComputedStyle(reveal).transform).e,
      eyes: [...node.querySelectorAll<SVGCircleElement>('circle')]
        .filter((part) => part.getAttribute('r') === '0.7')
        .map((part) => {
          const matrix = part.getScreenCTM()
          if (!matrix) throw new Error('Expected an eye matrix.')
          const eye = new DOMPoint(part.cx.baseVal.value, part.cy.baseVal.value)
            .matrixTransform(matrix)
            .matrixTransform(brimMatrix.inverse())
          return { x: eye.x, y: eye.y }
        }),
    }
  })
}

/** Check that the moving crown clip follows the whole tilted brim edge. */
function expectAlignedWinterClip(pose: Awaited<ReturnType<typeof winterGeometry>>) {
  for (const edge of pose.edges) {
    expect(edge.clip.x).toBeCloseTo(edge.brim.x, 4)
    expect(edge.clip.y).toBeCloseTo(edge.brim.y, 4)
  }
}

/** Matrix serialization rounds captured CSS values, so compare the displayed points at SVG precision. */
function expectSameWinterPose(
  actual: Awaited<ReturnType<typeof winterGeometry>>,
  expected: Awaited<ReturnType<typeof winterGeometry>>,
) {
  /** Flatten only measured coordinates, retaining opacity as an exact visibility assertion. */
  const coordinates = (pose: Awaited<ReturnType<typeof winterGeometry>>) => [
    ...pose.edges.flatMap(({ clip, brim, bodyLocal }) => [
      clip.x,
      clip.y,
      brim.x,
      brim.y,
      bodyLocal.x,
      bodyLocal.y,
    ]),
    pose.hand.x,
    pose.hand.y,
    pose.hand.fingerY,
    pose.contact.x,
    pose.contact.y,
    pose.revealX,
    ...pose.eyes.flatMap(({ x, y }) => [x, y]),
  ]
  const expectedCoordinates = coordinates(expected)
  for (const [index, coordinate] of coordinates(actual).entries())
    expect(coordinate).toBeCloseTo(expectedCoordinates[index], 4)
  expect(actual.hand.opacity).toBe(expected.hand.opacity)
}

/** Sample the shared winter epoch without compensating for each track's CSS delay. */
async function winterClockPose(ghost: Locator, globalTime: number) {
  await seekWinterPose(ghost, 0)
  return ghost.evaluate((node, time) => {
    for (const animation of node.getAnimations({ subtree: true })) {
      if (
        animation instanceof CSSAnimation &&
        /winter-(bob|breathe|sway|hat-slip|hand-lift|hand-reveal)/.test(animation.animationName)
      ) {
        animation.currentTime = time
      }
    }
    const outline = node.querySelector<SVGPathElement>('[data-testid="aside-ghost-outline"]')
    const hat = node.querySelector<SVGGElement>('[data-testid="aside-ghost-winter-hat"]')
    const outlineMatrix = outline?.getScreenCTM()
    const hatMatrix = hat?.getScreenCTM()
    if (!outlineMatrix || !hatMatrix) throw new Error('Expected winter clock geometry.')
    const center = new DOMPoint(8, 8).matrixTransform(outlineMatrix)
    const relativeHat = outlineMatrix.inverse().multiply(hatMatrix)
    const pivot = new DOMPoint(8, 4.55).matrixTransform(relativeHat)
    return {
      center: { x: center.x, y: center.y },
      hat: { angle: Math.atan2(relativeHat.b, relativeHat.a), y: pivot.y },
    }
  }, globalTime)
}

/** Verify alternate hat slips finish at the lower-right stop after falling during descent. */
async function expectWinterClock(ghost: Locator) {
  const startTimes = await ghost.evaluate(async (node) => {
    const owned = node
      .getAnimations({ subtree: true })
      .filter(
        (animation): animation is CSSAnimation =>
          animation instanceof CSSAnimation &&
          /winter-(bob|breathe|sway|hat-slip|hand-lift|hand-reveal)/.test(animation.animationName),
      )
    if (owned.length === 0) throw new Error('Expected a running winter animation cohort.')
    await Promise.all(owned.map((animation) => animation.ready))
    return owned.map((animation) => {
      if (animation.playState !== 'running' || typeof animation.startTime !== 'number') {
        throw new Error('Expected each winter track to share a running numeric epoch.')
      }
      return animation.startTime
    })
  })
  expect(Math.max(...startTimes) - Math.min(...startTimes)).toBeLessThan(1)
  const left = await winterClockPose(ghost, 4500)
  for (const [index, time] of [1500, 7500, 13500, 19500].entries()) {
    const before = await winterClockPose(ghost, time - 100)
    const turn = await winterClockPose(ghost, time)
    const after = await winterClockPose(ghost, time + 100)
    expect(turn.center.x).toBeGreaterThan(left.center.x)
    expect(turn.center.y).toBeGreaterThan(before.center.y)
    expect(turn.center.y).toBeGreaterThan(after.center.y)
    if (index % 2 === 1) {
      const fallStart = await winterClockPose(ghost, time - 1_320)
      const fallMid = await winterClockPose(ghost, time - 660)
      expect(fallStart.hat.angle).toBeCloseTo(0, 5)
      expect(fallMid.center.y).toBeGreaterThan(fallStart.center.y)
      expect(before.center.y).toBeGreaterThan(fallMid.center.y)
      expect(fallMid.hat.angle).toBeGreaterThan(fallStart.hat.angle)
      expect(before.hat.angle).toBeGreaterThan(fallMid.hat.angle)
      expect(turn.hat.angle).toBeGreaterThan(before.hat.angle)
      expect(fallMid.hat.y).toBeGreaterThan(fallStart.hat.y)
      expect(before.hat.y).toBeGreaterThan(fallMid.hat.y)
      expect(turn.hat.y).toBeGreaterThan(before.hat.y)
      expect(turn.hat.angle).toBeCloseTo((14 * Math.PI) / 180, 5)
      expect(turn.hat.y).toBeCloseTo(5.75, 4)
      expect(after.hat.angle).toBeCloseTo(turn.hat.angle, 5)
      expect(after.hat.y).toBeCloseTo(turn.hat.y, 4)
    } else {
      expect(turn.hat.angle).toBeCloseTo(0, 5)
      expect(before.hat.angle).toBeCloseTo(0, 5)
      expect(after.hat.angle).toBeCloseTo(0, 5)
      expect(after.hat.y).toBeCloseTo(turn.hat.y, 4)
    }
  }
}

test.describe('winter appearance', () => {
  // Start in winter while Date and seasonal animation frames advance natively.
  test.beforeEach(async ({ page }) => {
    await useWinterDate(page)
  })

  test('interpolates seasonal text for 300ms in both directions', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await expect(page.getByTestId('appearance-toggle-switch')).toHaveAttribute(
      'aria-checked',
      'true',
    )
    const heading = page.locator('#home h2')
    await heading.scrollIntoViewIfNeeded()
    await waitForPaint(page)
    const winterColor = await heading.evaluate((node) => getComputedStyle(node).color)
    let originalColor = ''

    for (const appearance of [EAppearance.original, EAppearance.winter]) {
      const sample = await heading.evaluate(async (node) => {
        // Flush the old color and capture the new transition in one browser task.
        getComputedStyle(node).getPropertyValue('color')
        const toggle = document.querySelector<HTMLElement>(
          '[data-testid="appearance-toggle-switch"]',
        )
        if (!toggle) throw new Error('Expected the appearance control.')
        toggle.click()
        getComputedStyle(node).getPropertyValue('color')
        const ownerTimings = [
          ...document.querySelectorAll('.g-link, .g-button, #download-cv, .section-header'),
        ]
          .filter((owner) => owner.getClientRects().length > 0)
          .map((owner) => {
            const style = getComputedStyle(owner)
            const properties = style.transitionProperty
              .split(',')
              .map((property) => property.trim())
            const durations = style.transitionDuration.split(',').map((duration) => duration.trim())
            return durations[properties.indexOf('color') % durations.length]
          })
        const transition = node
          .getAnimations()
          .find(
            (animation): animation is CSSTransition =>
              animation instanceof CSSTransition && animation.transitionProperty === 'color',
          )
        if (!transition?.effect) throw new Error('Expected the seasonal color transition.')
        transition.pause()
        await transition.ready
        const duration = transition.effect.getTiming().duration
        transition.currentTime = 0
        const start = getComputedStyle(node).color
        transition.currentTime = 150
        const middle = getComputedStyle(node).color
        const descendants = [...node.querySelectorAll(':scope > span, :scope > span > span')].map(
          (child) => getComputedStyle(child).color,
        )
        transition.currentTime = 300
        const end = getComputedStyle(node).color
        transition.finish()
        return { duration, start, middle, descendants, end, ownerTimings }
      })
      await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance)
      expect(sample.ownerTimings.length).toBeGreaterThan(0)
      expect(sample.ownerTimings.every((duration) => duration === '0.3s')).toBe(true)
      expect(Number(sample.duration)).toBeCloseTo(300, 0)
      expect(sample.middle).not.toBe(sample.start)
      expect(sample.middle).not.toBe(sample.end)
      expect(sample.descendants.length).toBeGreaterThan(0)
      expect(sample.descendants.every((color) => color === sample.middle)).toBe(true)
      if (appearance === EAppearance.original) {
        expect(sample.start).toBe(winterColor)
        originalColor = sample.end
      } else {
        expect(sample.start).toBe(originalColor)
        expect(sample.end).toBe(winterColor)
      }
      await expect(heading).toHaveCSS('color', sample.end)
      await waitForPaint(page)
    }
  })

  test('settles seasonal text immediately with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.getByTestId('appearance-toggle-switch')).toHaveAttribute(
      'aria-checked',
      'true',
    )
    const heading = page.locator('#home h2')
    const winterColor = await heading.evaluate((node) => getComputedStyle(node).color)
    let previousColor = winterColor

    for (const appearance of [EAppearance.original, EAppearance.winter]) {
      await toggleAppearance(page)
      await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance)
      await waitForPaint(page)
      const sample = await heading.evaluate((node) => ({
        duration: getComputedStyle(node).transitionDuration,
        color: getComputedStyle(node).color,
        runningColors: document
          .getAnimations()
          .filter(
            (animation) =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === 'color' &&
              animation.playState === 'running' &&
              Number(animation.effect?.getTiming().duration) > 1,
          ).length,
      }))
      expect(sample.duration).toBe('0s')
      expect(sample.runningColors).toBe(0)
      expect(sample.color).not.toBe(previousColor)
      if (appearance === EAppearance.winter) expect(sample.color).toBe(winterColor)
      previousColor = sample.color
    }
  })

  for (const reducedMotion of [false, true]) {
    test(`transitions seasonal card backgrounds${reducedMotion ? ' immediately with reduced motion' : ' over 300ms in both directions'}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' })
      await page.goto('/')
      await expect(page.getByTestId('appearance-toggle-switch')).toHaveAttribute(
        'aria-checked',
        'true',
      )
      await page.evaluate(() => {
        const fixture = document.createElement('div')
        fixture.id = 'seasonal-background-fixture'
        fixture.className = 'g-popup__content'
        fixture.textContent = 'Seasonal popup background'
        document.body.append(fixture)
      })

      for (const selector of [
        '#aboutMe li[data-key]',
        '#resume li[data-key][class*="favoriteToolItem"]',
        '#seasonal-background-fixture',
      ]) {
        const owner = page.locator(selector).first()
        await owner.scrollIntoViewIfNeeded()
        await waitForPaint(page)

        for (const appearance of [EAppearance.original, EAppearance.winter]) {
          const sample = await owner.evaluate(async (node, reduce) => {
            // Identify the owner's native background transition before and after toggling.
            const isBackgroundTransition = (animation: Animation): animation is CSSTransition =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === 'background-color'
            const toggle = document.querySelector<HTMLElement>(
              '[data-testid="appearance-toggle-switch"]',
            )
            if (!toggle) throw new Error('Expected the appearance control.')
            // A previous owner's toggle may still be transitioning this owner's background.
            await Promise.all(
              node
                .getAnimations()
                .filter(isBackgroundTransition)
                .filter((animation) => animation.playState === 'running')
                .map((animation) => animation.finished),
            )
            const before = getComputedStyle(node).backgroundColor
            toggle.click()
            getComputedStyle(node).getPropertyValue('background-color')
            const track = node.getAnimations().find(isBackgroundTransition)
            if (!reduce && !track) {
              const style = getComputedStyle(node)
              throw new Error(
                `Expected seasonal background transition: owner=${node.className}, start=${before}, current=${style.backgroundColor}, transition=${style.transition}, appearance=${document.documentElement.dataset.appearance}`,
              )
            }
            track?.pause()
            await track?.ready
            const timing = track?.effect?.getTiming()
            if (track) track.currentTime = 0
            const start = reduce ? before : getComputedStyle(node).backgroundColor
            if (track) track.currentTime = 150
            const middle = getComputedStyle(node).backgroundColor
            if (track) track.currentTime = 300
            const style = getComputedStyle(node)
            const end = style.backgroundColor
            const properties = style.transitionProperty
              .split(',')
              .map((property) => property.trim())
            const durations = style.transitionDuration.split(',').map((duration) => duration.trim())
            const hoverDurations = properties.flatMap((property, offset) =>
              ['transform', 'box-shadow'].includes(property)
                ? [durations[offset % durations.length]]
                : [],
            )
            track?.finish()
            return {
              start,
              middle,
              end,
              duration: timing?.duration,
              easing: timing?.easing,
              durations,
              backgroundDuration:
                durations[properties.indexOf('background-color') % durations.length],
              hoverDurations,
            }
          }, reducedMotion)
          await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance)
          expect(sample.end).toBe(
            appearance === EAppearance.original
              ? 'rgba(32, 32, 32, 0.4)'
              : 'rgba(28, 46, 70, 0.45)',
          )
          expect(sample.end).not.toBe(sample.start)
          if (reducedMotion) {
            expect(sample.durations.every((duration) => duration === '0s')).toBe(true)
            expect(sample.middle).toBe(sample.end)
          } else {
            expect(sample.backgroundDuration).toBe('0.3s')
            expect(Number(sample.duration)).toBeCloseTo(300, 0)
            expect(sample.easing).toBe('ease-in-out')
            expect(sample.middle).not.toBe(sample.start)
            expect(sample.middle).not.toBe(sample.end)
            if (selector !== '#seasonal-background-fixture')
              expect(sample.hoverDurations).toEqual(['0.4s', '0.4s'])
          }
          await expect(owner).toHaveCSS('background-color', sample.end)
          await waitForPaint(page)
        }
      }
    })
  }

  const seasonalTransitionGroups: readonly SeasonalTransitionGroup[] = [
    {
      name: 'controls and button surfaces',
      needsActionFixture: true,
      cases: [
        {
          selector: '[data-testid="appearance-toggle-switch"] [class*="track"]',
          pseudo: '',
          property: 'border-top-color',
          configured: 'border-color',
        },
        {
          selector: '[data-testid="appearance-toggle-switch"] [class*="track"]',
          pseudo: '',
          property: 'box-shadow',
          configured: 'box-shadow',
        },
        {
          selector: '[data-testid="appearance-toggle-switch"] [class*="thumb"]',
          pseudo: '',
          property: 'color',
          configured: 'color',
        },
        {
          selector: '#contact button[type="submit"]',
          pseudo: '::before',
          property: 'border-top-color',
          configured: 'border-color',
        },
        {
          selector: '#seasonal-action-fixture',
          pseudo: '::before',
          property: 'background-color',
          configured: 'background-color',
        },
        {
          selector: '#download-cv',
          pseudo: '',
          property: 'background-color',
          configured: 'background-color',
          hover: true,
        },
        {
          selector: '#download-cv',
          pseudo: '',
          property: 'border-top-color',
          configured: 'border-color',
          hover: true,
        },
      ],
    },
    {
      name: 'decorative shadows and gradient accents',
      needsActionFixture: false,
      cases: [
        {
          selector: '[data-testid="doom-screen"]',
          pseudo: '',
          property: 'box-shadow',
          configured: 'box-shadow',
        },
        {
          selector: '[data-testid="doom-play-button"]',
          pseudo: '',
          property: '--appearance-accent',
          configured: '--appearance-accent',
        },
        {
          selector: '[data-testid="home-sparkle"]',
          pseudo: '',
          property: 'filter',
          configured: 'filter',
        },
        {
          selector: '#aboutMe li[data-key]',
          pseudo: '::before',
          property: '--appearance-accent',
          configured: '--appearance-accent',
          hover: true,
        },
        {
          selector: '#resume li[data-key][class*="favoriteToolItem"]',
          pseudo: '::before',
          property: '--appearance-accent',
          configured: '--appearance-accent',
          hover: true,
        },
        {
          selector: 'nav > ul > li',
          pseudo: '::before',
          property: '--appearance-accent',
          configured: '--appearance-accent',
          aside: true,
        },
        {
          selector: '[data-testid="aside-avatar-trigger"] [class*="avatar"]',
          pseudo: '',
          property: 'box-shadow',
          configured: 'box-shadow',
          aside: true,
        },
      ],
    },
  ]

  for (const group of seasonalTransitionGroups) {
    for (const reducedMotion of [false, true]) {
      test(`transitions seasonal button surfaces and shadows: ${group.name}${reducedMotion ? ' with reduced motion' : ' in both directions'}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' })
        await page.goto('/')
        await expect(page.getByTestId('appearance-toggle-switch')).toHaveAttribute(
          'aria-checked',
          'true',
        )
        if (group.needsActionFixture) {
          await expect(page.locator('#contact button[type="submit"]')).toBeEnabled()
          await page.evaluate(() => {
            const action = document.createElement('button')
            action.id = 'seasonal-action-fixture'
            action.className = 'g-button g-button_view_action g-button_size_l'
            action.textContent = 'Seasonal action surface'
            document.body.append(action)
          })
        }
        let asideScope: Locator | undefined
        for (const target of group.cases) {
          if (target.aside && !asideScope) asideScope = await revealAside(page)
          const scope = target.aside && asideScope ? asideScope : page.locator('body')
          const owner = scope.locator(target.selector).first()
          // Native scrolling keeps rotating decorations measurable without waiting for stable geometry.
          await owner.evaluate((node) =>
            node.scrollIntoView({ block: 'center', inline: 'nearest' }),
          )
          await expect(owner).toBeVisible()
          if (target.hover) {
            await owner.hover()
            // Settle hover entry before measuring appearance colors; keep idle animations intact.
            await owner.evaluate((node) => {
              for (const animation of node.getAnimations({ subtree: true }))
                if (animation instanceof CSSTransition) animation.finish()
            })
          }
          await waitForPaint(page)
          let winterValue = ''
          for (const appearance of [EAppearance.original, EAppearance.winter]) {
            const sample = await owner.evaluate(
              async (node, options) => {
                // Sample the actual owner because Gravity paints button backgrounds and borders on its pseudo-element.
                const read = () =>
                  getComputedStyle(node, options.pseudo || null).getPropertyValue(options.property)
                // Commit completed hover and appearance tracks before measuring a fresh transition.
                const stale = document
                  .getAnimations()
                  .filter((animation) => animation instanceof CSSTransition)
                for (const animation of stale) animation.finish()
                await Promise.all(stale.map((animation) => animation.finished))
                const idle = node
                  .getAnimations({ subtree: true })
                  .filter(
                    (animation) =>
                      animation instanceof CSSAnimation &&
                      animation.effect?.getTiming().iterations === Infinity,
                  )
                for (const animation of idle) {
                  animation.pause()
                  animation.currentTime = 1_000
                }
                const before = read()
                const previous = new Set(node.getAnimations({ subtree: true }))
                const toggle = document.querySelector<HTMLElement>(
                  '[data-testid="appearance-toggle-switch"]',
                )
                if (!toggle) throw new Error('Expected the appearance control.')
                toggle.click()
                // Switch colors follow React's checked-state commit rather than the root dataset.
                if (toggle.getAttribute('aria-checked') !== options.expectedChecked) {
                  // Observe the actual commit without advancing a frame before capturing the native track.
                  await new Promise<void>((resolve) => {
                    // Disconnect as soon as the requested switch state is committed.
                    const observer = new MutationObserver(() => {
                      if (toggle.getAttribute('aria-checked') !== options.expectedChecked) return
                      observer.disconnect()
                      resolve()
                    })
                    observer.observe(toggle, {
                      attributes: true,
                      attributeFilter: ['aria-checked'],
                    })
                  })
                }
                read()
                const track = node.getAnimations({ subtree: true }).find(
                  // Descendant and stale tracks cannot drive the requested owner's computed style.
                  (animation): animation is CSSTransition => {
                    const effect = animation.effect as KeyframeEffect | null
                    return (
                      animation instanceof CSSTransition &&
                      !previous.has(animation) &&
                      animation.transitionProperty === options.property &&
                      effect?.target === node &&
                      (effect.pseudoElement || '') === options.pseudo
                    )
                  },
                )
                if (!options.reduce && !track)
                  throw new Error(
                    `Expected ${options.property} transition on ${node.className}${options.pseudo}.`,
                  )
                track?.pause()
                if (track) track.currentTime = 0
                await track?.ready
                const start = options.reduce ? before : read()
                if (track) track.currentTime = 150
                const middle = read()
                const middleStyle = getComputedStyle(node, options.pseudo || null)
                const middleGradient = middleStyle.backgroundImage
                const middleShadow = middleStyle.boxShadow
                if (track) track.currentTime = 300
                const end = read()
                const style = getComputedStyle(node, options.pseudo || null)
                const properties = style.transitionProperty
                  .split(',')
                  .map((property) => property.trim())
                const durations = style.transitionDuration
                  .split(',')
                  .map((duration) => duration.trim())
                const timing = track?.effect?.getTiming()
                const result = {
                  before,
                  start,
                  middle,
                  end,
                  middleGradient,
                  middleShadow,
                  endGradient: style.backgroundImage,
                  endShadow: style.boxShadow,
                  configuredDuration:
                    durations[properties.indexOf(options.configured) % durations.length],
                  duration: timing?.duration,
                  easing: timing?.easing,
                  sameIdle: idle.every((animation) =>
                    node.getAnimations({ subtree: true }).includes(animation),
                  ),
                }
                track?.finish()
                return result
              },
              {
                ...target,
                reduce: reducedMotion,
                expectedChecked: appearance === EAppearance.winter ? 'true' : 'false',
              },
            )
            await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance)
            const context = `${target.selector}${target.pseudo} ${target.property} ${appearance} reducedMotion=${reducedMotion}`
            expect(sample.end, `${context} start=${sample.start} end=${sample.end}`).not.toBe(
              sample.start,
            )
            expect(sample.sameIdle, context).toBe(true)
            if (appearance === EAppearance.original) winterValue = sample.before
            if (reducedMotion) {
              expect(sample.configuredDuration, context).toBe('0s')
              expect(sample.middle, context).toBe(sample.end)
            } else {
              expect(sample.configuredDuration, context).toBe('0.3s')
              expect(Number(sample.duration), context).toBeCloseTo(300, 0)
              expect(sample.easing, context).toBe('ease-in-out')
              expect(sample.middle, `${context} midpoint/start`).not.toBe(sample.start)
              expect(sample.middle, `${context} midpoint/end`).not.toBe(sample.end)
              if (target.property === '--appearance-accent') {
                expect(sample.middleGradient, context).not.toBe(sample.endGradient)
                if (!target.pseudo) expect(sample.middleShadow, context).not.toBe(sample.endShadow)
              }
            }
            if (appearance === EAppearance.winter) {
              await waitForPaint(page)
              const settledValue = await owner.evaluate(
                (node, options) =>
                  getComputedStyle(node, options.pseudo || null).getPropertyValue(options.property),
                target,
              )
              expect(settledValue, context).toBe(winterValue)
            }
          }
        }
      })
    }
  }

  test('defaults to winter and snows behind the hero', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('html')).toHaveAttribute('data-appearance', EAppearance.winter)
    await expect(page.locator('html')).toHaveCSS('--g-color-line-brand', WINTER_BRAND_COLOR)

    const canvas = page.getByTestId('home-sparkle-field')
    await expect(canvas).toBeAttached()

    const field = canvas.locator('..')
    await expect(field).toHaveAttribute('data-ready', 'true')
    await expect(field).toHaveAttribute('data-motion', 'animated')
    await expect(field).toHaveAttribute('data-preset', 'snow')
    await expectSnowOverflow(canvas)

    // Read in the same task as scrolling so an asynchronous handler cannot conceal fade lag.
    const scrolledFade = await canvas.evaluate((node) => {
      const snowLayer = node.parentElement
      if (!snowLayer) throw new Error('Expected the snow field.')
      const before = getComputedStyle(snowLayer)
      const header = before.getPropertyValue('--snow-header-bottom')
      const fade = before.getPropertyValue('--snow-fade-height')
      window.scrollTo(0, 150)
      const after = getComputedStyle(snowLayer)
      const veil = getComputedStyle(snowLayer, '::after')
      return {
        position: veil.position,
        top: veil.top,
        isHeaderUnchanged: after.getPropertyValue('--snow-header-bottom') === header,
        isFadeUnchanged: after.getPropertyValue('--snow-fade-height') === fade,
      }
    })
    expect(scrolledFade).toEqual({
      position: 'fixed',
      top: '0px',
      isHeaderUnchanged: true,
      isFadeUnchanged: true,
    })
    await expectSnowOverflow(canvas)
    const clippedVeil = await canvas.evaluate((node) => {
      window.scrollTo(0, node.getBoundingClientRect().bottom + window.scrollY + 100)
      return getComputedStyle(node.parentElement ?? node).clipPath
    })
    expect(clippedVeil).toBe('inset(0px)')
    await page.evaluate(() => window.scrollTo(0, 0))

    const aside = page.getByTestId('aside-surface')
    if (await aside.isVisible()) {
      // Enable snow hit testing temporarily so pointer transparency cannot hide a stacking regression.
      const isAsideAboveSnow = await canvas.evaluate((node) => {
        const snowLayer = node.parentElement
        const surface = document.querySelector('[data-testid="aside-surface"]')
        if (!snowLayer || !surface) throw new Error('Expected the snow field and aside surface.')
        const originalPointerEvents = snowLayer.style.pointerEvents
        try {
          snowLayer.style.pointerEvents = 'auto'
          const bounds = surface.getBoundingClientRect()
          return surface.contains(
            document.elementFromPoint(
              bounds.left + bounds.width / 2,
              bounds.top + bounds.height / 2,
            ),
          )
        } finally {
          snowLayer.style.pointerEvents = originalPointerEvents
        }
      })
      expect(isAsideAboveSnow).toBe(true)
    }
  })

  for (const path of ['/no-such-page', '/articles/no-such-article']) {
    test(`snows beyond the not-found section at ${path}`, async ({ page }) => {
      const response = await page.goto(path)

      if (path === '/no-such-page') expect(response?.status()).toBe(404)
      await expect(page.getByTestId('not-found-link')).toBeVisible()
      await expect(page.getByTestId('not-found-link')).toHaveAttribute(
        'href',
        path === '/no-such-page' ? '/' : '/articles',
      )

      const canvas = page.getByTestId('home-sparkle-field')
      const field = canvas.locator('..')
      await expect(field).toHaveAttribute('data-preset', 'snow')
      await expect(field).toHaveAttribute('data-ready', 'true')
      await expectSnowOverflow(canvas)
      const scrollBounds = await canvas.evaluate((node) => {
        const footer = document.querySelector('footer')
        if (!footer) throw new Error('Expected the page footer.')
        return {
          canvasBottom: node.getBoundingClientRect().bottom,
          bodyBottom: document.body.getBoundingClientRect().bottom,
          footerBottom: footer.getBoundingClientRect().bottom + window.scrollY,
          scrollY: window.scrollY,
          scrollHeight: document.documentElement.scrollHeight,
        }
      })
      expect(scrollBounds.canvasBottom).toBeLessThanOrEqual(scrollBounds.bodyBottom + 1)
      expect(scrollBounds.scrollHeight).toBeLessThanOrEqual(
        Math.ceil(scrollBounds.bodyBottom + scrollBounds.scrollY) + 1,
      )
      expect(scrollBounds.footerBottom).toBeCloseTo(scrollBounds.scrollHeight, 0)
    })
  }

  test('keeps snow viewport-wide when the section stays at its maximum width', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto('/')
    const canvas = page.getByTestId('home-sparkle-field')
    await expect(canvas.locator('..')).toHaveAttribute('data-ready', 'true')
    await expectSnowOverflow(canvas)
    const section = canvas.locator('../..')
    const before = await section.boundingBox()
    if (!before) throw new Error('Expected the home section bounds.')

    await page.setViewportSize({ width: 1800, height: 900 })
    await expectSnowOverflow(canvas)
    const after = await section.boundingBox()
    if (!after) throw new Error('Expected the resized home section bounds.')
    expect(after.width).toBeCloseTo(before.width, 0)
  })

  test('toggles to original, persists the cookie, and survives reload', async ({
    page,
    context,
  }) => {
    await page.goto('/')

    const toggle = page.getByTestId('appearance-toggle-switch')
    await expect(toggle).toHaveAttribute('aria-checked', 'true')

    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-appearance', EAppearance.original)
    await expect(toggle).toHaveAttribute('aria-checked', 'false')

    const cookies = await context.cookies()
    const appearanceCookie = cookies.find(({ name }) => name === APPEARANCE_COOKIE_KEY)

    expect(appearanceCookie?.value).toBe(WINTER_OPT_OUT)

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-appearance', EAppearance.original)
  })

  test('toggles back to winter and keeps the field mounted either way', async ({ page }) => {
    await page.goto('/')

    const toggle = page.getByTestId('appearance-toggle-switch')
    await expect(page.getByTestId('home-sparkle-field')).toBeAttached()

    const field = page.getByTestId('home-sparkle-field').locator('..')

    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-appearance', EAppearance.original)
    await expect(field).toHaveAttribute('data-preset', 'sparkles')
    await expect(field).toHaveAttribute('data-ready', 'true')

    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-appearance', EAppearance.winter)
    await expect(field).toHaveAttribute('data-preset', 'snow')
    await expect(field).toHaveAttribute('data-ready', 'true')
  })

  test('stows and restores persistent winter artwork with the appearance', async ({ page }) => {
    await page.goto('/')
    const aside = await revealAside(page)
    const hat = aside.getByTestId('aside-ghost-winter-hat')
    const hand = aside.getByTestId('aside-ghost-winter-hand')
    const outline = aside.getByTestId('aside-ghost-outline')
    await expect(hat).toBeVisible()
    await expect(hand).toHaveCSS('opacity', '0')
    await expect(hat.getByTestId('aside-ghost-winter-brim')).toHaveAttribute(
      'fill',
      /-winter-white\)$/,
    )
    await expect(hat.getByTestId('aside-ghost-winter-pompom')).toHaveAttribute(
      'fill',
      /-winter-pompom\)$/,
    )
    await expect(hand.getByTestId('aside-ghost-winter-mitten')).toHaveAttribute(
      'fill',
      /-winter-red\)$/,
    )
    await expect(hand.getByTestId('aside-ghost-winter-mitten')).toHaveAttribute('d', /^M.+Q.+C.+Z$/)
    await expect(hand.getByTestId('aside-ghost-winter-cuff')).toHaveAttribute(
      'fill',
      /-winter-white\)$/,
    )
    await expect(outline).toHaveAttribute('clip-path', /-winter-outline\)$/)

    const toggle = page.getByTestId('appearance-toggle-switch')
    const closeProfile = aside.getByTestId('aside-close-profile')
    if (await closeProfile.isVisible()) await closeProfile.click()
    await toggle.click()
    await revealAside(page)
    const ghost = aside.getByTestId('aside-ghost')
    await expect(ghost).toHaveAttribute('data-winter-state', 'stowed')
    await expect(hat).toBeAttached()
    await expect(hat).toHaveCSS('opacity', '0')
    await expect(hand).toHaveCSS('opacity', '0')
    await expect(aside.getByTestId('aside-ghost-winter-clip')).toBeAttached()
    await expect(aside.getByTestId('aside-ghost-winter-hand-reveal')).toBeAttached()
    await expect(outline).toHaveAttribute('clip-path', /-winter-outline\)$/)
    await expectHiddenRearHat(ghost)
    // Wait for the retained clip track's stowed endpoint to reach computed style after reopening.
    await expect
      .poll(() =>
        ghost
          .getByTestId('aside-ghost-winter-clip')
          .evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).f),
      )
      .toBe(-12)
    if (await closeProfile.isVisible()) await closeProfile.click()
    await toggle.click()
    await revealAside(page)
    await expect(ghost).toHaveAttribute('data-winter-state', 'wearing')
    await expect(hat).toBeVisible()
    await expect(hand).toBeAttached()
    await expect(outline).toHaveAttribute('clip-path', /-winter-outline\)$/)
  })

  test('tilts right and lifts the hat with a mitten emerging from behind the body', async ({
    page,
  }, testInfo) => {
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    await seekWinterPose(ghost, 0)
    const rest = await winterGeometry(ghost)
    expectAlignedWinterClip(rest)
    expect(rest.eyes).toHaveLength(2)
    for (const eye of rest.eyes) expect(eye.y).toBeGreaterThan(5.3)
    await seekWinterPose(ghost, 0.76)
    const slipped = await winterGeometry(ghost)
    expect(slipped.eyes[0].y).toBeGreaterThan(5.3)
    expect(slipped.eyes[1].y).toBeGreaterThan(3.8)
    expect(slipped.eyes[1].y).toBeLessThan(5.3)
    expect(slipped.edges[1].brim.y).toBeGreaterThan(slipped.edges[0].brim.y)

    for (const progress of [0, 0.65, 0.705, 0.75, 0.78, 0.8, 0.83, 0.86, 0.89, 0.92, 0.94, 1]) {
      await seekWinterPose(ghost, progress)
      const pose = await winterGeometry(ghost)
      expectAlignedWinterClip(pose)
      if (progress <= 0.65 || progress >= 0.86) {
        for (const [index, edge] of pose.edges.entries()) {
          expect(edge.bodyLocal.x).toBeCloseTo(rest.edges[index].bodyLocal.x, 4)
          expect(edge.bodyLocal.y).toBeCloseTo(rest.edges[index].bodyLocal.y, 4)
        }
      }
      if (progress <= 0.65 || progress >= 0.94) {
        expect(pose.hand.opacity).toBe(0)
        expect(pose.hand.x).toBeCloseTo(13.6, 4)
        expect(pose.hand.y).toBeCloseTo(11, 4)
        expect(pose.hand.fingerY).toBeGreaterThan(0)
      }
      if (progress === 0.75 || progress === 0.92) {
        expect(pose.hand.opacity).toBe(1)
        expect(pose.hand.x).toBeGreaterThan(15)
        expect(pose.hand.fingerY).toBeGreaterThan(0)
      }
      if (progress >= 0.8 && progress <= 0.86) {
        expect(pose.revealX).toBe(-23)
        expect(pose.hand.opacity).toBe(1)
      } else if (progress === 0.78 || progress === 0.89) {
        expect([0, -23]).toContain(pose.revealX)
      } else {
        expect(pose.revealX).toBe(0)
      }
      if (progress >= 0.8 && progress <= 0.86) {
        expect(Math.hypot(pose.contact.x - 13.3, pose.contact.y - 4.8)).toBeLessThan(0.1)
        expect(pose.hand.fingerY).toBeLessThan(0)
      }
      if (progress === 0.78 || progress === 0.89) {
        expect(pose.hand.x).toBeCloseTo(16.7, 4)
        expect(pose.hand.y).toBeCloseTo(8.6, 4)
      }
      const box = await ghost.boundingBox()
      if (!box) throw new Error('Expected visible ghost bounds.')
      await testInfo.attach(`winter-ghost-pose-${progress}`, {
        body: await page.screenshot({
          clip: { x: box.x - 8, y: box.y - 10, width: box.width + 24, height: box.height + 20 },
        }),
        contentType: 'image/png',
      })
    }
    const trigger = ghost.locator('..')
    await trigger.click()
    await expect(trigger).toHaveAttribute('data-tickling', 'true')
    await expect(trigger).toHaveAttribute('data-tickling', 'false')
    await expect(ghost.getByTestId('aside-ghost-winter-hat')).toBeVisible()
  })

  test('slips during every second lower-right descent and stops at the bottom', async ({
    page,
  }) => {
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    await expectWinterClock(ghost)
  })

  test('keeps the same idle objects, epoch and fixed-time body matrix through both switches', async ({
    page,
  }) => {
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    const before = await idleSnapshot(ghost)
    await toggleAppearance(page)
    await expect(ghost).toHaveAttribute('data-winter-state', 'stowed')
    expect((await idleSnapshot(ghost)).tracks).toEqual(before.tracks)
    const frozen = await idleSnapshot(ghost, true)
    await toggleAppearance(page)
    await expect(ghost).toHaveAttribute('data-winter-state', 'wearing')
    expect(await idleSnapshot(ghost, true)).toEqual(frozen)
    const correctionTimes = await ghost.evaluate((node) =>
      node
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            animation instanceof CSSAnimation &&
            /winter-(hat-slip|hand-lift|hand-reveal)/.test(animation.animationName),
        )
        .map((animation) => Number(animation.currentTime)),
    )
    expect(correctionTimes).toHaveLength(4)
    expect(correctionTimes.every((time) => time < 0)).toBe(true)
    await expect(ghost.locator('..')).toHaveAttribute('data-tickling', 'false')
    await ghost.locator('..').click()
    await expect(ghost.locator('..')).toHaveAttribute('data-tickling', 'true')
    await expect(ghost.locator('..')).toHaveAttribute('data-tickling', 'false')
  })

  test('carries the gripped hat around the side and completely hides it behind the body in both directions', async ({
    page,
  }, testInfo) => {
    // Twenty-six pose screenshots each wait for a full repaint, outlasting the default budget.
    test.slow()
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    await seekWinterPose(ghost, 0)
    await toggleAndHoldGesture(ghost)
    await expect(ghost).toHaveAttribute('data-winter-state', 'taking-off')
    for (const progress of [0, 0.12, 0.2, 0.3, 0.4, 0.48, 0.58, 0.66, 0.8, 0.92, 0.96, 1]) {
      await seekWinterGesture(ghost, progress)
      const pose = await winterGeometry(ghost)
      if (progress >= 0.3)
        expect(Math.hypot(pose.contact.x - 13.3, pose.contact.y - 4.8)).toBeLessThan(0.001)
      if (progress >= 0.92) await expectHiddenRearHat(ghost)
      if (progress >= 0.66)
        expect(
          await ghost
            .getByTestId('aside-ghost-winter-clip')
            .evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).f),
        ).toBe(-12)
      const box = await ghost.boundingBox()
      if (!box) throw new Error('Expected visible ghost bounds.')
      await testInfo.attach(`hat-take-off-${progress}`, {
        body: await page.screenshot({
          clip: { x: box.x - 8, y: box.y - 10, width: box.width + 24, height: box.height + 20 },
        }),
        contentType: 'image/png',
      })
    }
    await toggleAndHoldGesture(ghost)
    await expect(ghost).toHaveAttribute('data-winter-state', 'putting-on')
    for (const progress of [
      1, 0.98, 0.94, 0.92, 0.9, 0.87, 0.85, 0.82, 0.8, 0.66, 0.48, 0.3, 0.2, 0.12,
    ]) {
      await seekWinterGesture(ghost, progress)
      if (progress >= 0.92) await expectHiddenRearHat(ghost)
      if (progress >= 0.82 && progress <= 0.9) await expectLowerRightRearLeg(ghost)
      const pose = await winterGeometry(ghost)
      if (progress >= 0.3)
        expect(Math.hypot(pose.contact.x - 13.3, pose.contact.y - 4.8)).toBeLessThan(0.001)
      const box = await ghost.boundingBox()
      if (!box) throw new Error('Expected visible ghost bounds.')
      await testInfo.attach(`hat-put-on-${progress}`, {
        body: await page.screenshot({
          clip: { x: box.x - 8, y: box.y - 10, width: box.width + 24, height: box.height + 20 },
        }),
        contentType: 'image/png',
      })
    }
    await ghost.evaluate((node) => {
      for (const animation of node.getAnimations({ subtree: true }))
        if (animation.id.startsWith('winter-gesture-')) animation.play()
    })
    await expect(ghost).toHaveAttribute('data-winter-state', 'wearing')
    expectAlignedWinterClip(await winterGeometry(ghost))
  })

  test('reverses the same tracks without a jump and leaves a slipped correction from its displayed pose', async ({
    page,
  }) => {
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    await seekWinterPose(ghost, 0.8)
    const slipped = await winterGeometry(ghost)
    await toggleAndHoldGesture(ghost)
    await seekWinterGesture(ghost, 0)
    expectSameWinterPose(await winterGeometry(ghost), slipped)
    await seekWinterGesture(ghost, 0.5)
    const held = await winterGeometry(ghost)
    // Zero playback freezes the exact shared pose while React changes the direction.
    await ghost.evaluate((node) => {
      for (const animation of node.getAnimations({ subtree: true }))
        if (animation.id.startsWith('winter-gesture-')) animation.playbackRate = 0
    })
    await toggleAndHoldGesture(ghost)
    await seekWinterGesture(ghost, 0.5)
    expectSameWinterPose(await winterGeometry(ghost), held)
    const direction = await ghost.evaluate((node) =>
      node
        .getAnimations({ subtree: true })
        .filter((animation) => animation.id.startsWith('winter-gesture-'))
        .map((animation) => animation.playbackRate),
    )
    expect(direction).toEqual([-1, -1, -1, -1, -1, -1])
    const contact = await winterGeometry(ghost)
    expect(Math.hypot(contact.contact.x - 13.3, contact.contact.y - 4.8)).toBeLessThan(0.001)
  })

  test('keeps the hat and hand at rest with initial reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    for (const part of ['hat', 'hand', 'clip', 'hand-reveal']) {
      await expect(ghost.getByTestId(`aside-ghost-winter-${part}`)).toHaveCSS(
        'animation-name',
        'none',
      )
      if (part !== 'hand')
        await expect(ghost.getByTestId(`aside-ghost-winter-${part}`)).toHaveCSS('transform', 'none')
    }
    const pose = await winterGeometry(ghost)
    expectAlignedWinterClip(pose)
    for (const eye of pose.eyes) expect(eye.y).toBeGreaterThan(5.3)
    expect(pose.hand.opacity).toBe(0)
    expect(pose.hand.fingerY).toBeGreaterThan(0)
    expect(pose.hand.y).toBeCloseTo(11, 4)
    expect(pose.revealX).toBe(0)
  })

  test('settles a slipped hat when reduced motion changes live', async ({ page }) => {
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    await seekWinterPose(ghost, 0.8)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const part of ['hat', 'hand', 'clip', 'hand-reveal']) {
      const artwork = ghost.getByTestId(`aside-ghost-winter-${part}`)
      await expect(artwork).toHaveCSS('animation-name', 'none')
      if (part !== 'hand') await expect(artwork).toHaveCSS('transform', 'none')
    }
    const pose = await winterGeometry(ghost)
    expectAlignedWinterClip(pose)
    for (const eye of pose.eyes) expect(eye.y).toBeGreaterThan(5.3)
    expect(pose.hand.opacity).toBe(0)
    expect(pose.hand.fingerY).toBeGreaterThan(0)
    expect(pose.revealX).toBe(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(ghost).toHaveAttribute('data-winter-state', 'wearing')
    await seekWinterPose(ghost, 0)
    expect((await winterGeometry(ghost)).hand.opacity).toBe(0)
  })

  test('settles either gesture endpoint immediately when reduced motion changes live', async ({
    page,
  }) => {
    await page.goto('/')
    const ghost = (await revealAside(page)).getByTestId('aside-ghost')
    await toggleAndHoldGesture(ghost)
    await expect(ghost).toHaveAttribute('data-winter-state', 'taking-off')
    await seekWinterGesture(ghost, 0.5)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(ghost).toHaveAttribute('data-winter-state', 'stowed')
    await expect(ghost.getByTestId('aside-ghost-winter-hat')).toHaveCSS('opacity', '0')
    await expect(ghost.getByTestId('aside-ghost-winter-hand')).toHaveCSS('opacity', '0')
    await expectHiddenRearHat(ghost)
    await toggleAppearance(page)
    await expect(ghost).toHaveAttribute('data-winter-state', 'wearing')
    await expect(ghost.getByTestId('aside-ghost-winter-hat')).toHaveCSS('opacity', '1')
    await expect(ghost.getByTestId('aside-ghost-winter-hand')).toHaveCSS('opacity', '0')
    expectAlignedWinterClip(await winterGeometry(ghost))
    // Arm delivery before emulation; the existing wearing endpoint cannot confirm this change.
    const motionRestored = await page.evaluateHandle(() => ({
      delivered: new Promise<void>((resolve) => {
        window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener(
          'change',
          // Wait for browser notification rather than merely reading the updated query value.
          () => resolve(),
          { once: true },
        )
      }),
    }))
    try {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await motionRestored.evaluate(({ delivered }) => delivered)
    } finally {
      await motionRestored.dispose()
    }
    await expect(ghost).toHaveAttribute('data-winter-state', 'wearing')
    await toggleAndHoldGesture(ghost)
    await expect(ghost).toHaveAttribute('data-winter-state', 'taking-off')
    await seekWinterGesture(ghost, 0.8)
    await toggleAndHoldGesture(ghost)
    await expect(ghost).toHaveAttribute('data-winter-state', 'putting-on')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(ghost).toHaveAttribute('data-winter-state', 'wearing')
    await expect(ghost.getByTestId('aside-ghost-winter-hand')).toHaveCSS('opacity', '0')
    expectAlignedWinterClip(await winterGeometry(ghost))
  })
})
