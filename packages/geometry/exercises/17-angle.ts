import type { Vector } from '../src/index.ts'

/** 第 17 题 · 将方向换成 SVG 旋转角度。向右为 0°，顺时针为正。 */
export function getArrowAngle(direction: Vector | null): number | null {
  if (!direction) return null
  const {x, y} = direction
  if (x === 0 && y === 0) return null
  const rotate = Math.atan2(y, x) * (180 / Math.PI)
  return rotate
}
