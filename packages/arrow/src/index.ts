import {
  curveFrame, getCenter, getDistance, getMagnitude, getRectIntersection, getVector, moveTowards,
  type Cubic, type Point, type Rect,
} from '@website-tour/geometry'
import { createLayer, svg } from '@website-tour/shared'
import { animate, type Easing } from '@website-tour/animation'
import { trimShaft } from './shaft.ts'

export interface ArrowOptions {
  color?: string
  width?: number
  dash?: string
  duration?: number
  easing?: Easing
  gapStart?: number
  gapEnd?: number
  /** 两个控制点沿法向偏移的像素，0 为直线。 */
  bend?: number
  controls?: (start: Point, end: Point) => readonly [Point, Point]
  /** 局部坐标中的箭头朝右，尖端在 (width, height / 2)。 */
  head?: (width: number, height: number) => string
  headWidth?: number
  headHeight?: number
  /** 线身末端与尖端的距离，默认收进箭头宽度的一半。 */
  headInset?: number
}

function overlapOrTouch(a: Rect, b: Rect) {
  return a.x <= b.x + b.width && b.x <= a.x + a.width &&
    a.y <= b.y + b.height && b.y <= a.y + a.height
}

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
  // 沿垂直于 AD 的单位向量，将两个控制点偏移同样的距离。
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

/** 单独使用时，传入两个 getBoundingClientRect() 的返回值即可。 */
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
      // 起笔时随线段长大，避免箭头尾部退进气泡里。
      const scale = width > 0 ? Math.min(1, getDistance(prefix[0], tip) / width) : 1
      head.setAttribute('transform',
        `translate(${tip.x} ${tip.y}) rotate(${angle ?? 0}) scale(${scale}) translate(${-width} ${-height / 2})`)
    }, options.easing)
  }

  return {
    element,
    update,
    destroy() {
      stop?.()
      element.remove()
    },
  }
}
