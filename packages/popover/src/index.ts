import { animate, easeInOut, type Easing } from '@website-tour/animation'

export interface PopoverOptions {
  delay?: number
  duration?: number
  easing?: Easing
}

/** 只改变透明度，定位时始终可以测量气泡的真实尺寸。 */
export function fadeInPopover(element: HTMLElement, options: PopoverOptions = {}, onFinish?: () => void) {
  const { visibility, opacity } = element.style
  const end = Number(getComputedStyle(element).opacity)
  const easing = options.easing ?? easeInOut
  element.style.visibility = 'hidden'
  function restore() {
    element.style.opacity = opacity
    element.style.visibility = visibility
  }
  const stop = animate(options.duration ?? 160, progress => {
    if (progress === 1) {
      restore()
      onFinish?.()
      return
    }
    element.style.opacity = String(end * Math.min(1, Math.max(0, easing(progress))))
    if (progress > 0) element.style.visibility = visibility
  }, undefined, options.delay)
  return () => {
    stop()
    restore()
  }
}

export interface PopoverContent {
  title: string
  content?: string | (() => HTMLElement)
  index: number
  total: number
  prev: () => void
  next: () => void
  close: () => void
  labels?: Partial<Record<'prev' | 'next' | 'finish' | 'close', string>>
  accent?: string
}

export interface Popover {
  element: HTMLElement
  destroy(): void
}

export function createPopover(container: HTMLElement, state: PopoverContent): Popover {
  const { title, content, index, total, accent = '#4346ce' } = state
  const labels = { prev: '上一步', next: '下一步', finish: '完成', close: '关闭引导', ...state.labels }
  const element = document.createElement('div')
  element.dataset.tour = 'popover'
  element.setAttribute('role', 'dialog')
  element.setAttribute('aria-label', title)
  element.tabIndex = -1
  Object.assign(element.style, {
    position: 'fixed', left: '0', top: '0', boxSizing: 'border-box', pointerEvents: 'auto',
    background: '#fff', color: '#18243b', width: 'min(336px, calc(100% - 24px))',
    maxHeight: 'calc(100% - 24px)', overflow: 'auto', overflowWrap: 'anywhere',
    overscrollBehavior: 'contain', boxShadow: '0 12px 54px #10163233', borderRadius: '18px',
    font: 'normal 15px/1.6 system-ui, sans-serif', padding: '22px', textAlign: 'left',
  })

  function button(action: string, label: string, run: () => void, primary = false) {
    const node = document.createElement('button')
    node.type = 'button'
    node.textContent = label
    node.dataset.action = action
    node.onclick = run
    Object.assign(node.style, {
      font: '600 14px/1.5 system-ui, sans-serif', borderRadius: '9px', padding: '8px 13px',
      cursor: 'pointer', border: 'none', margin: '0', minWidth: '0', height: 'auto',
      background: primary ? accent : 'transparent', color: primary ? 'white' : '#475571',
    })
    return node
  }

  const close = button('close', '×', state.close)
  close.setAttribute('aria-label', labels.close)
  Object.assign(close.style, { position: 'absolute', top: '10px', right: '10px', fontSize: '21px', padding: '2px 10px' })
  const heading = document.createElement('div')
  heading.textContent = title
  Object.assign(heading.style, { fontSize: '19px', lineHeight: '1.4', fontWeight: '700', paddingRight: '24px' })
  element.append(heading, close)

  if (content) {
    const body = document.createElement('div')
    body.dataset.tour = 'content'
    Object.assign(body.style, { marginTop: '8px', color: '#52617a', whiteSpace: 'pre-line' })
    body.append(typeof content === 'string' ? content : content())
    element.append(body)
  }
  const actions = document.createElement('div')
  Object.assign(actions.style, { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px', marginTop: '22px' })
  const counter = document.createElement('span')
  counter.textContent = (index + 1) + ' / ' + total
  Object.assign(counter.style, { marginRight: 'auto', color: '#556583', fontSize: '13px', fontVariantNumeric: 'tabular-nums' })
  actions.append(counter)
  if (index > 0) actions.append(button('prev', labels.prev, state.prev))
  actions.append(button('next', index === total - 1 ? labels.finish : labels.next, state.next, true))
  element.append(actions)
  container.append(element)
  return { element, destroy: () => element.remove() }
}
