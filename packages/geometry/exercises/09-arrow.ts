import { getCenter, getRectIntersection, type Point, type Rect } from '../src/index.ts'

export type ArrowEndpoints = Readonly<{ start: Point; end: Point }>

/** 沿两个矩形的中心连线，找到相向的两个边界点。任一交点不存在时返回 null。 */
export function getArrowEndpoints(from: Rect, to: Rect): ArrowEndpoints | null {
  const fromCenter = getCenter(from)
  const toCenter = getCenter(to)

  const fromPoint = getRectIntersection(from, toCenter)
  const toPoint = getRectIntersection(to, fromCenter)

  if (!fromPoint || !toPoint) {
    return null
  }

  return {
    start: fromPoint,
    end: toPoint
  }
}
