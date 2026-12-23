import { animate, easeInOut, type Easing } from '@website-tour/animation'
import type { Rect } from '@website-tour/geometry'
import { createLayer, svg } from '@website-tour/shared'

export interface MaskOptions {
  color?: string
  ring?: string
  radius?: number
  allowInteraction?: boolean
  delay?: number
  duration?: number
  easing?: Easing
}

function sameRect(a: Rect | null, b: Rect | null) {
  if (a === b) return true
  if (!a || !b) return false
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

function interpolateRect(from: Rect, to: Rect, t: number): Rect {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    width: from.width + (to.width - from.width) * t,
    height: from.height + (to.height - from.height) * t,
  }
}

function roundedRect({ x, y, width: w, height: h }: Rect, radius: number) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2))
  return [
    'M', x + r, y, 'H', x + w - r, 'q', r, 0, r, r,
    'V', y + h - r, 'q', 0, r, -r, r, 'H', x + r, 'q', -r, 0, -r, -r,
    'V', y + r, 'q', 0, -r, r, -r, 'Z',
  ].join(' ')
}

/** 镂空部分和描边共享同一条路径，无须改动目标元素的层级。 */
export function createMask(container: HTMLElement, onBackdrop?: () => void) {
  const element = createLayer('mask')
  const shade = svg('path', { 'fill-rule': 'evenodd', 'pointer-events': 'fill' })
  const hole = svg('path', { fill: 'transparent', 'stroke-width': '2' })
  element.append(shade, hole)
  container.append(element)
  shade.onclick = () => onBackdrop?.()

  // undefined 表示首次绘制，null 表示当前是完整遮罩。
  let current: Rect | null | undefined
  let stop: (() => void) | undefined

  function drawPath(target: Rect | null, radius?: number) {
    current = target
    const cutout = target ? roundedRect(target, radius ?? 12) : ''
    const { clientWidth: w, clientHeight: h } = element
    shade.setAttribute('d', 'M0 0H' + w + 'V' + h + 'H0Z ' + cutout)
    hole.setAttribute('d', cutout)
  }

  function applyStyle(options: MaskOptions) {
    shade.setAttribute('fill', options.color ?? 'rgba(15, 22, 45, .62)')
    hole.setAttribute('stroke', options.ring ?? '#fff')
    hole.style.pointerEvents = options.allowInteraction ? 'none' : 'fill'
  }

  function centerPoint(): Rect {
    return { x: element.clientWidth / 2, y: element.clientHeight / 2, width: 0, height: 0 }
  }

  function update(target: Rect | null, options: MaskOptions = {}) {
    stop?.()
    stop = undefined
    drawPath(target, options.radius)
    applyStyle(options)
  }

  /** 新过渡从上一帧的实际位置开始。无高亮时，矩形收拢为视口中心的一个点。 */
  function transitionTo(
    target: Rect | null, options: MaskOptions = {}, onFinish?: () => void, readTarget?: () => Rect,
  ) {
    const from = current
    if (from === undefined || sameRect(from, target)) {
      update(target, options)
      onFinish?.()
      return
    }

    stop?.()
    applyStyle({ ...options, allowInteraction: false })
    const easing = options.easing ?? easeInOut
    const duration = options.duration ?? (target ? 320 : 480)
    const radius = options.radius
    if (options.delay) drawPath(from, radius)
    let finished = false
    const cancel = animate(duration, progress => {
      // 起点和动画进度保持不变，滚动时只更新终点。
      const destination = readTarget?.() ?? target
      if (progress === 1) {
        finished = true
        stop = undefined
        drawPath(destination, options.radius)
        applyStyle(options)
        onFinish?.()
        return
      }
      const start = from ?? centerPoint()
      const end = destination ?? centerPoint()
      const t = Math.max(0, Math.min(1, easing(progress)))
      drawPath(interpolateRect(start, end, t), radius)
    }, undefined, options.delay)
    // 即时完成时，回调可能已经开始了下一次过渡。
    if (!finished) stop = cancel
  }

  return {
    element,
    /** 当前画面上的矩形，包括过渡中的中间帧。 */
    get current() { return current ?? null },
    update,
    transitionTo,
    destroy() {
      stop?.()
      shade.onclick = null
      element.remove()
    },
  }
}
