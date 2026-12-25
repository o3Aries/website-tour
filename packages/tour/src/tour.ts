import { createController, type EndReason } from '@website-tour/controller'
import { createArrow, type ArrowOptions } from '@website-tour/arrow'
import { createMask, type MaskOptions } from '@website-tour/mask'
import { createPopover, fadeInPopover, type PopoverContent, type Popover, type PopoverOptions } from '@website-tour/popover'
import { highlightRect, placePopover, type Placement } from '@website-tour/position'
import { measure, observeEntry, observeLayout, type Layout } from '@website-tour/observer'
import { createScroller, type ScrollOptions } from '@website-tour/scroller'
import { isEditing, moveFocus } from './keyboard.ts'
import { lockScroll } from './scroll-lock.ts'

/** A CSS selector, an element, or a function that looks up the element when the step opens. */
export type Target = string | Element | (() => Element | null)
/** Defaults shared by the tour and its steps. A step overrides only the fields it specifies. */
interface StepOptions {
  /** Preferred side of the target. Defaults to `bottom` and falls back to a side with more space. */
  placement?: Placement
  /** Requested gap between the highlight and popover in px. Defaults to 90 with an arrow or 16 without. */
  gap?: number
  /** Space around each edge of the target in px. Defaults to 6. Negative values count as zero. */
  padding?: number
  /** Arrow style and drawing options. Set to `false` to hide the arrow. */
  arrow?: ArrowOptions | false
  /** Backdrop and highlight options. Set to `false` to remove the mask for this step. */
  mask?: MaskOptions | false
  /** Popover fade-in timing, independent of the highlight transition. */
  popover?: PopoverOptions
  /** CSS color for the primary navigation button. Defaults to `#4346ce`. */
  accent?: string
  /** Scroll the target into view when needed. Pass options to customize scrolling or `false` to disable it. */
  scrollIntoView?: boolean | ScrollOptions
}
/** A single stop in a tour. Omit `target` for a centered welcome or finish screen. */
export interface Step extends StepOptions {
  /** Element to highlight. A specified target that cannot be measured ends the tour with `missing`. */
  target?: Target
  /** Heading and accessible name of the default popover. */
  title: string
  /** Plain text or a factory returning a fresh HTML element. Strings are never parsed as HTML. */
  content?: PopoverContent['content']
}

type Arrow = Pick<ReturnType<typeof createArrow>, 'update' | 'destroy'>
type Mask = Pick<ReturnType<typeof createMask>, 'update' | 'destroy'> &
  Partial<Pick<ReturnType<typeof createMask>, 'transitionTo' | 'current'>>

/** Steps, shared defaults, callbacks, and optional replacements for the built-in modules. */
export interface TourOptions extends StepOptions {
  /** Ordered steps. Supply at least one. All step indices start at zero. */
  steps: readonly Step[]
  /** Override any of the default `prev`, `next`, `finish`, and `close` labels. */
  labels?: PopoverContent['labels']
  /** Close when the user clicks the shaded backdrop. Defaults to `true`. */
  closeOnBackdrop?: boolean
  /** Lock background scrolling while allowing automatic scrolling and scrolling inside the popover. Defaults to `true`. */
  lockScroll?: boolean
  /** Enable Left, Right, and Escape shortcuts. Defaults to `true`. The mask still manages Tab focus when disabled. */
  keyboard?: boolean
  /** CSS stacking level of the tour overlay. Defaults to 2147483646. */
  zIndex?: number
  /**
   * Called with the zero-based index and step once scrolling, highlighting, and fading finish.
   * The arrow may still be drawing. Steps skipped during entry do not trigger this callback.
   */
  onStep?: (index: number, step: Step) => void
  /** Called after cleanup with `complete`, `close`, `missing`, or `destroy`. */
  onEnd?: (reason: EndReason) => void
  /** Replace individual modules. Omitted entries keep their built-in implementations. */
  modules?: Partial<{
    /** Create the step controller with the step count and navigation callbacks. */
    controller: typeof createController
    /** Create a scroller for this tour. It must support cancellation when the step changes. */
    scroller: typeof createScroller
    /** Mount an arrow layer in the container and return its update and cleanup methods. */
    arrow: (container: HTMLElement) => Arrow
    /** Mount the mask and call `onBackdrop` when the shaded area is clicked. */
    mask: (container: HTMLElement, onBackdrop: () => void) => Mask
    /** Mount a popover for the current step and return its element and cleanup method. */
    popover: typeof createPopover
    /** Compute viewport coordinates and the actual placement of the popover. */
    position: typeof placePopover
    /** Report layout changes and return a function that stops observation. */
    observe: typeof observeLayout
  }>
}

