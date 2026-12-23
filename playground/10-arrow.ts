import type { ArrowEndpoints } from '../packages/geometry/exercises/09-arrow.ts'

/** 第 10 题：返回一条从 start 到 end 的 SVG 路径，作为 <path> 的 d 属性。 */
export function getArrowPath({ start, end }: ArrowEndpoints): string {
  return `M ${start.x} ${start.y} L ${end.x} ${end.y}`
}
