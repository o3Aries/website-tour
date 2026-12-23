import { getDistance, getMagnitude, getVector, moveTowards, normalize } from '../src/index.ts'
import type { ArrowEndpoints } from './09-arrow.ts'

export type ArrowGap = Readonly<{
  start: number
  end: number
}>

/** 第 11 题：沿线段从两端向内收缩。两端间距之和达到或超过原长度时返回 null。 */
export function applyArrowGap(
  endpoints: ArrowEndpoints,
  gap: ArrowGap
): ArrowEndpoints | null {
  const { start, end } = endpoints
  const { start: gapStart, end: gapEnd }  = gap
  const totalDistance = getDistance(start, end)

  if (totalDistance <= (gapStart + gapEnd)) {
    return null
  }

  return {
    start: moveTowards(start, end, gapStart),
    end: moveTowards(end, start, gapEnd)
  }
}