/** Resolve the current element again when a framework replaces a target node. */
function resolveTarget(target?: Target) {
  if (typeof target === 'string') return document.querySelector(target)
  if (typeof target === 'function') return target()
  return target ?? null
}

function getScrollOptions(target: Element, panel: HTMLElement, padding: number, options: ScrollOptions) {
  const margin = Math.max(0, padding) + 12 + Math.max(0, options.margin ?? 0)
  const config = { ...options, block: options.block ?? 'smart', margin }
  if (config.block !== 'smart') return config

  // Fall back to minimal scrolling if centering leaves no room for the popover.
  const { target: rect, viewport, box } = measure(target, panel)
  if (!rect) return config
  const vertical = (viewport.height - rect.height) / 2 - margin
  const horizontal = Math.max(rect.x, viewport.width - rect.x - rect.width) - margin
  if (vertical < box.height && horizontal < box.width) config.block = 'nearest'
  return config
}

/** Allow a step to disable a feature or re-enable it with local options. */
function mergeOptions<T extends object>(base?: T | false, local?: T | false): T | false {
  if (local === false || (base === false && local === undefined)) return false
  return { ...base, ...local } as T
}

/**
 * Create a tour. The built-in modules wait until `start()` to mount the overlay.
 * @param options - Steps, default styles, callbacks, and module overrides.
 * @returns A reusable tour handle. Call `destroy()` when its owner unmounts.
 * @throws RangeError if the built-in controller receives an empty step list.
 */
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

  /** Release step-specific resources but keep the mask for the next transition. */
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

  /** Remove the overlay and restore focus before notifying the caller. */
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

  /** Reuse the mask between steps so its cutout can move continuously. */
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

  /** Resolve and mount a step, then coordinate scrolling and the two entry transitions. */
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
        // A framework may replace the target in the same frame.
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

    // Wait for scrolling, the highlight, and the popover before drawing the arrow and enabling interaction.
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
      // Track the popover during scrolling. The mask tracks its own destination until it settles.
      stopWatching = modules.observe(target, panel, draw)
      panel.style.visibility = visibility
      const cancel = fadeInPopover(panel, popoverOptions, () => {
        popoverReady = true
        finishEntry()
      })
      // An instant transition can trigger a synchronous step change inside onStep.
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

    // Freeze the cutout and block clicks until the next target comes into view.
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
    /** Zero-based current step index, or `-1` while the tour is inactive. */
    get index() { return controller.index },
    /**
     * Start or restart the tour once the page is ready.
     * @param index - Zero-based starting step. Defaults to 0. Invalid indices are ignored.
     */
    start: controller.start,
    /** Advance one step. Advancing past the last step completes the tour. */
    next: controller.next,
    /** Move back one step. Has no effect on the first step. */
    prev: controller.prev,
    /**
     * Jump to a different step while the tour is active.
     * @param index - Zero-based destination. Invalid indices are ignored.
     */
    goTo: controller.goTo,
    /** Close the current tour. Call `start()` to open it again. */
    close: controller.close,
    /** End the tour and permanently disable this instance. */
    destroy: controller.destroy,
    /** Remeasure the visible step and reposition its layers without replaying the entry animation. */
    refresh() {
      if (popover) paint?.(measure(target, popover.element))
    },
  }
}

/** Navigation and lifecycle methods returned by `createTour`. */
export type Tour = ReturnType<typeof createTour>
