import { getCenter, type Rect, type Size } from '@website-tour/geometry'

export type Placement = 'top' | 'bottom' | 'left' | 'right'
export type { Size } from '@website-tour/geometry'

export function highlightRect(rect: Rect, padding: number): Rect {
  const pad = Math.max(0, padding)
  return { x: rect.x - pad, y: rect.y - pad, width: rect.width + 2 * pad, height: rect.height + 2 * pad }
}

/** 所有坐标均相对于视口。优先保留气泡与目标之间的间距，放不下才缩短。 */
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
