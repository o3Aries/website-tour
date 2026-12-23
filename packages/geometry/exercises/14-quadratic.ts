import type { Point } from '../src/index.ts'
import { lerpPoint } from './13-lerp.ts'

/** 第 14 题：A 是起点，B 是控制点，C 是终点。t 的范围为 0 到 1。 */
export function quadraticPoint(a: Point, b: Point, c: Point, t: number): Point {
  // TODO：复用 lerpPoint。先求出 P 和 Q，再用同一个 t 找到 R。
  const firstPoint = lerpPoint(a, b, t)
  const secondaryPoint = lerpPoint(b, c, t)

  return lerpPoint(firstPoint, secondaryPoint, t)
}
