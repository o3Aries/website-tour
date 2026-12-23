import { createController, type EndReason } from '@website-tour/controller'
import { createArrow, type ArrowOptions } from '@website-tour/arrow'
import { createMask, type MaskOptions } from '@website-tour/mask'
import { createPopover, fadeInPopover, type PopoverContent, type Popover, type PopoverOptions } from '@website-tour/popover'
import { highlightRect, placePopover, type Placement } from '@website-tour/position'
import { measure, observeEntry, observeLayout, type Layout } from '@website-tour/observer'
import { createScroller, type ScrollOptions } from '@website-tour/scroller'
import { isEditing, moveFocus } from './keyboard.ts'
import { lockScroll } from './scroll-lock.ts'

export type Target = string | Element | (() => Element | null)
interface StepOptions {
  placement?: Placement
  gap?: number
  padding?: number
  arrow?: ArrowOptions | false
  mask?: MaskOptions | false
  popover?: PopoverOptions
  accent?: string
  scrollIntoView?: boolean | ScrollOptions
}
export interface Step extends StepOptions {
  target?: Target
  title: string
  content?: PopoverContent['content']
}

type Arrow = Pick<ReturnType<typeof createArrow>, 'update' | 'destroy'>
type Mask = Pick<ReturnType<typeof createMask>, 'update' | 'destroy'> &
  Partial<Pick<ReturnType<typeof createMask>, 'transitionTo' | 'current'>>

export interface TourOptions extends StepOptions {
  steps: readonly Step[]
  labels?: PopoverContent['labels']
  closeOnBackdrop?: boolean
  /** 默认锁定背景滚动，仍允许切换步骤时自动定位和气泡内部滚动。 */
  lockScroll?: boolean
  keyboard?: boolean
  zIndex?: number
  onStep?: (index: number, step: Step) => void
  onEnd?: (reason: EndReason) => void
  modules?: Partial<{
    controller: typeof createController
    scroller: typeof createScroller
    arrow: (container: HTMLElement) => Arrow
    mask: (container: HTMLElement, onBackdrop: () => void) => Mask
    popover: typeof createPopover
    position: typeof placePopover
    observe: typeof observeLayout
  }>
}

function resolveTarget(target?: Target) {
  if (typeof target === 'string') return document.querySelector(target)
  if (typeof target === 'function') return target()
  return target ?? null
}

function getScrollOptions(target: Element, panel: HTMLElement, padding: number, options: ScrollOptions) {
  const margin = Math.max(0, padding) + 12 + Math.max(0, options.margin ?? 0)
  const config = { ...options, block: options.block ?? 'smart', margin }
  if (config.block !== 'smart') return config

  // 居中后至少有一侧能放下气泡，否则只滚动必要的距离。
  const { target: rect, viewport, box } = measure(target, panel)
  if (!rect) return config
  const vertical = (viewport.height - rect.height) / 2 - margin
  const horizontal = Math.max(rect.x, viewport.width - rect.x - rect.width) - margin
  if (vertical < box.height && horizontal < box.width) config.block = 'nearest'
  return config
}

function mergeOptions<T extends object>(base?: T | false, local?: T | false): T | false {
  if (local === false || (base === false && local === undefined)) return false
  return { ...base, ...local } as T
}

