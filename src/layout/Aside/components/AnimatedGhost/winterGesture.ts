/** Length of the reversible hat removal, including the reach and rear withdrawal. */
const GESTURE_DURATION_MS = 1_200
/** The periodic correction retains the idle epoch when the hat is put back. */
const CORRECTION_DURATION_MS = 12_000
/** Resting wrist pose leaves the fingers pointing down behind the body. */
const HIDDEN_HAND = 'translate(-0.5px, 1px) rotate(180deg)'

interface IWinterElements {
  /** Permanent SVG root supplies the continuing idle clock. */
  ghost: SVGSVGElement
  /** Hat and crown clip share their view-box pivot. */
  hat: SVGGElement
  clip: SVGRectElement
  /** The reveal gate is stationary relative to the breathing body. */
  hand: SVGGElement
  reveal: SVGRectElement
  /** A filled silhouette hides accessories once they pass behind the ghost. */
  depth: SVGGElement
  /** A single carrier preserves exact hand contact throughout the lift and rear arc. */
  carry: SVGGElement
}

export interface IWinterGesture {
  /** Change direction without replacing the current gesture pose. */
  setWearing: (isWearing: boolean) => void
  /** Release animation and preference listeners on unmount. */
  cancel: () => void
}

/** Convert a hat matrix into the matching wrist matrix at brim-local contact (13.3, 4.8). */
function contactTransform(transform: string) {
  return new DOMMatrix()
    .translate(-14.1, -10)
    .translate(8, 4.55)
    .multiply(new DOMMatrix(transform === 'none' ? undefined : transform))
    .translate(-8, -4.55)
    .translate(-0.8, -5.2)
    .translate(14.1, 10)
    .toString()
}

