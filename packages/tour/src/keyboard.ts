const focusable = 'a[href],button,input,select,textarea,[tabindex],[contenteditable=true]'

/**
 * Check whether the focused control needs the arrow keys for editing.
 * @param target - Event target to inspect.
 */
export function isEditing(target: EventTarget | null) {
  return target instanceof HTMLElement &&
    (target.isContentEditable || !!target.closest('input,textarea,select'))
}

/**
 * Cycle keyboard focus through the popover and any interactive target.
 * @param panel - Popover to focus when no controls are available.
 * @param target - Highlighted element, or `null` to keep focus in the popover.
 * @param backwards - Move in reverse order for Shift+Tab.
 */
export function moveFocus(panel: HTMLElement, target: Element | null, backwards: boolean) {
  const nodes = [...panel.querySelectorAll<HTMLElement>(focusable)]
  if (target instanceof HTMLElement) nodes.push(target)
  if (target) nodes.push(...target.querySelectorAll<HTMLElement>(focusable))

  const available = nodes.filter(node =>
    node.tabIndex >= 0 && !node.matches(':disabled') && node.getClientRects().length,
  )
  const current = available.findIndex(node => node === document.activeElement)
  const next = backwards
    ? available[current - 1] ?? available.at(-1)
    : available[current + 1] ?? available[0]
  const destination = next ?? panel
  destination.focus()
}
