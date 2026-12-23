export type Alignment = ScrollLogicalPosition | 'smart'

/** 两端各自离可见边界多远。正值表示需要向下（或向右）滚动。 */
export function offset(start: number, end: number, alignment: Alignment) {
  if (alignment === 'start') return start
  if (alignment === 'end') return end
  if (alignment === 'center') return (start + end) / 2
  // 目标已完全可见，或比容器更大且覆盖了整个容器。
  if (start * end <= 0) return 0
  if (alignment === 'smart') return (start + end) / 2
  return Math.abs(start) < Math.abs(end) ? start : end
}

function pixels(value: string, size: number) {
  return (parseFloat(value) || 0) * (value.endsWith('%') ? size / 100 : 1)
}

function parentOf(node: Element) {
  const parent = node.assignedSlot ?? node.parentElement
  if (parent) return parent
  const root = node.getRootNode()
  return root instanceof ShadowRoot ? root.host : null
}

function canScroll(overflow: string) {
  // overflow: hidden 仍允许脚本滚动。
  return overflow !== 'visible' && overflow !== 'clip'
}

/** RTL 容器的 scrollLeft 落在 [-limit, 0]，其他方向在 [0, limit]。 */
function scrollDelta(position: number, change: number, limit: number, rtl = false) {
  if (limit <= 0) return 0
  const min = rtl ? -limit : 0
  const max = rtl ? 0 : limit
  const destination = Math.min(max, Math.max(min, position + change))
  return destination - position
}

interface Move {
  container: Element | Window
  x: number
  y: number
  dx: number
  dy: number
}

/** 从内到外计算终点，不预先滚动页面。 */
export function plan(target: Element, block: Alignment, inline: ScrollLogicalPosition, margin: number) {
  const moves: Move[] = []
  const rect = target.getBoundingClientRect()
  const style = getComputedStyle(target)
  if (style.position === 'fixed') return moves
  const left = rect.left - margin - pixels(style.scrollMarginLeft, rect.width)
  const right = rect.right + margin + pixels(style.scrollMarginRight, rect.width)
  const top = rect.top - margin - pixels(style.scrollMarginTop, rect.height)
  const bottom = rect.bottom + margin + pixels(style.scrollMarginBottom, rect.height)
  const root = document.scrollingElement ?? document.documentElement
  const viewport = document.compatMode === 'BackCompat' ? document.body : document.documentElement
  let movedX = 0
  let movedY = 0

  for (let node = parentOf(target); node; node = parentOf(node)) {
    const page = node === root
    // 兼容模式下 body.clientHeight 代表视口，不能再把它算成一层滚动容器。
    if (!page && node === viewport) continue
    const css = getComputedStyle(node)
    const { clientWidth: width, clientHeight: height } = page ? viewport : node
    const maxX = page || canScroll(css.overflowX) ? node.scrollWidth - width : 0
    const maxY = page || canScroll(css.overflowY) ? node.scrollHeight - height : 0
    if (maxX > 0 || maxY > 0) {
      const box = page ? null : node.getBoundingClientRect()
      // 内层滚完以后，目标在外层里的位置也会跟着变。
      const originX = movedX + (box ? box.left + node.clientLeft : 0)
      const originY = movedY + (box ? box.top + node.clientTop : 0)
      const x = page ? window.scrollX : node.scrollLeft
      const y = page ? window.scrollY : node.scrollTop
      const rtl = css.direction === 'rtl'
      const start = left - originX - pixels(css.scrollPaddingLeft, width)
      const end = right - originX - width + pixels(css.scrollPaddingRight, width)
      const changeX = rtl ? offset(end, start, inline) : offset(start, end, inline)
      const changeY = offset(
        top - originY - pixels(css.scrollPaddingTop, height),
        bottom - originY - height + pixels(css.scrollPaddingBottom, height),
        block,
      )
      const dx = scrollDelta(x, changeX, maxX, rtl)
      const dy = scrollDelta(y, changeY, maxY)
      if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) {
        moves.push({ container: page ? window : node, x, y, dx, dy })
        movedX += dx
        movedY += dy
      }
    }
    if (page || css.position === 'fixed') break
  }
  return moves
}
