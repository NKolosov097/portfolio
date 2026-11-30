import { useEffect, useId, useState, type CSSProperties, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { measureSnowball, type SnowballOrigin } from './snowballGeometry'

import styles from './WinterSnowman.module.css'

export interface SnowballShot {
  reducedMotion: boolean
  origin: SnowballOrigin
}

interface SnowballEffectProps {
  shot: SnowballShot
  hand: RefObject<SVGCircleElement | null>
  onComplete: VoidFunction
}

interface SnowballStyle extends CSSProperties {
  '--origin-x': string
  '--origin-y': string
  '--ball-diameter': string
  '--arrival-scale': number
}

/** Measures the raised hand once, then owns the finite overlay and every cancellation resource. */
export const SnowballEffect = ({ shot, hand, onComplete }: SnowballEffectProps) => {
  const id = useId()
  const [origin, setOrigin] = useState<SnowballOrigin | null>(
    shot.reducedMotion ? shot.origin : null,
  )

  // The 1050 ms release plus 600 ms flight and 2450 ms impact finish together at 4100 ms.
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const completion = window.setTimeout(onComplete, shot.reducedMotion ? 800 : 4_100)
    const launch = shot.reducedMotion
      ? null
      : window.setTimeout(() => {
          const release = hand.current && measureSnowball(hand.current)
          if (!release) return onComplete()
          setOrigin(release)
        }, 1_050)

    /** Escape dismisses the effect without consuming other page keyboard behavior. */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onComplete()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onComplete)
    motion.addEventListener('change', onComplete)

    return () => {
      window.clearTimeout(completion)
      if (launch !== null) window.clearTimeout(launch)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onComplete)
      motion.removeEventListener('change', onComplete)
    }
  }, [hand, onComplete, shot])

  if (!origin) return null

  const position: SnowballStyle = {
    '--origin-x': `${origin.x}px`,
    '--origin-y': `${origin.y}px`,
    '--ball-diameter': `${origin.diameter}px`,
    '--arrival-scale': 252 / origin.diameter,
  }

  return createPortal(
    <div
      className={`${styles.overlay}${shot.reducedMotion ? ` ${styles.reduced}` : ''}`}
      data-testid="snowball-effect"
      data-motion={shot.reducedMotion ? 'reduced' : 'full'}
      style={position}
      aria-hidden="true"
    >
      {!shot.reducedMotion && <span className={styles.ball} data-testid="snowball-flight" />}
      <div className={styles.splat} data-testid="snowball-splat">
        <svg className={styles.smear} viewBox="0 0 600 600" fill="none" focusable="false">
          <defs>
            <radialGradient id={`${id}-feather`}>
              <stop stopColor="#eff8ff" stopOpacity="0.4" />
              <stop offset="0.65" stopColor="#e2f2fc" stopOpacity="0.2" />
              <stop offset="1" stopColor="#d2eafa" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-packed`} cx="42%" cy="36%" r="68%">
              <stop stopColor="#fff" stopOpacity="0.95" />
              <stop offset="0.58" stopColor="#f3faff" stopOpacity="0.8" />
              <stop offset="1" stopColor="#cbe3f2" stopOpacity="0.4" />
            </radialGradient>
            <linearGradient id={`${id}-melt`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#edf8ff" stopOpacity="0.64" />
              <stop offset="1" stopColor="#deeffa" stopOpacity="0" />
            </linearGradient>
            <filter
              id={`${id}-soft-edge`}
              x="90"
              y="140"
              width="440"
              height="280"
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="1.2" />
            </filter>
            <mask
              id={`${id}-scrapes`}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="600"
              height="600"
            >
              <rect width="600" height="600" fill="white" />
              <g stroke="black" strokeLinecap="round">
                <path
                  d="M158 232c44 15 71 37 121 43s70 19 107 14m-181-49c45 14 74 26 111 26s66 9 101 0"
                  strokeWidth="6"
                  strokeOpacity="0.18"
                />
                <path
                  d="M185 291c37 14 65 20 111 18s63 0 111 20m-182 16c22-11 36-19 59-22s45-7 65-3"
                  strokeWidth="4"
                  strokeOpacity="0.22"
                />
                <path
                  d="M286 219c8 10 13 25 39 29m-51 92c-11 6-18 14-29 19m110-94c28-5 48-12 69-21"
                  strokeWidth="2.5"
                  strokeOpacity="0.16"
                />
                <path
                  d="M219 265c8 3 13 6 22 8m102 18c11 0 19 4 32 4m-103-1 11 3m25 29 15-2"
                  strokeWidth="8"
                  strokeOpacity="0.12"
                />
              </g>
            </mask>
          </defs>

          <g fill={`url(#${id}-feather)`}>
            <ellipse cx="237" cy="262" rx="132" ry="57" transform="rotate(22 237 262)" />
            <ellipse cx="376" cy="249" rx="111" ry="38" transform="rotate(-17 376 249)" />
            <ellipse cx="278" cy="342" rx="112" ry="42" transform="rotate(-23 278 342)" />
          </g>

          <g className={styles.trails} fill={`url(#${id}-melt)`}>
            <path d="M213 348c-8 29-1 53-2 78-1 9-8 22-3 28 8 7 15-9 12-21-5-23 12-53 12-80Z" />
            <path d="M282 365c-3 31 4 47 2 76-2 18-8 37-1 42 8 5 13-9 10-21-5-32 10-55 7-94Z" />
            <path d="M354 353c-5 16-2 35-2 49 0 12-5 25 1 29 10 4 10-10 7-18-3-20 10-42 10-61Z" />
            <path d="M398 324c-4 24-1 43 2 61 2 7-1 19 5 20 8 0 8-10 4-19-5-16 6-37 6-53Z" />
          </g>

          <g mask={`url(#${id}-scrapes)`}>
            <path
              d="M166 252c-15-8-35-21-40-31-7-11 8-14 23-7 23 9 41 17 56 15 6-14 10-39 25-47 18-11 24 5 28 21 4 12 12 22 21 19 26-20 53-21 73-7 16 13 13 29 34 29 33-5 63-20 83-15 21 6 3 20-16 30-20 9-41 15-47 24 2 17 22 31 23 45 1 15-16 12-28 4-16-10-27-13-35-6-7 18-18 37-31 39-14 0-15-22-26-23-25 10-42 31-69 35-22 7-42-1-29-15 14-13 30-29 24-38-24-8-56 5-76-3-18-6-6-20 11-30 14-8 9-27-4-39Z"
              fill={`url(#${id}-packed)`}
              filter={`url(#${id}-soft-edge)`}
            />
            <path
              d="M203 245c23-5 40 5 58 10l39 8-17 15c-29-3-51-17-80-33Zm78 39c29-10 63-4 88 4-22 15-50 17-76 14Z"
              fill="#fff"
              opacity="0.4"
            />
            <path
              d="m148 212 70 35 59 18m-65 29 67 8 52-2m-100 66 56-39 57-4m38-69 78-22"
              stroke="#fff"
              strokeOpacity="0.35"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
          <g fill={`url(#${id}-feather)`}>
            <ellipse cx="170" cy="238" rx="37" ry="15" transform="rotate(24 170 238)" />
            <ellipse cx="249" cy="200" rx="18" ry="31" transform="rotate(-20 249 200)" />
            <ellipse cx="431" cy="252" rx="48" ry="13" transform="rotate(-18 431 252)" />
            <ellipse cx="217" cy="354" rx="39" ry="17" transform="rotate(-28 217 354)" />
          </g>
          <g className={styles.powder} fill="#eff9ff">
            <ellipse cx="140" cy="182" rx="6" ry="10" transform="rotate(-31 140 182)" />
            <ellipse cx="455" cy="211" rx="11" ry="5" transform="rotate(-38 455 211)" />
            <ellipse cx="126" cy="292" rx="12" ry="6" transform="rotate(19 126 292)" />
            <ellipse cx="429" cy="384" rx="7" ry="11" transform="rotate(-28 429 384)" />
            <circle cx="175" cy="131" r="4" opacity="0.65" />
            <circle cx="234" cy="115" r="3" opacity="0.65" />
            <circle cx="333" cy="119" r="7" opacity="0.7" />
            <circle cx="417" cy="155" r="4" opacity="0.8" />
            <circle cx="474" cy="256" r="5" opacity="0.65" />
            <circle cx="492" cy="318" r="3" opacity="0.7" />
            <circle cx="459" cy="351" r="4" opacity="0.8" />
            <circle cx="379" cy="430" r="5" opacity="0.6" />
            <circle cx="307" cy="451" r="3" opacity="0.7" />
            <circle cx="154" cy="411" r="5" opacity="0.65" />
            <circle cx="104" cy="346" r="3" opacity="0.8" />
            <circle cx="105" cy="229" r="4" opacity="0.55" />
            <circle cx="214" cy="211" r="2" />
            <circle cx="251" cy="232" r="3" />
            <circle cx="317" cy="190" r="2" />
            <circle cx="370" cy="245" r="3" />
            <circle cx="333" cy="299" r="2" />
            <circle cx="227" cy="315" r="3" />
            <circle cx="288" cy="351" r="2" />
            <path d="m132 211 9 5-3 3-8-5Zm53-27 5 10-3 3-6-11Zm-37 126 11-1-6 5-8-1Zm277-86 19-2-10 6-9 1Zm-17 110 8 5-1 4-10-7Z" />
            <path
              d="m183 256 7 3m12 22 11 2m23-35 9 4m19 56 12 2m20-57 4 6m29-31 10 5m24 66 11-1m25-29 7-2m-81 60 8-1m-68-82 5 2m-16 39 6 2m48-16 5 1"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    </div>,
    document.body,
  )
}
