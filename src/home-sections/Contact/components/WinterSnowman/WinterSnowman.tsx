import styles from './WinterSnowman.module.css'

import { useCallback, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SnowballEffect, type SnowballShot } from './SnowballEffect'
import { measureSnowball } from './snowballGeometry'

/** Keeps the snowman focusable while one temporary snowball sequence plays at a time. */
export const WinterSnowman = () => {
  const id = useId()
  const { t } = useTranslation()
  const hand = useRef<SVGCircleElement>(null)
  const active = useRef(false)
  const [shot, setShot] = useState<SnowballShot | null>(null)
  const isScooping = shot !== null && !shot.reducedMotion

  /** Releases the synchronous guard together with the temporary overlay. */
  const finishShot = useCallback(() => {
    active.current = false
    setShot(null)
  }, [])

  /** Reads motion preferences at activation so idle snowmen need no observers or timers. */
  const throwSnowball = () => {
    if (active.current || !hand.current) return
    const origin = measureSnowball(hand.current)
    if (!origin) return
    active.current = true
    setShot({
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      origin,
    })
  }

  return (
    <>
      <button
        type="button"
        className={styles.button}
        data-testid="winter-snowman-button"
        aria-label={t('contact.throwSnowball')}
        title={t('contact.throwSnowball')}
        aria-disabled={shot !== null}
        onClick={throwSnowball}
      >
        <svg
          className={`${styles.scene}${isScooping ? ` ${styles.scooping}` : ''}`}
          data-testid="winter-snowman"
          viewBox="0 0 210 180"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <radialGradient id={`${id}-snow`} cx="32%" cy="23%" r="82%">
              <stop offset="0" stopColor="#fbfdff" />
              <stop offset="0.48" stopColor="#e0edf3" />
              <stop offset="0.82" stopColor="#afc7d4" />
              <stop offset="1" stopColor="#7c9aac" />
            </radialGradient>
            <linearGradient
              id={`${id}-scarf`}
              x1="78"
              y1="63"
              x2="126"
              y2="109"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#b25c60" />
              <stop offset="0.5" stopColor="#98464f" />
              <stop offset="1" stopColor="#673642" />
            </linearGradient>
            <linearGradient
              id={`${id}-ground`}
              x1="106"
              y1="150"
              x2="106"
              y2="170"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#d8e9f2" />
              <stop offset="1" stopColor="#829eaf" stopOpacity="0.2" />
            </linearGradient>
            <radialGradient id={`${id}-shadow`}>
              <stop stopColor="#071321" stopOpacity="0.7" />
              <stop offset="1" stopColor="#071321" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse cx="111" cy="166" rx="80" ry="11" fill={`url(#${id}-shadow)`} />
          <path
            d="M32 162c8-5 23-6 37-7 9-7 25-9 42-7 14-2 32 2 40 7 12 0 25 3 29 7-12 7-41 10-73 9-31 1-60-2-75-9Z"
            fill={`url(#${id}-ground)`}
          />
          <ellipse cx="109" cy="159" rx="41" ry="7" fill="#46647a" opacity="0.3" />

          <ellipse cx="109" cy="126" rx="41" ry="36" fill={`url(#${id}-snow)`} />
          <path
            d="M78 129c2 15 14 25 30 27"
            stroke="#f5faff"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g className={styles.scoopMark} data-testid="snowman-scoop-mark">
            <ellipse
              cx="137"
              cy="130"
              rx="6.5"
              ry="4.2"
              transform="rotate(28 137 130)"
              fill="#789aac"
            />
            <path
              d="M131 130c1 4 5 6 9 6"
              stroke="#edf7fc"
              strokeOpacity="0.7"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
          <g className={styles.snowGrains} data-testid="snowman-snow-grains" fill="#edf7fc">
            <circle cx="141" cy="133" r="1.3" />
            <circle cx="146" cy="130" r="0.9" />
            <circle cx="143" cy="137" r="1" />
          </g>

          <g className={styles.upperBody} data-testid="snowman-upper-body">
            <g stroke="#796963" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="m81 88-23-12-16-18m16 18-17-1m8-9-1-13" />
            </g>
            <path d="m43 59 5 5" stroke="#d6e6ec" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="105" cy="87" rx="31" ry="29" fill={`url(#${id}-snow)`} />
            <path
              d="M83 67c6 10 22 15 40 9"
              stroke="#58778b"
              strokeOpacity="0.25"
              strokeWidth="5"
              strokeLinecap="round"
            />

            <path
              d="M112 69c3 10 4 21 1 38 4 3 8 4 12 2 2-17-1-31-5-39Z"
              fill={`url(#${id}-scarf)`}
            />
            <path
              d="m116 104 8 2m-8-6 8 2"
              stroke="#c27a7b"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <path
              d="m114 108-1 5m5-4v5m5-4 1 4"
              stroke="#803f49"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            <g className={styles.head} data-testid="snowman-head">
              <circle cx="100" cy="43" r="25" fill={`url(#${id}-snow)`} />
              <path
                d="M79 62c11 6 25 9 42 3l3 10c-15 7-33 5-45-3-2-2-2-7 0-10Z"
                fill={`url(#${id}-scarf)`}
              />
              <path
                d="M83 65c11 5 22 6 33 3"
                stroke="#cf8a89"
                strokeOpacity="0.45"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path d="M118 65c5 0 8 3 7 7-1 3-6 4-10 1l-1-5Z" fill="#a65159" />

              <ellipse cx="86" cy="39" rx="2" ry="2.5" fill="#344958" />
              <ellipse cx="99" cy="37" rx="2.3" ry="2.7" fill="#344958" />
              <circle cx="85.5" cy="38.4" r="0.6" fill="#eff7fb" />
              <circle cx="98.4" cy="36.4" r="0.7" fill="#eff7fb" />
              <path d="M88 43c-5-1-12 1-22 5 9 2 16 3 22 0 2-1 2-4 0-5Z" fill="#c78353" />
              <path
                d="M68 48c8-2 14-3 20-3"
                stroke="#e1a36c"
                strokeWidth="1"
                strokeLinecap="round"
              />
              <g fill="#486071">
                <circle cx="85" cy="54" r="1.1" />
                <circle cx="90" cy="56" r="1.2" />
                <circle cx="96" cy="55.5" r="1.2" />
                <circle cx="101" cy="53" r="1" />
              </g>
            </g>
            <ellipse cx="99" cy="88" rx="2.6" ry="2.8" fill="#3c5262" />
            <ellipse cx="102" cy="100" rx="2.7" ry="2.8" fill="#3c5262" />
            <g className={styles.upperArm} data-testid="snowman-upper-arm">
              <path d="m131 87 20-11" stroke="#796963" strokeWidth="3" strokeLinecap="round" />
              <g className={styles.forearm} data-testid="snowman-forearm">
                <path
                  d="m151 76 16-25m-16 25 17-2m-7-14-1-8"
                  stroke="#796963"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="m160 62 5-6" stroke="#d6e6ec" strokeWidth="2.5" strokeLinecap="round" />
                <circle
                  ref={hand}
                  className={styles.heldSnowball}
                  data-testid="snowman-held-snowball"
                  cx="167"
                  cy="51"
                  r="7"
                  fill={`url(#${id}-snow)`}
                />
              </g>
            </g>
          </g>
          <ellipse cx="104" cy="123" rx="3" ry="3.1" fill="#3c5262" />
          <ellipse cx="107" cy="138" rx="2.7" ry="2.8" fill="#3c5262" />

          <path
            d="M58 160c5-2 10-2 14-1m69 3c5-2 11-1 15 0"
            stroke="#e6f1f6"
            strokeOpacity="0.7"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      {shot && <SnowballEffect shot={shot} hand={hand} onComplete={finishShot} />}
    </>
  )
}
