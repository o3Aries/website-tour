import { curveFrame, getDistance, type Cubic } from '@website-tour/geometry'

/** 只截短线身。沿原曲线找落在箭头内部的终点，保留整条曲线的形状。 */
export function trimShaft(curve: Cubic, inset: number): Cubic | null {
  if (inset <= 0) return curve
  const [a, b, c, tip] = curve
  if (getDistance(a, tip) <= inset) return null

  // 二分时只求当前点相对尖端的位移，避免每轮都构造控制点和计算旋转角。
  let low = 0
  let high = 1
  let t = 0
  for (let i = 0; i < 16; i++) {
    t = (low + high) / 2
    const s = 1 - t
    const wa = s * s * s
    const wb = 3 * s * s * t
    const wc = 3 * s * t * t
    const dx = wa * (a.x - tip.x) + wb * (b.x - tip.x) + wc * (c.x - tip.x)
    const dy = wa * (a.y - tip.y) + wb * (b.y - tip.y) + wc * (c.y - tip.y)
    const distance = Math.hypot(dx, dy)
    if (Math.abs(distance - inset) < 0.01) break
    if (distance < inset) high = t
    else low = t
  }
  return curveFrame(curve, t).prefix
}
