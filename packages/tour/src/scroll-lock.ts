import { isEditing } from './keyboard.ts'

// 多个引导共用页面的滚动状态，最后一个关闭时才恢复。
const panels = new Set<() => HTMLElement | undefined>()
let restore: (() => void) | undefined

function blockBackground(event: WheelEvent | TouchEvent | KeyboardEvent) {
  if (!event.cancelable || event.defaultPrevented) return
  const path = event.composedPath()
  for (const getPanel of panels) {
    const panel = getPanel()
    if (panel && path.includes(panel)) return
  }

  // 保留浏览器缩放、文本编辑和空格激活按钮的行为。
  if ('touches' in event && event.touches.length !== 1) return
  if ('ctrlKey' in event && event.ctrlKey) return
  if ('key' in event) {
    // 左右方向键由 Tour 的步骤导航处理。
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

  // 有传统滚动条时保留占位，切换引导不让页面横向跳动。
  if (window.innerWidth > root.clientWidth && getComputedStyle(root).scrollbarGutter === 'auto') {
    override(root, 'scrollbar-gutter', 'stable')
  }
  for (const node of [root, document.body]) {
    override(node, 'overflow-x', 'hidden')
    override(node, 'overflow-y', 'hidden')
  }
  // 遮罩关闭或高亮区可交互时，阻止背景中的嵌套容器接收滚轮和触摸滚动。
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
