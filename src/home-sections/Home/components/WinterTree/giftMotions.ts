interface GiftMotion {
  duration: number
  keyframes: Keyframe[]
  shadow?: Keyframe[]
}

export const GIFT_MOTIONS: readonly GiftMotion[] = [
  {
    duration: 850,
    keyframes: [
      { transform: 'none', offset: 0 },
      { transform: 'scale(1.06, 0.9)', offset: 0.16 },
      { transform: 'translateY(-10px) rotate(-4deg) scale(0.98, 1.03)', offset: 0.5 },
      { transform: 'scale(1.08, 0.88)', offset: 0.8 },
      { transform: 'none', offset: 1 },
    ],
    shadow: [
      { transform: 'none', opacity: 0.45, offset: 0 },
      { transform: 'none', opacity: 0.45, offset: 0.16 },
      { transform: 'scale(0.65, 0.8)', opacity: 0.2, offset: 0.5 },
      { transform: 'scale(1.08, 1)', opacity: 0.5, offset: 0.8 },
      { transform: 'none', opacity: 0.45, offset: 1 },
    ],
  },
  {
    duration: 600,
    keyframes: [
      { transform: 'none' },
      { transform: 'translateX(-1.8px) rotate(-3deg)' },
      { transform: 'translateX(1.8px) rotate(3deg)' },
      { transform: 'translateX(-1.5px) rotate(-2.5deg)' },
      { transform: 'translateX(1.5px) rotate(2.5deg)' },
      { transform: 'translateX(-0.8px) rotate(-1deg)' },
      { transform: 'translateX(0.8px) rotate(1deg)' },
      { transform: 'none' },
    ],
  },
  {
    duration: 1_100,
    keyframes: [
      { transform: 'none' },
      { transform: 'rotate(-9deg)' },
      { transform: 'rotate(8deg)' },
      { transform: 'rotate(-5deg)' },
      { transform: 'rotate(3deg)' },
      { transform: 'none' },
    ],
  },
]
