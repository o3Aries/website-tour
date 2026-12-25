import type { Point } from './index.ts'

/** A cubic Bézier curve defined by a start point, two control points, and an end point. */
export type Cubic = readonly [Point, Point, Point, Point]

/** Interpolate between two points, preserving the exact endpoints at 0 and 1. */
function lerp(a: Point, b: Point, t: number): Point {
  if (t === 0) return a
  if (t === 1) return b
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

/**
 * Split a cubic Bézier curve and compute the tangent direction at the split.
 * @param curve - Four ordered points defining the cubic Bézier curve.
 * @param progress - Curve parameter clamped to [0, 1]. Equal increments can cover different distances.
 * @returns The leading segment and its terminal tangent angle.
 */
export function curveFrame([a, b, c, d]: Cubic, progress: number): {
  /** Control points for the segment from the start to the current parameter. */
  prefix: Cubic
  /** Clockwise degrees from the positive x-axis in screen space, or `null` when the derivative vanishes. */
  angle: number | null
} {
  const t = Math.max(0, Math.min(1, progress))
  const e = lerp(a, b, t)
  const f = lerp(b, c, t)
  const g = lerp(c, d, t)
  const h = lerp(e, f, t)
  const i = lerp(f, g, t)
  const r = lerp(h, i, t)
  const dx = i.x - h.x
  const dy = i.y - h.y

  return {
    prefix: [a, e, h, r],
    angle: dx === 0 && dy === 0 ? null : Math.atan2(dy, dx) * 180 / Math.PI,
  }
}
