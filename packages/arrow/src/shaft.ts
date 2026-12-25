import { curveFrame, getDistance, type Cubic } from '@website-tour/geometry'

/**
 * Shorten the shaft along the original curve without moving the arrowhead.
 * @param curve - Visible portion of the cubic curve, ending at the tip.
 * @param inset - Desired straight-line distance from the tip in px.
 * @returns The trimmed curve, or `null` if the inset covers the entire span.
 */
export function trimShaft(curve: Cubic, inset: number): Cubic | null {
  if (inset <= 0) return curve
  const [a, b, c, tip] = curve
  if (getDistance(a, tip) <= inset) return null

  // Search using displacement from the tip to avoid rebuilding control points and angles at every iteration.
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
