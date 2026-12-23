import type { Rect, Size } from '@website-tour/geometry'

export interface Layout {
  target: Rect | null
  box: Size
  viewport: Size
}

/** 目标首次进入可见区域时触发一次，裁剪范围包含嵌套滚动容器。 */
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

export function measure(target: Element | null, popover: HTMLElement): Layout {
  // 兼容模式下 html.clientHeight 可能是整页高度，视口尺寸由 body 提供。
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

/** 只在引导显示时读取两个矩形，也能跟随嵌套滚动和 transform 动画。 */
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
