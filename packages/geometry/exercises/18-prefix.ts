import type { Point } from '../src/index.ts'
import { lerpPoint } from './13-lerp.ts'
import { quadraticPoint } from './14-quadratic.ts'
import { cubicPoint } from './15-cubic.ts'

/** 第 18 题 · 取原曲线从 0 到 t 的前段，0 ≤ t ≤ 1。 */
export function cubicPrefix(a: Point, b: Point, c: Point, d: Point, t: number):
  [start: Point, control1: Point, control2: Point, end: Point] {
  return [
    a,
    lerpPoint(a, b, t),
    quadraticPoint(a, b ,c ,t),
    cubicPoint(a, b, c, d, t)
  ]
}
