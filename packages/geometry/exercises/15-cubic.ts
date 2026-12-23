import type { Point } from '../src/index.ts'
import { lerpPoint } from './13-lerp.ts'
import { quadraticPoint } from './14-quadratic.ts'

/** 写法一：复用两次 quadraticPoint 和一次 lerpPoint。 */
export function cubicPoint(a: Point, b: Point, c: Point, d: Point, t: number): Point {
  const abc = quadraticPoint(a, b, c, t)
  const bcd = quadraticPoint(b, c, d, t)
  return lerpPoint(abc, bcd, t)
}

/** 写法二：只用 lerpPoint 逐层计算，复用中间结果。 */
export function cubicPointByLevels(a: Point, b: Point, c: Point, d: Point, t: number): Point {
  const ab = lerpPoint(a, b, t)
  const bc = lerpPoint(b, c, t)
  const cd = lerpPoint(c, d, t)

  // ABC 和 BCD 共用 BC 上的插值点。
  const abc = lerpPoint(ab, bc, t)
  const bcd = lerpPoint(bc, cd, t)

  return lerpPoint(abc, bcd, t)
}
