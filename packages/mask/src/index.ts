import { animate, easeInOut, type Easing } from '@website-tour/animation'
import type { Rect } from '@website-tour/geometry'
import { createLayer, svg } from '@website-tour/shared'

/** Appearance, interaction, and transition settings for a viewport mask. */
export interface MaskOptions {
  /** Backdrop fill color. Defaults to `rgba(15, 22, 45, .62)`. */
  color?: string
  /** SVG stroke around the cutout. Defaults to `#fff`. Use `none` to hide the outline. */
  ring?: string
  /** Corner radius in px, capped at half the shorter side. Defaults to 12. */
  radius?: number
  /**
   * Let pointer input pass through the cutout once it settles. Defaults to `false`.
   * In a tour, this also includes the target in the Tab order.
   */
  allowInteraction?: boolean
  /**
   * Delay in ms before moving the cutout. Defaults to 0 standalone.
   * A tour waits 60 ms by default when animating toward a target.
   */
  delay?: number
  /** Transition duration in ms. Defaults to 320 for a target or 480 when closing the cutout. */
  duration?: number
  /** Maps transition progress to the cutout position and size. Defaults to `easeInOut`. */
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

/**
 * Mount an SVG backdrop with an optional cutout. Call `update()` to paint the initial state.
 * @param container - Element that will contain the fixed SVG layer.
 * @param onBackdrop - Called when the user clicks the shaded area outside the cutout.
 * @returns The mask layer and methods for drawing, animating, and removing it.
 */
export function createMask(container: HTMLElement, onBackdrop?: () => void) {
  const element = createLayer('mask')
  const shade = svg('path', { 'fill-rule': 'evenodd', 'pointer-events': 'fill' })
  const hole = svg('path', { fill: 'transparent', 'stroke-width': '2' })
  element.append(shade, hole)
  container.append(element)
  shade.onclick = () => onBackdrop?.()

  // Undefined marks an unpainted mask. Null represents a full backdrop.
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

  // The first paint and unchanged bounds complete synchronously.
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
      // Keep the original start and progress while tracking a moving destination.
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
    // An immediate completion callback may already have started another transition.
    if (!finished) stop = cancel
  }

  return {
    /** SVG layer containing the backdrop and cutout outline. */
    element,
    /** Cutout bounds for the current frame, or `null` when no cutout is visible. */
    get current() { return current ?? null },
    /**
     * Cancel any transition and paint immediately.
     * @param target - Viewport bounds of the cutout, or `null` for a full backdrop.
     * @param options - Fill, outline, radius, and interaction settings.
     */
    update,
    /**
     * Animate from the current frame. The first paint is immediate.
     * @param target - Destination bounds, or `null` to shrink the cutout to the viewport center.
     * @param options - Appearance and timing for this transition.
     * @param onFinish - Called on completion, including immediate updates. Cancellation skips it.
     * @param readTarget - Optional per-frame measurement of a moving destination.
     */
    transitionTo,
    /** Stop the transition, detach the click handler, and remove the SVG layer. */
    destroy() {
      stop?.()
      shade.onclick = null
      element.remove()
    },
  }
}
