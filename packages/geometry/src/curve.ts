import type { Point } from './index.ts'

export type Cubic = readonly [Point, Point, Point, Point]

function lerp(a: Point, b: Point, t: number): Point {
  if (t === 0) return a
  if (t === 1) return b
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

/** 第 15–18 题的合并版本。六次插值同时得到前段曲线和尖端的旋转角度。 */
export function curveFrame([a, b, c, d]: Cubic, progress: number): {
  prefix: Cubic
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
