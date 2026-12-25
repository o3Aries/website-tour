import type { Rect, Size } from '@website-tour/geometry'

/** Viewport measurements used to position the tour layers, in CSS px. */
export interface Layout {
  /** Target bounds relative to the viewport, or `null` for a centered step. */
  target: Rect | null
  /** Measured size of the popover. */
  box: Size
  /** Visible width and height of the document viewport. */
  viewport: Size
}

/**
 * Report the first intersection with the viewport, accounting for clipping by scroll containers.
 * @param target - Element to watch.
 * @param enter - Called once when the connected target intersects. Requires `IntersectionObserver`.
 * @returns A stop function. Without `IntersectionObserver`, observation is a no-op.
 */
export function observeEntry(target: Element, enter: () => void) {
  if (typeof IntersectionObserver === 'undefined') return () => {}
  let active = true
  const observer = new IntersectionObserver(entries => {
    if (!active || !target.isConnected || !entries.some(entry => entry.isIntersecting)) return
    stop()
    enter()
  })
  function stop() {
    active = false
    observer.disconnect()
  }
  observer.observe(target)
  return stop
}

/**
 * Read the current layout without starting an observer.
 * @param target - Element to measure, or `null` for a centered step.
 * @param popover - Mounted panel to measure.
 * @returns A snapshot in viewport coordinates.
 */
export function measure(target: Element | null, popover: HTMLElement): Layout {
  // In quirks mode, the body reports the viewport height while html can span the whole page.
  const root = document.compatMode === 'BackCompat' ? document.body : document.documentElement
  return {
    target: target?.getBoundingClientRect() ?? null,
    box: popover.getBoundingClientRect(),
    viewport: { width: root.clientWidth, height: root.clientHeight },
  }
}

function sizeChanged(previous: Size | null, next: Size | null) {
  return previous?.width !== next?.width || previous?.height !== next?.height
}

function layoutChanged(previous: Layout, next: Layout) {
  const a = previous.target
  const b = next.target
  return a?.x !== b?.x || a?.y !== b?.y || sizeChanged(a, b) ||
    sizeChanged(previous.box, next.box) || sizeChanged(previous.viewport, next.viewport)
}

/**
 * Check the layout on each animation frame, including nested scrolls and CSS transforms.
 * @param target - Element to track, or `null` to watch only the panel and viewport sizes.
 * @param popover - Mounted panel whose size affects placement.
 * @param update - Called after a layout change or when the target is detached.
 * @returns A function that cancels further checks.
 */
export function observeLayout(target: Element | null, popover: HTMLElement, update: (layout: Layout) => void) {
  let previous = measure(target, popover)
  let frame = requestAnimationFrame(tick)
  function tick() {
    const next = measure(target, popover)
    frame = requestAnimationFrame(tick)
    if (layoutChanged(previous, next) || (target && !target.isConnected)) {
      previous = next
      update(next)
    }
  }
  return () => cancelAnimationFrame(frame)
}
