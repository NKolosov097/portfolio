export interface SnowballOrigin {
  x: number
  y: number
  diameter: number
}

/** Measures the transformed circle without the inflated bounds of its rotated SVG box. */
export const measureSnowball = (circle: SVGCircleElement): SnowballOrigin | null => {
  const matrix = circle.getScreenCTM()
  if (!matrix) return null
  const diameter = 2 * circle.r.baseVal.value * Math.hypot(matrix.a, matrix.b)
  if (diameter <= 0) return null
  const x = circle.cx.baseVal.value
  const y = circle.cy.baseVal.value
  return {
    x: matrix.a * x + matrix.c * y + matrix.e,
    y: matrix.b * x + matrix.d * y + matrix.f,
    diameter,
  }
}
