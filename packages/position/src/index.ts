import { getCenter, type Rect, type Size } from '@website-tour/geometry'

/** Preferred side of the highlight for a popover. */
export type Placement = 'top' | 'bottom' | 'left' | 'right'
export type { Size } from '@website-tour/geometry'

/**
 * Expand a target rectangle equally on all sides.
 * @param rect - Original target bounds.
 * @param padding - Extra space per side in px. Negative values count as zero.
 * @returns A new rectangle enclosing the target.
 */
export function highlightRect(rect: Rect, padding: number): Rect {
  const pad = Math.max(0, padding)
  return { x: rect.x - pad, y: rect.y - pad, width: rect.width + 2 * pad, height: rect.height + 2 * pad }
}

/**
 * Try alternate sides before reducing the requested gap.
 * @param target - Highlight bounds in viewport coordinates, or `null` to center the popover.
 * @param box - Measured popover size in px.
 * @param viewport - Available viewport size in px.
 * @param preferred - First side to try. Defaults to `bottom`.
 * @param gap - Requested separation in px. Defaults to 84 when called directly.
 * @param margin - Minimum viewport edge clearance in px when space permits. Defaults to 12.
 * @returns The top-left coordinates and the chosen side, or `center` for a targetless step.
 */
export function placePopover(
  target: Rect | null, box: Size, viewport: Size, preferred: Placement = 'bottom', gap = 84, margin = 12,
) {
  const { width, height } = viewport
  if (!target) return { x: (width - box.width) / 2, y: (height - box.height) / 2, placement: 'center' as const }

  const room = {
    top: target.y - box.height - margin,
    bottom: height - target.y - target.height - box.height - margin,
    left: target.x - box.width - margin,
    right: width - target.x - target.width - box.width - margin,
  }
  const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const
  const sides: Placement[] = [preferred, opposite[preferred], 'bottom', 'top', 'right', 'left']
  const distance = Math.max(0, gap)
  const placement = sides.find(side => room[side] >= distance)
    ?? sides.reduce((best, side) => room[side] > room[best] ? side : best)
  const offset = Math.min(distance, Math.max(0, room[placement]))
  const center = getCenter(target)
  let x = center.x - box.width / 2
  let y = center.y - box.height / 2
  if (placement === 'left') x = target.x - offset - box.width
  if (placement === 'right') x = target.x + target.width + offset
  if (placement === 'top') y = target.y - offset - box.height
  if (placement === 'bottom') y = target.y + target.height + offset
  return {
    x: Math.max(margin, Math.min(x, width - margin - box.width)),
    y: Math.max(margin, Math.min(y, height - margin - box.height)),
    placement,
  }
}
