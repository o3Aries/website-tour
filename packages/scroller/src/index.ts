import { animate, easeInOut, type Easing } from '@website-tour/animation'
import { plan, type Alignment } from './plan.ts'

/** How to bring an element into view across nested scroll containers. */
export interface ScrollOptions {
  /** Animate by default (`smooth`). Use `instant` to jump directly to the destination. */
  behavior?: 'smooth' | 'instant'
  /** Vertical alignment. The default `smart` keeps fully visible targets in place and otherwise aims to center them. */
  block?: Alignment
  /** Horizontal alignment. Defaults to `nearest` to minimize horizontal movement. */
  inline?: ScrollLogicalPosition
  /**
   * Extra clearance in px per side, added to CSS `scroll-margin`. Defaults to 0.
   * A tour also reserves its highlight padding plus 12 px.
   */
  margin?: number
  /** Smooth scroll duration in ms. Defaults to 400. Use 0 for immediate positioning. */
  duration?: number
  /** Maps elapsed progress to scroll progress across all containers. Defaults to `easeInOut`. */
  easing?: Easing
}

/**
 * `finished` includes targets already in view. `cancelled` means a stop or replacement.
 * `missing` means the target is detached or has no layout box.
 */
export type ScrollResult = 'finished' | 'cancelled' | 'missing'

/**
 * Create an independent scroller. A new request cancels the previous one on this instance.
 * @returns Controls for scrolling, cancellation, and checking whether a request is active.
 */
export function createScroller() {
  let cancelCurrent: (() => void) | undefined

  function cancel() {
    cancelCurrent?.()
  }

  function scrollTo(target: Element, options: ScrollOptions = {}): Promise<ScrollResult> {
    cancel()
    if (!target.isConnected || !target.getClientRects().length) return Promise.resolve('missing')
    const { block = 'smart', inline = 'nearest', margin = 0, easing = easeInOut } = options
    const measure = () => plan(target, block, inline, Math.max(0, margin))
    const moves = measure()
    if (!moves.length) return Promise.resolve('finished')
    const duration = options.behavior === 'instant' ? 0 : options.duration ?? 400

    function apply(frames: typeof moves, progress: number) {
      for (const { container, x, y, dx, dy } of frames) {
        container.scrollTo({ left: x + dx * progress, top: y + dy * progress, behavior: 'instant' })
      }
    }

    return new Promise((resolve, reject) => {
      let stop: (() => void) | undefined
      function finish(result: ScrollResult) {
        stop?.()
        cancelCurrent = undefined
        resolve(result)
      }
      const abort = () => finish('cancelled')
      cancelCurrent = abort
      let animated = false
      stop = animate(duration, t => {
        if (t === 0) {
          animated = true
          return
        }
        if (!target.isConnected || !target.getClientRects().length) return finish('missing')
        try {
          const progress = t === 1 ? 1 : Math.min(1, Math.max(0, easing(t)))
          if (cancelCurrent !== abort) return
          apply(moves, progress)
          if (t === 1) {
            // Measure again after scrolling in case late-loading content shifted the target.
            if (animated) apply(measure(), 1)
            finish('finished')
          }
        } catch (error) {
          stop?.()
          if (cancelCurrent === abort) cancelCurrent = undefined
          reject(error)
        }
      })
    })
  }

  return {
    /**
     * Bring a target into view from the current scroll positions.
     * @param target - Mounted element with a layout box.
     * @param options - Alignment, clearance, and animation settings.
     * @returns A promise resolving to `finished`, `cancelled`, or `missing`.
     */
    scrollTo,
    /** Stop at the current position and resolve the active request with `cancelled`. */
    cancel,
    /** Whether a scroll request is still in progress. */
    get running() { return !!cancelCurrent }
  }
}

/** Scroll controls returned by `createScroller`. */
export type Scroller = ReturnType<typeof createScroller>