/** Own only accessory tracks so appearance changes cannot restart the mascot's body motion. */
export function createWinterGesture(
  elements: IWinterElements,
  isInitiallyWearing: boolean,
): IWinterGesture {
  const { ghost, hat, clip, hand, reveal, depth, carry } = elements
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  const parts = [hat, clip, hand, reveal]
  let isWearing = isInitiallyWearing
  let isSettling = false
  let tracks: Animation[] = []
  const idleEpoch =
    Number(document.timeline.currentTime ?? 0) - Number(ghost.getAnimations()[0]?.currentTime ?? 0)

  /** Find the current CSS tracks again after a live reduced-motion change recreates them. */
  const correctionTracks = () =>
    parts.flatMap((part) =>
      part.getAnimations().filter((animation) => animation instanceof CSSAnimation),
    )

  /** Remove finished ownership only after the next pose has been captured or installed. */
  const cancelTracks = () => {
    for (const track of tracks) {
      track.onfinish = null
      track.cancel()
    }
    tracks = []
  }

  /** Rejoin a harmless phase of the continuing idle clock, postponing a correction already under way. */
  const resumeCorrection = () => {
    const idle = ghost
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSAnimation && animation.animationName.includes('winter-bob'),
      )
    const idleTime = Number(idle?.currentTime ?? 0)
    let cycleTime = idleTime % CORRECTION_DURATION_MS
    if (cycleTime + 1_620 >= CORRECTION_DURATION_MS * 0.65) cycleTime -= CORRECTION_DURATION_MS
    for (const animation of correctionTracks()) {
      animation.play()
      animation.currentTime = cycleTime
    }
    cancelTracks()
    isSettling = false
    ghost.dataset.winterState = 'wearing'
  }

  /** Give every finite track an inspectable ID and an identical local clock. */
  const animatePart = (
    part: SVGElement,
    name: string,
    frames: Keyframe[],
    duration = GESTURE_DURATION_MS,
  ) => {
    const animation = part.animate(frames, { duration, fill: 'both', easing: 'linear' })
    animation.id = `winter-gesture-${name}`
    animation.pause()
    animation.currentTime = 0
    tracks.push(animation)
    return animation
  }

  /** Normalize an interrupted slip gently before releasing the neutral periodic pose. */
  const settleWearing = () => {
    const hatPose = getComputedStyle(hat).transform
    const clipPose = getComputedStyle(clip).transform
    const handPose = getComputedStyle(hand).transform
    const handOpacity = getComputedStyle(hand).opacity
    const revealPose = getComputedStyle(reveal).transform
    cancelTracks()
    isSettling = true
    const settling = animatePart(hat, 'hat', [{ transform: hatPose }, { transform: 'none' }], 140)
    animatePart(clip, 'clip', [{ transform: clipPose }, { transform: 'none' }], 140)
    animatePart(
      hand,
      'hand',
      [
        { transform: handPose, opacity: handOpacity },
        { transform: HIDDEN_HAND, opacity: 0 },
      ],
      140,
    )
    animatePart(reveal, 'reveal', [{ transform: revealPose }, { transform: 'none' }], 140)
    animatePart(depth, 'depth', [{ opacity: 0 }, { opacity: 0 }], 140)
    animatePart(carry, 'carry', [{ transform: 'none' }, { transform: 'none' }], 140)
    settling.onfinish = resumeCorrection
    for (const track of tracks) track.play()
  }

  /** Capture a periodic correction before pausing it, then carry the gripped hat and wrist together. */
  const buildGesture = (isAtStowedEndpoint = false) => {
    const hatPose = isAtStowedEndpoint ? 'none' : getComputedStyle(hat).transform
    const clipPose = isAtStowedEndpoint ? 'none' : getComputedStyle(clip).transform
    const handPose = isAtStowedEndpoint ? HIDDEN_HAND : getComputedStyle(hand).transform
    const handOpacity = isAtStowedEndpoint ? '0' : getComputedStyle(hand).opacity
    const revealPose = isAtStowedEndpoint ? 'none' : getComputedStyle(reveal).transform
    for (const animation of correctionTracks()) animation.pause()
    cancelTracks()
    isSettling = false
    const lift = new DOMMatrix()
      .translate(0, -3)
      .multiply(new DOMMatrix(hatPose === 'none' ? undefined : hatPose))
      .toString()
    const carrying = [
      { transform: 'none', offset: 0 },
      { transform: 'none', offset: 0.3 },
      { transform: 'translateY(-3px)', offset: 0.48 },
      { transform: 'translate(14px, -2px) rotate(20deg)', offset: 0.66 },
      { transform: 'translate(12px, 7px) rotate(60deg) scale(0.4)', offset: 0.8 },
      { transform: 'translate(0, 4px) rotate(75deg) scale(0.2)', offset: 0.92 },
      { transform: 'translate(0, 4px) rotate(75deg) scale(0.2)', offset: 1 },
    ]
    animatePart(hat, 'hat', [
      { transform: hatPose, opacity: 1, offset: 0 },
      { transform: hatPose, opacity: 1, offset: 0.92 },
      { transform: hatPose, opacity: 0, offset: 1 },
    ])
    animatePart(carry, 'carry', carrying)
    animatePart(clip, 'clip', [
      { transform: clipPose, offset: 0 },
      { transform: clipPose, offset: 0.3 },
      { transform: lift, offset: 0.48 },
      { transform: 'translateY(-12px)', offset: 0.66 },
      { transform: 'translateY(-12px)', offset: 1 },
    ])
    animatePart(hand, 'hand', [
      { transform: handPose, opacity: handOpacity, offset: 0 },
      { transform: 'translate(1.8px, 1px) rotate(145deg)', opacity: 1, offset: 0.12 },
      { transform: 'translate(2.6px, -1.4px) rotate(65deg)', opacity: 1, offset: 0.2 },
      { transform: contactTransform(hatPose), opacity: 1, offset: 0.3 },
      { transform: contactTransform(hatPose), opacity: 1, offset: 0.92 },
      { transform: contactTransform(hatPose), opacity: 0, offset: 1 },
    ])
    animatePart(reveal, 'reveal', [
      { transform: revealPose, offset: 0 },
      { transform: 'translateX(0)', offset: 0.18, easing: 'steps(1, end)' },
      { transform: 'translateX(-23px)', offset: 0.2 },
      { transform: 'translateX(-23px)', offset: 1 },
    ])
    animatePart(depth, 'depth', [
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: 0.66 },
      { opacity: 1, offset: 0.67 },
      { opacity: 1, offset: 1 },
    ])
  }

  /** Endpoints never replay motion and always leave the mitten hidden. */
  const settleEndpoint = () => {
    if (isWearing) {
      cancelTracks()
      for (const animation of correctionTracks()) animation.pause()
      ghost.dataset.winterState = 'wearing'
    } else {
      buildGesture(true)
      for (const track of tracks) track.currentTime = GESTURE_DURATION_MS
      ghost.dataset.winterState = 'stowed'
    }
    isSettling = false
  }

  /** A preference change settles an active gesture and resumes correction at the existing idle epoch. */
  const handleMotionChange = () => {
    if (preference.matches) settleEndpoint()
    else {
      for (const animation of ghost.getAnimations({ subtree: true })) {
        if (
          animation instanceof CSSAnimation &&
          /winter-(bob|breathe|sway)/.test(animation.animationName)
        )
          animation.startTime = idleEpoch
      }
      if (isWearing) resumeCorrection()
      else for (const animation of correctionTracks()) animation.pause()
    }
  }

  ghost.dataset.winterState = isInitiallyWearing ? 'wearing' : 'stowed'
  if (!isInitiallyWearing || preference.matches) settleEndpoint()
  preference.addEventListener('change', handleMotionChange)

  return {
    /** Reverse at the shared time, including switches made before the first animation frame. */
    setWearing(nextIsWearing) {
      if (nextIsWearing === isWearing) return
      isWearing = nextIsWearing
      if (preference.matches) {
        settleEndpoint()
        return
      }
      if (tracks.length === 0 || isSettling) buildGesture()
      const sharedTime = tracks[0].currentTime
      const endpoint = isWearing ? 0 : GESTURE_DURATION_MS
      if (Number(sharedTime) === endpoint) {
        if (isWearing) settleWearing()
        else ghost.dataset.winterState = 'stowed'
        return
      }
      ghost.dataset.winterState = isWearing ? 'putting-on' : 'taking-off'
      tracks[0].onfinish = () => {
        if (isWearing) settleWearing()
        else ghost.dataset.winterState = 'stowed'
      }
      for (const track of tracks) {
        track.currentTime = sharedTime
        track.playbackRate = isWearing ? -1 : 1
        track.play()
      }
    },
    /** Stop owned work without changing any unrelated animation. */
    cancel() {
      cancelTracks()
      preference.removeEventListener('change', handleMotionChange)
    },
  }
}
