const focusable = 'a[href],button,input,select,textarea,[tabindex],[contenteditable=true]'

export function isEditing(target: EventTarget | null) {
  return target instanceof HTMLElement &&
    (target.isContentEditable || !!target.closest('input,textarea,select'))
}

/** Tab 在气泡和允许交互的目标之间循环。 */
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
