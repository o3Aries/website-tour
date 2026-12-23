import { getVector, scale, translate, type Point } from '../src/index.ts'

/** 第 13 题：从 a 走向 b，返回进度为 t 时的位置。t 在 0 到 1 之间。 */
export function lerpPoint(a: Point, b: Point, t: number): Point {
  // 端点坐标已知，直接复制。浮点运算 a + (b - a) 可能无法精确还原 b。
  if (t === 0) return { x: a.x, y: a.y }
  if (t === 1) return { x: b.x, y: b.y }

  const vector = getVector(a, b)
  const offset = scale(vector, t)
  return translate(a, offset)
}
