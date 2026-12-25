import {
  curveFrame, getCenter, getDistance, getMagnitude, getRectIntersection, getVector, moveTowards,
  type Cubic, type Point, type Rect,
} from '@website-tour/geometry'
import { createLayer, svg } from '@website-tour/shared'
import { animate, type Easing } from '@website-tour/animation'
import { trimShaft } from './shaft.ts'

/** Style, geometry, and animation settings for an SVG arrow. */
export interface ArrowOptions {
  /** CSS color shared by the shaft and head. Defaults to `#fff`. */
  color?: string
  /** Shaft stroke width in px. Defaults to 3. */
  width?: number
  /** SVG `stroke-dasharray` value, for example `6 5`. Omit for a solid line. */
  dash?: string
  /** Draw duration in ms. Defaults to 420. Set to 0 for an instant arrow. */
  duration?: number
  /** Maps elapsed progress to the Bézier parameter. Defaults to linear interpolation. */
  easing?: Easing
  /** Distance in px from the source edge to the start of the shaft. Defaults to 5. */
  gapStart?: number
  /** Distance in px from the arrow tip to the target edge. Defaults to 5. */
  gapEnd?: number
  /**
   * Signed perpendicular offset of both control points in px. Use 0 for a straight line.
   * Defaults to 42% of the distance between the adjusted endpoints, capped at 34 px.
   */
  bend?: number
  /**
   * Override `bend` by supplying the two interior control points of a cubic Bézier curve.
   * @param start - Source point after applying `gapStart`.
   * @param end - Tip position after applying `gapEnd`.
   * @returns Control points in order from source to target.
   */
  controls?: (start: Point, end: Point) => readonly [Point, Point]
  /**
   * Build the SVG path for a right-facing head. Place the tip at `(width, height / 2)`.
   * @param width - Local head width in px.
   * @param height - Local head height in px.
   * @returns SVG path data for the `d` attribute. An empty string hides the head.
   */
  head?: (width: number, height: number) => string
  /** Width of the arrowhead in px. Defaults to 16. */
  headWidth?: number
  /** Height of the arrowhead in px. Defaults to 13. */
  headHeight?: number
  /**
   * Straight-line distance in px from the shaft endpoint to the tip.
   * Defaults to half the larger of `headWidth` and `width`. Set to 0 to draw the shaft to the tip.
   */
  headInset?: number
}

function overlapOrTouch(a: Rect, b: Rect) {
  return a.x <= b.x + b.width && b.x <= a.x + a.width &&
    a.y <= b.y + b.height && b.y <= a.y + a.height
}

/**
 * Connect the facing edges of two rectangles with a cubic Bézier curve.
 * @param from - Source rectangle in the same coordinate system as `to`.
 * @param to - Destination rectangle.
 * @param options - Endpoint gaps and curve controls.
 * @returns Four Bézier points, or `null` for invalid, touching, overlapping, or insufficiently separated rectangles.
 */
export function connectRects(from: Rect, to: Rect, options: ArrowOptions = {}): Cubic | null {
  if (overlapOrTouch(from, to)) return null

  const start = getRectIntersection(from, getCenter(to))
  const end = getRectIntersection(to, getCenter(from))
  if (!start || !end) return null

  const gapStart = Math.max(0, options.gapStart ?? 5)
  const gapEnd = Math.max(0, options.gapEnd ?? 5)
  if (getDistance(start, end) <= gapStart + gapEnd) return null

  const a = moveTowards(start, end, gapStart)
  const d = moveTowards(end, start, gapEnd)
  if (options.controls) {
    const [b, c] = options.controls(a, d)
    return [a, b, c, d]
  }

  const direction = getVector(a, d)
  const length = getMagnitude(direction)
  const bend = options.bend ?? Math.min(34, length * 0.42)
  // Offset both control points along the same unit normal.
  const offsetX = -direction.y / length * bend
  const offsetY = direction.x / length * bend
  const control = (t: number) => ({
    x: a.x + direction.x * t + offsetX,
    y: a.y + direction.y * t + offsetY,
  })
  return [a, control(1 / 3), control(2 / 3), d]
}

function defaultHead(width: number, height: number) {
  const mid = height / 2
  return `M0 0L${width} ${mid}L0 ${height}L${width / 5} ${mid}Z`
}

/**
 * Mount an SVG arrow layer. Call `update()` to draw the first arrow.
 * @param container - Element that will contain the fixed SVG layer.
 * @returns The layer, a drawing method, and a cleanup method.
 */
export function createArrow(container: HTMLElement) {
  const element = createLayer('arrow')
  const line = svg('path', { fill: 'none', 'stroke-linecap': 'round' })
  const head = svg('path')
  element.append(line, head)
  container.append(element)
  let stop: (() => void) | undefined

  function update(from: Rect, to: Rect, options: ArrowOptions = {}, play = true) {
    stop?.()
    const curve = connectRects(from, to, options)
    element.style.display = curve ? 'block' : 'none'
    if (!curve) return
    const color = options.color ?? '#fff'
    const width = options.headWidth ?? 16
    const height = options.headHeight ?? 13
    const stroke = options.width ?? 3
    const shape = (options.head ?? defaultHead)(width, height)
    const inset = options.headInset ?? Math.max(width / 2, stroke / 2)
    line.setAttribute('stroke', color)
    line.setAttribute('stroke-width', String(stroke))
    line.setAttribute('stroke-dasharray', options.dash || 'none')
    head.setAttribute('fill', color)
    head.setAttribute('d', shape)

    const duration = play ? options.duration ?? 420 : 0
    stop = animate(duration, t => {
      const { prefix, angle } = curveFrame(curve, t)
      const tip = prefix[3]
      const visible = angle !== null && t > 0 && !!shape
      const shaft = visible ? trimShaft(prefix, inset) : prefix
      if (shaft && t > 0) {
        const [a, b, c, d] = shaft
        line.setAttribute('d', ['M', a.x, a.y, 'C', b.x, b.y, c.x, c.y, d.x, d.y].join(' '))
      } else {
        line.removeAttribute('d')
      }
      head.style.visibility = visible ? 'visible' : 'hidden'
      // Scale the head up as the shaft grows so it stays clear of the popover.
      const scale = width > 0 ? Math.min(1, getDistance(prefix[0], tip) / width) : 1
      head.setAttribute('transform',
        `translate(${tip.x} ${tip.y}) rotate(${angle ?? 0}) scale(${scale}) translate(${-width} ${-height / 2})`)
    }, options.easing)
  }

  return {
    /** SVG layer attached to the container. */
    element,
    /**
     * Replace the current arrow. Pass two `getBoundingClientRect()` results to connect DOM elements.
     * @param from - Source rectangle in viewport coordinates.
     * @param to - Destination rectangle in viewport coordinates.
     * @param options - Shape, stroke, gaps, and animation settings.
     * @param play - Replay the draw animation by default. Pass `false` when tracking layout changes.
     */
    update,
    /** Cancel any active animation and remove the SVG layer. */
    destroy() {
      stop?.()
      element.remove()
    },
  }
}