/** 组合各个模块，创建实例时不访问 DOM，调用 start 才挂载。 */
export function createTour(options: TourOptions) {
  const steps = [...options.steps]
  const modules = {
    controller: createController, mask: createMask, arrow: createArrow, popover: createPopover,
    position: placePopover, observe: observeLayout, scroller: createScroller, ...options.modules,
  }
  let root: HTMLDivElement | undefined
  let previousFocus: HTMLElement | null = null
  let target: Element | null = null
  let popover: Popover | undefined
  let mask: Mask | undefined
  let arrow: Arrow | undefined
  let stopFade: (() => void) | undefined
  let stopWatching: (() => void) | undefined
  let unlock: (() => void) | undefined
  let paint: ((layout: Layout, animate?: boolean) => void) | undefined
  let interactive = false

  const scroller = modules.scroller()
  const controller = modules.controller(steps.length, show, finish)

  function clearStep() {
    scroller.cancel()
    stopFade?.()
    stopFade = undefined
    stopWatching?.()
    stopWatching = undefined
    paint = undefined
    arrow?.destroy()
    popover?.destroy()
    arrow = undefined
    popover = undefined
    target = null
  }

  function finish(reason: EndReason) {
    try {
      clearStep()
      mask?.destroy()
      mask = undefined
    } finally {
      document.removeEventListener('keydown', onKey)
      root?.remove()
      root = undefined
      unlock?.()
      unlock = undefined
    }
    const restore = previousFocus
    previousFocus = null
    if (restore?.isConnected) restore.focus({ preventScroll: true })
    options.onEnd?.(reason)
  }

  function onKey(event: KeyboardEvent) {
    if (!popover || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'Tab' && mask) {
      event.preventDefault()
      if (paint && popover.element.getAttribute('aria-busy') !== 'true') {
        moveFocus(popover.element, interactive ? target : null, event.shiftKey)
      }
      return
    }
    if (options.keyboard === false) return
    if (event.key === 'Escape') {
      event.preventDefault()
      controller.close()
      return
    }
    if (isEditing(event.target)) return
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      if (event.key === 'ArrowRight') controller.next()
      else controller.prev()
    }
  }

  function mountRoot() {
    if (root) return root
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (options.lockScroll !== false) unlock = lockScroll(() => popover?.element)
    root = document.createElement('div')
    root.dataset.tour = 'root'
    Object.assign(root.style, {
      position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: String(options.zIndex ?? 2147483646),
    })
    document.body.append(root)
    document.addEventListener('keydown', onKey)
    return root
  }

  function syncMask(container: HTMLElement, maskOptions: MaskOptions | false) {
    interactive = !!maskOptions && !!maskOptions.allowInteraction
    if (maskOptions && !mask) {
      mask = modules.mask(container, () => {
        if (options.closeOnBackdrop !== false) controller.close()
      })
      if (mask.transitionTo) mask.update(null, maskOptions)
    } else if (!maskOptions) {
      mask?.destroy()
      mask = undefined
    }
  }

  function show(index: number) {
    clearStep()
    const step = steps[index]!
    target = resolveTarget(step.target)
    if (step.target !== undefined && (!target?.isConnected || !target.getClientRects().length)) {
      controller.missing()
      return
    }
    const container = mountRoot()
    const maskOptions = mergeOptions(options.mask, step.mask)
    const arrowOptions = mergeOptions(options.arrow, step.arrow)
    syncMask(container, maskOptions)
    popover = modules.popover(container, {
      title: step.title, content: step.content, index, total: steps.length,
      prev: controller.prev, next: controller.next, close: controller.close,
      labels: options.labels, accent: step.accent ?? options.accent,
    })
    const padding = step.padding ?? options.padding ?? 6
    const gap = step.gap ?? options.gap ?? (arrowOptions ? 90 : 16)
    const popoverOptions = { ...options.popover, ...step.popover }
    const movingMask = { ...maskOptions, allowInteraction: false }

    let phase: 'waiting' | 'entering' | 'ready' = 'waiting'
    let maskReady = !maskOptions
    let popoverReady = false

    const panel = popover.element
    const visibility = panel.style.visibility
    panel.setAttribute('aria-busy', 'true')
    panel.style.visibility = 'hidden'
    if (mask && !interactive) panel.setAttribute('aria-modal', 'true')

    function draw({ target: rect, box, viewport }: Layout, animate = false) {
      if (target && (!target.isConnected || !rect?.width || !rect.height)) {
        // 页面框架可能在同一帧用新节点替换旧目标。
        const next = resolveTarget(step.target)
        if (next && next !== target && next.isConnected && next.getClientRects().length) controller.start(index)
        else controller.missing()
        return
      }
      const area = rect ? highlightRect(rect, padding) : null
      const pos = modules.position(area, box, viewport, step.placement ?? options.placement, gap)
      panel.style.left = pos.x + 'px'
      panel.style.top = pos.y + 'px'
      panel.dataset.placement = pos.placement
      if (maskReady && maskOptions) mask?.update(area, phase === 'ready' ? maskOptions : movingMask)
      if (arrow && area && arrowOptions) {
        const bounds = { x: pos.x, y: pos.y, width: box.width, height: box.height }
        arrow.update(bounds, area, arrowOptions, animate)
      }
    }

    // 三个动画各自推进。箭头与目标交互需要等两端位置稳定。
    function finishEntry() {
      if (phase !== 'entering' || !root || popover?.element !== panel) return
      if (scroller.running || !maskReady || !popoverReady) return
      phase = 'ready'
      panel.removeAttribute('aria-busy')
      if (arrowOptions && target) arrow = modules.arrow(root)
      draw(measure(target, panel), true)
      if (paint !== draw) return
      const focus = panel.querySelector<HTMLElement>('[data-action=next]') ?? panel
      focus.focus({ preventScroll: true })
      options.onStep?.(index, step)
    }

    function startHighlight(layer: Mask, rect: Layout['target']) {
      const area = rect ? highlightRect(rect, padding) : null
      function aligned() {
        maskReady = true
        finishEntry()
      }

      if (!layer.transitionTo) {
        layer.update(area, movingMask)
        aligned()
        return
      }
      const node = target
      const readTarget = node ? () => highlightRect(node.getBoundingClientRect(), padding) : undefined
      const delay = movingMask.delay ?? (area && movingMask.duration !== 0 ? 60 : 0)
      layer.transitionTo(area, { ...movingMask, delay }, aligned, readTarget)
    }

    function reveal() {
      if (phase !== 'waiting' || popover?.element !== panel) return
      phase = 'entering'
      stopWatching?.()
      paint = draw
      const layout = measure(target, panel)
      draw(layout)
      if (paint !== draw) return
      // 滚动中及时更新气泡位置。高亮在自己的过渡完成后才交给 draw 跟随。
      stopWatching = modules.observe(target, panel, draw)
      panel.style.visibility = visibility
      const cancel = fadeInPopover(panel, popoverOptions, () => {
        popoverReady = true
        finishEntry()
      })
      // 即时动画可能在 onStep 中同步切换了步骤。
      if (popover?.element !== panel) return
      stopFade = cancel
      if (mask) startHighlight(mask, layout.target)
    }

    const scroll = step.scrollIntoView ?? options.scrollIntoView ?? true
    if (!target || !scroll) return reveal()

    const config = {
      ...(typeof options.scrollIntoView === 'object' ? options.scrollIntoView : {}),
      ...(typeof step.scrollIntoView === 'object' ? step.scrollIntoView : {}),
    }
    const done = scroller.scrollTo(target, getScrollOptions(target, panel, padding, config))
    if (!scroller.running) return reveal()

    // 暂停在当前帧并拦截点击，等目标露出后从这里直接过渡。
    mask?.update(mask.current ?? null, movingMask)
    stopWatching = observeEntry(target, reveal)
    void done.then(result => {
      if (popover?.element !== panel || result === 'cancelled') return
      if (phase === 'waiting') reveal()
      else if (result === 'missing') draw(measure(target, panel))
      else finishEntry()
    }).catch(error => {
      if (popover?.element === panel) controller.close()
      reportError(error)
    })
  }

  return {
    get index() { return controller.index },
    start: controller.start,
    next: controller.next,
    prev: controller.prev,
    goTo: controller.goTo,
    close: controller.close,
    destroy: controller.destroy,
    refresh() {
      if (popover) paint?.(measure(target, popover.element))
    },
  }
}

export type Tour = ReturnType<typeof createTour>
