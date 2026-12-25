import { isEditing } from './keyboard.ts'

// Tours share one page lock. The last release restores the original styles.
const panels = new Set<() => HTMLElement | undefined>()
let restore: (() => void) | undefined

function blockBackground(event: WheelEvent | TouchEvent | KeyboardEvent) {
  if (!event.cancelable || event.defaultPrevented) return
  const path = event.composedPath()
  for (const getPanel of panels) {
    const panel = getPanel()
    if (panel && path.includes(panel)) return
  }

  // Preserve zoom gestures, text editing, and Space activation on buttons.
  if ('touches' in event && event.touches.length !== 1) return
  if ('ctrlKey' in event && event.ctrlKey) return
  if ('key' in event) {
    // The tour handles Left and Right for step navigation.
    if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) return
    const node = event.target
    if (isEditing(node)) return
    if (event.key === ' ' && node instanceof HTMLElement && node.closest('button,[role="button"]')) return
  }
  event.preventDefault()
}

function lockPage() {
  const root = document.documentElement
  const undo: Array<() => void> = []
  function override(element: HTMLElement, property: string, value: string) {
    const style = element.style
    const previous = style.getPropertyValue(property)
    const priority = style.getPropertyPriority(property)
    style.setProperty(property, value, 'important')
    undo.push(() => style.setProperty(property, previous, priority))
  }

  // Reserve the scrollbar gutter to keep the page from shifting sideways.
  if (window.innerWidth > root.clientWidth && getComputedStyle(root).scrollbarGutter === 'auto') {
    override(root, 'scrollbar-gutter', 'stable')
  }
  for (const node of [root, document.body]) {
    override(node, 'overflow-x', 'hidden')
    override(node, 'overflow-y', 'hidden')
  }
  // Block nested scrolling even when the mask is off or the cutout accepts input.
  const options = { capture: true, passive: false }
  document.addEventListener('wheel', blockBackground, options)
  document.addEventListener('touchmove', blockBackground, options)
  document.addEventListener('keydown', blockBackground, options)
  return () => {
    document.removeEventListener('wheel', blockBackground, true)
    document.removeEventListener('touchmove', blockBackground, true)
    document.removeEventListener('keydown', blockBackground, true)
    for (const reset of undo.reverse()) reset()
  }
}

/**
 * Lock page scrolling while allowing input inside active popovers.
 * @param getPanel - Returns the current popover, which may change between steps.
 * @returns A function that releases this tour's lock.
 */
export function lockScroll(getPanel: () => HTMLElement | undefined) {
  if (!panels.size) restore = lockPage()
  panels.add(getPanel)
  return () => {
    panels.delete(getPanel)
    if (!panels.size) {
      restore?.()
      restore = undefined
    }
  }
}
