import { useEffect, useId, useRef } from 'react'

import { GIFT_MOTIONS } from './giftMotions'
import styles from './WinterTree.module.css'

/** Keeps a natural garland glowing while gifts occasionally choose a fresh motion. */
export const WinterTree = () => {
  const id = useId()
  const scene = useRef<SVGSVGElement>(null)

  // One timeout owns each rest or motion, so visibility changes cannot leave overlapping work.
  useEffect(() => {
    const svg = scene.current
    if (!svg) return
    const gifts = svg.querySelectorAll<SVGGElement>('[data-gift-motion]')
    const shadows = svg.querySelectorAll<SVGEllipseElement>('[data-gift-shadow]')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer: ReturnType<typeof setTimeout> | undefined
    let animations: Animation[] = []

    /** Return every parcel and its anchored shadow to their resting styles. */
    function stop(): void {
      clearTimeout(timer)
      timer = undefined
      for (const animation of animations) animation.cancel()
      animations = []
    }

    /** Begin a fresh quiet interval only while the illustration is eligible to move. */
    function schedule(): void {
      if (document.hidden || motion.matches) return
      timer = setTimeout(play, 1_600 + Math.random() * 2_600)
    }

    /** Finish one bounded action before drawing the next independent pause. */
    function complete(): void {
      stop()
      schedule()
    }

    /** Draw a new gift and action independently for every event, including repeated choices. */
    function play(): void {
      timer = undefined
      if (document.hidden || motion.matches) return
      const index = Math.floor(Math.random() * gifts.length)
      const gift = gifts[index]
      const profile = GIFT_MOTIONS[Math.floor(Math.random() * GIFT_MOTIONS.length)]
      if (!gift || !profile) return
      const options = { duration: profile.duration, easing: 'ease-in-out' }
      animations = [gift.animate(profile.keyframes, options)]
      const shadow = shadows[index]
      if (profile.shadow && shadow) animations.push(shadow.animate(profile.shadow, options))
      timer = setTimeout(complete, profile.duration)
    }

    /** Cancel immediately when ineligible and restart with a new pause when eligible again. */
    function reconcile(): void {
      stop()
      schedule()
    }

    schedule()
    document.addEventListener('visibilitychange', reconcile)
    motion.addEventListener('change', reconcile)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', reconcile)
      motion.removeEventListener('change', reconcile)
    }
  }, [])

  return (
    <svg
      ref={scene}
      className={styles.scene}
      viewBox="0 0 180 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      data-testid="winter-tree"
    >
      <defs>
        <radialGradient id={`${id}-bough`} cx="29%" cy="12%" r="95%">
          <stop stopColor="#4e7567" />
          <stop offset="0.45" stopColor="#294e43" />
          <stop offset="0.78" stopColor="#15392f" />
          <stop offset="1" stopColor="#0c2425" />
        </radialGradient>
        <radialGradient id={`${id}-snow`} cx="33%" cy="9%" r="91%">
          <stop stopColor="#fffefa" />
          <stop offset="0.38" stopColor="#edf6fa" />
          <stop offset="0.68" stopColor="#c4d9e5" />
          <stop offset="0.88" stopColor="#8aabba" />
          <stop offset="1" stopColor="#587d91" />
        </radialGradient>
        <linearGradient id={`${id}-trunk`} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#7b7165" />
          <stop offset="0.5" stopColor="#4c5147" />
          <stop offset="1" stopColor="#263c36" />
        </linearGradient>
        <radialGradient id={`${id}-ground`}>
          <stop stopColor="#96b9cb" stopOpacity="0.36" />
          <stop offset="1" stopColor="#96b9cb" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-light`}>
          <stop stopColor="#fff8db" stopOpacity="0.95" />
          <stop offset="0.15" stopColor="#fff0c3" stopOpacity="0.7" />
          <stop offset="0.4" stopColor="#ffe4a7" stopOpacity="0.22" />
          <stop offset="0.7" stopColor="#ffdf9c" stopOpacity="0.06" />
          <stop offset="1" stopColor="#ffe0a2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-teal`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#608a7b" />
          <stop offset="0.45" stopColor="#365f56" />
          <stop offset="1" stopColor="#203e3c" />
        </linearGradient>
        <radialGradient id={`${id}-red`} cx="27%" cy="23%" r="78%">
          <stop stopColor="#e0aaa0" />
          <stop offset="0.3" stopColor="#b56c62" />
          <stop offset="0.68" stopColor="#8e4542" />
          <stop offset="1" stopColor="#482a2e" />
        </radialGradient>
        <radialGradient id={`${id}-gold`} cx="27%" cy="23%" r="78%">
          <stop stopColor="#f4e7c7" />
          <stop offset="0.3" stopColor="#cfbb8e" />
          <stop offset="0.68" stopColor="#9a845f" />
          <stop offset="1" stopColor="#514b3b" />
        </radialGradient>
        <linearGradient id={`${id}-drift`} x1="0.3" y1="0" x2="0.6" y2="1">
          <stop stopColor="#dfedf4" />
          <stop offset="0.6" stopColor="#95b2c5" stopOpacity="0.75" />
          <stop offset="1" stopColor="#7095ad" stopOpacity="0" />
        </linearGradient>
        {/* Object-bounding-box paint gives each separate pillow its own rounded light falloff. */}
        <g id={`${id}-pillows`}>
          <path d="M32 224c1-5 8-8 15-9 5-7 16-12 24-10 7 1 9 5 6 9-3 5-11 5-17 6-4 5-10 7-17 6-6 3-12 2-11-2Z" />
          <path d="M78 207c-1-6 3-12 11-12 7-2 12 2 16 7 6 1 10 6 8 10-3 5-9 5-14 2-8 1-16-1-21-7Z" />
          <path d="M112 220c-3-4-1-9 5-11 7-3 14 0 17 4 7 0 14 3 15 7 2 4-4 7-10 6-5 2-10 0-13-2-6 1-11 0-14-4Z" />
          <path d="M45 177c0-5 7-9 13-10 5-6 15-10 21-7 5 3 3 9-2 11-5 1-7 5-13 6-7 5-20 5-19 0Z" />
          <path d="M86 162c-1-5 3-10 9-10 6 0 10 5 15 6 4 1 8 5 6 9-2 4-7 4-12 2-7 2-16-2-18-7Z" />
          <path d="M112 178c-3-4 0-8 5-9 7-1 13 3 15 7 7 1 9 5 5 8-5 3-11 0-14-1-5 1-9-1-11-5Z" />
          <path d="M58 133c-2-4 3-8 8-9 5-7 12-10 17-7 4 3 1 8-3 11-3 4-6 6-11 6-6 3-10 3-11-1Z" />
          <path d="M88 118c0-5 4-8 9-6 4 1 7 5 9 7 6-1 12 3 12 7 0 5-7 6-11 3-8 1-18-4-19-11Z" />
          <path d="M67 94c-1-4 3-7 7-9 2-6 7-10 11-8 5 2 3 7 0 11-4 5-13 10-18 6Z" />
          <path d="M91 81c1-5 7-5 10-1 2 3 3 6 7 7 5 3 7 7 4 10-5 3-9-1-12-3-6 0-10-7-9-13Z" />
          <path d="M78 60c-2-3 2-7 5-9 0-6 4-10 8-8 4 1 4 6 2 10-2 6-10 11-15 7Z" />
          <path d="M86 31c1-6 3-12 5-16 2 7 1 12 4 17 3 4 1 9-3 10-5 0-8-5-6-11Z" />
        </g>
      </defs>

      <ellipse cx="91" cy="264" rx="88" ry="14" fill={`url(#${id}-ground)`} />
      <path
        d="M16 259c9-4 21-3 30-7 12-5 25-3 35-7 8-3 19-2 28 1 13 5 23 3 33 8 7 4 16 3 23 7-33 11-116 12-149-2Z"
        fill={`url(#${id}-drift)`}
      />
      <ellipse cx="91" cy="254" rx="35" ry="5" fill="#102a30" opacity="0.6" />
      <path d="m85 221-2 33c5 3 12 3 16 0l-4-33Z" fill={`url(#${id}-trunk)`} />

      <path
        d="M91 40c-10 40-22 58-14 87-13 19-17 36-11 52-11 20-17 41-12 61l35-8 35 10c8-30-9-44-13-66 6-19-6-34-11-50 6-27-4-55-9-86Z"
        fill="#081f22"
      />

      <g fill={`url(#${id}-bough)`}>
        <path d="M83 197c-10 7-24 14-39 18-8 3-13 11-23 18l10 1-7 8c15 1 22-2 33-6l-1 6c14 1 26-5 35-11 10 7 20 12 33 12l-1-6c10 6 24 7 36 3l-6-6 10-2c-12-7-20-18-31-22-17 0-27-5-38-15Z" />
        <path d="M82 154c-11 7-18 12-29 17-9 3-18 10-23 17l9 2-5 7c13 1 23-4 32-8l-1 7c10-2 18-7 25-12 11 9 17 10 27 11l-1-6c10 6 22 8 36 4l-7-6 9-1c-8-5-13-15-23-18-16-2-27-8-37-18Z" />
        <path d="M85 110c-8 8-18 13-28 17-6 3-11 10-17 15l10 1-4 6c10 1 17-5 25-8l-1 6c9-2 15-6 20-11 8 7 14 10 22 9l-1-4c8 4 17 6 28 2l-6-5 7-1c-8-6-10-12-19-14-12 0-23-9-29-15Z" />
        <path d="M88 73c-5 8-10 14-21 17-5 2-9 7-12 11l9-1-3 5c9-1 17-5 23-10l-1 5 10-6c7 7 14 9 23 8l-4-5 8-1c-5-6-10-8-15-9-7-3-10-10-12-16Z" />
        <path d="M90 30c-1 9-6 16-11 20l-4 5 6 1-4 6c6 1 11-3 15-7 4 5 8 7 15 6l-4-5 5-1c-7-7-11-16-12-24Z" />
      </g>

      <g stroke="#567e69" strokeWidth="0.75" strokeLinecap="round" opacity="0.62">
        <path d="m31 233 10-5m-5 8 11-7m-1 7 10-8m-1 9 10-8m-6 10 11-9m2 6 7-8m27 8-7-7m15 9-8-9m17 10-9-10m18 11-8-9m15 8-6-7m15 6-9-8" />
        <path d="m39 186 10-6m-4 10 10-8m-1 9 10-8m8 3 8-7m23 7-7-7m17 10-9-9m17 11-8-9m18 10-8-8m16 7-6-6" />
        <path d="m49 139 8-5m-3 9 9-7m-1 7 8-7m9 1 5-5m18 7-6-6m14 7-6-7m17 8-8-7m13 6-4-5" />
        <path d="m64 98 9-5m-3 7 8-6m19 2-5-5m13 6-6-6m-19-33 6-6m12 5-4-4" />
      </g>

      <path
        d="M80 56 Q93 78 106 59 M62 97 Q88 123 117 101 M46 143 Q89 183 134 146 M36 218 Q90 247 149 223"
        stroke="#c0b48a"
        strokeWidth="0.65"
        strokeLinecap="round"
        opacity="0.65"
      />
      <use href={`#${id}-pillows`} transform="translate(0 3.5)" fill="#041b22" opacity="0.65" />
      <use href={`#${id}-pillows`} fill={`url(#${id}-snow)`} />
      <g stroke="#fffefa" strokeWidth="0.8" strokeLinecap="round" opacity="0.7">
        <path d="M36 222c5-5 10-4 14-7s11-9 18-8m13-2c1-6 7-9 12-7m22 20c2-5 8-7 13-5M49 174c5-5 8-3 12-7l9-5m19-2c4-7 9-4 12-1M61 130l10-7m20-7c4-4 7 0 10 3M72 91l8-8m14-1 6 5M82 57l5-8" />
      </g>

      <g stroke="#a4a18b" strokeWidth="0.7">
        <path d="m96 76-1 4m-29 28-1 5m51 29-1 5m-55 35-1 6m48 28v6" />
      </g>
      <g fill={`url(#${id}-red)`}>
        <circle cx="95" cy="83" r="4" />
        <circle cx="65" cy="117" r="4.7" />
        <circle cx="107" cy="227" r="6" />
      </g>
      <g fill={`url(#${id}-gold)`}>
        <circle cx="115" cy="152" r="5.2" />
        <circle cx="59" cy="193" r="5.2" />
      </g>
      <g fill="#fff4dd" opacity="0.63">
        <circle cx="93.7" cy="81.4" r="0.7" />
        <circle cx="63.5" cy="115" r="0.8" />
        <circle cx="113.3" cy="150" r="0.9" />
        <circle cx="57.4" cy="191" r="0.9" />
        <circle cx="105" cy="224.7" r="1" />
      </g>

      <g className={styles.halos} fill={`url(#${id}-light)`}>
        <circle cx="93" cy="67.75" r="11" />
        <circle cx="75.19" cy="107" r="11" />
        <circle cx="102.69" cy="109" r="11" />
        <circle cx="58.95" cy="153.27" r="11" />
        <circle cx="89.5" cy="163.75" r="11" />
        <circle cx="120.54" cy="155.37" r="11" />
        <circle cx="52.31" cy="225.51" r="11" />
        <circle cx="91.25" cy="233.75" r="11" />
        <circle cx="131.41" cy="229.01" r="11" />
      </g>
      <g fill="#fff9e6" stroke="#ffe3a8" strokeWidth="0.55">
        <circle cx="93" cy="67.75" r="1.6" />
        <circle cx="75.19" cy="107" r="1.6" />
        <circle cx="102.69" cy="109" r="1.6" />
        <circle cx="58.95" cy="153.27" r="1.6" />
        <circle cx="89.5" cy="163.75" r="1.6" />
        <circle cx="120.54" cy="155.37" r="1.6" />
        <circle cx="52.31" cy="225.51" r="1.6" />
        <circle cx="91.25" cy="233.75" r="1.6" />
        <circle cx="131.41" cy="229.01" r="1.6" />
      </g>
      <g stroke="#fff6dd" strokeWidth="0.6" strokeLinecap="round" opacity="0.8">
        <path d="M93 63.75v8m-4-4h8M89.5 159.75v8m-4-4h8M52.31 221.51v8m-4-4h8" />
      </g>
      <path
        d="M64 254c11-2 16-1 25-1 10 0 20-3 28 0-8 5-41 6-53 1Z"
        fill="#d6e7f0"
        opacity="0.75"
      />

      <g data-winter-gift="red" transform="translate(38 258)">
        <ellipse data-gift-shadow className={styles.giftShadow} cx="14" cy="1" rx="19" ry="3.5" />
        <g data-gift-motion className={styles.gift}>
          <path d="M0-18h22V0H0Z" fill={`url(#${id}-red)`} />
          <path d="m22-18 6-4v18l-6 4Z" fill="#673d3e" />
          <path d="m0-18 6-4h22l-6 4Z" fill="#bd8779" />
          <path d="M9-18h4V0H9Zm13 8 6-4v4l-6 4ZM0-10h22v4H0Z" fill="#d4bd8c" />
          <path d="m9-18 6-4h4l-6 4Z" fill="#ecdbb2" />
          <path
            d="M12-21c-8-1-11-7-7-7 4-1 7 4 7 7 1-7 5-10 8-7s-3 7-8 7Z"
            stroke="#e4cfa1"
            strokeWidth="1.5"
          />
          <path d="m12-21-4 5m4-5 5 4" stroke="#c3a976" strokeWidth="1.5" />
        </g>
      </g>
      <g data-winter-gift="teal" transform="translate(119 260)">
        <ellipse data-gift-shadow className={styles.giftShadow} cx="12" cy="1" rx="17" ry="3" />
        <g data-gift-motion className={styles.gift}>
          <path d="M0-21h19V0H0Z" fill={`url(#${id}-teal)`} />
          <path d="m19-21 6-4v21l-6 4Z" fill="#203b38" />
          <path d="m0-21 6-4h19l-6 4Z" fill="#709283" />
          <path d="M8-21h3V0H8ZM0-12h19v3H0Zm19 0 6-4v3l-6 4Z" fill="#b88a79" />
          <path d="m8-21 6-4h3l-6 4Z" fill="#ddac95" />
          <path
            d="M10-24c-7-1-10-6-6-7 3-1 6 4 6 7 1-6 5-9 7-6 3 2-3 6-7 6Z"
            stroke="#d2a18d"
            strokeWidth="1.4"
          />
          <path d="m10-24-3 5m3-5 5 4" stroke="#a5776c" strokeWidth="1.4" />
        </g>
      </g>
      <g data-winter-gift="gold" transform="translate(81 266)">
        <ellipse data-gift-shadow className={styles.giftShadow} cx="13" cy="1" rx="18" ry="3" />
        <g data-gift-motion className={styles.gift}>
          <path d="M0-15h23V0H0Z" fill={`url(#${id}-gold)`} />
          <path d="m23-15 5-4v15l-5 4Z" fill="#7a7056" />
          <path d="m0-15 5-4h23l-5 4Z" fill="#ded2ad" />
          <path d="M10-15h4V0h-4ZM0-9h23v3H0Zm23 0 5-4v3l-5 4Z" fill="#865251" />
          <path d="m10-15 5-4h4l-5 4Z" fill="#b5786c" />
          <path
            d="M12-18c-8 0-11-6-7-7 4-1 7 4 7 7 1-6 5-9 8-6s-3 6-8 6Z"
            stroke="#a76d64"
            strokeWidth="1.5"
          />
          <path d="m12-18-3 5m3-5 5 4" stroke="#7d4849" strokeWidth="1.5" />
        </g>
      </g>
    </svg>
  )
}
