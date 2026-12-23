import { getCenter, type Point, type Rect } from '@website-tour/geometry'
import { getArrowEndpoints } from '../packages/geometry/exercises/09-arrow.ts'
import { applyArrowGap } from '../packages/geometry/exercises/11-arrow-gap.ts'
import { getArrowPath } from './10-arrow.ts'
import { getArrowHeadPath } from './12-arrow-head.ts'

const stage = document.querySelector<SVGSVGElement>('#stage')!
const guides = stage.querySelector<SVGGElement>('#guides')!
const connection = stage.querySelector<SVGGElement>('#connection')!
const example = stage.querySelector<SVGLineElement>('#example')!
const mine = stage.querySelector<SVGPathElement>('#mine')!
const endDot = connection.querySelector<SVGCircleElement>('#end')!
const reference = document.querySelector<HTMLButtonElement>('#reference')!
const practice = document.querySelector<HTMLButtonElement>('#practice')!
const feedback = document.querySelector('#feedback')!
const pathValue = document.querySelector('#path-value')!
const gapStart = document.querySelector<HTMLInputElement>('#gap-start')!
const gapEnd = document.querySelector<HTMLInputElement>('#gap-end')!
const notice = document.querySelector('#notice')!
const head = stage.querySelector<SVGPathElement>('#head-shape')!
const tip = stage.querySelector<SVGMarkerElement>('#tip')!
const customTip = stage.querySelector<SVGMarkerElement>('#custom-tip')!
const scenes = {
  diagonal: [0, 0, 190, 120],
  horizontal: [0, 40, 190, 60],
  vertical: [110, -30, 100, 140],
  touching: [50, 40, 150, 60],
  overlap: [60, 40, 120, 60],
} as const
const presets = document.querySelectorAll<HTMLButtonElement>('[data-scene]')
let reversed = false
let showMine = true
let drawPath = getArrowPath

function createBox(selector: string) {
  const group = stage.querySelector<SVGGElement>(selector)!
  const rect = group.querySelector('rect')!
  return { group, x: 0, y: 0, width: rect.width.baseVal.value, height: rect.height.baseVal.value }
}
const a = createBox('#a')
const b = createBox('#b')

function setLine(line: SVGLineElement, start: Point, end: Point) {
  line.setAttribute('x1', String(start.x))
  line.setAttribute('y1', String(start.y))
  line.setAttribute('x2', String(end.x))
  line.setAttribute('y2', String(end.y))
}

function placeDot(circle: SVGCircleElement, point: Point) {
  circle.setAttribute('cx', String(point.x))
  circle.setAttribute('cy', String(point.y))
}

function coords({ x, y }: Point) {
  return `(${+x.toFixed(2)}, ${+y.toFixed(2)})`
}

function validPath(d: string) {
  return !CSS.supports('d', 'path("M0 0")') || CSS.supports('d', `path("${d}")`)
}

// 箭头尖有独立的局部坐标系。路径不随矩形移动而变化，旋转交给 marker。
function updateHead(draw: typeof getArrowHeadPath) {
  const message = document.querySelector('#head-feedback')!
  const { width, height } = customTip.viewBox.baseVal
  head.removeAttribute('d')
  mine.setAttribute('marker-end', 'url(#tip)')
  try {
    const d = draw(width, height).trim()
    if (!d) {
      message.textContent = '试着连接三个点。练习完成前，画布会使用默认箭头尖。'
      return
    }
    if (!validPath(d)) {
      message.textContent = '路径格式有误，请检查命令和坐标。'
      return
    }
    head.setAttribute('d', d)
    mine.setAttribute('marker-end', 'url(#custom-tip)')
    message.textContent = /z$/i.test(d) ? '切换到「我的路径」，拖动 B 观察尖端朝向。' : '试试在路径末尾加 Z，闭合三角形。'
  } catch (error) {
    message.textContent = error instanceof Error ? error.message : String(error)
  }
}

function markGap(index: number, edge: Point, point: Point) {
  const line = stage.querySelectorAll<SVGLineElement>('#gaps line')[index]!
  const dot = stage.querySelectorAll<SVGCircleElement>('#gaps circle')[index]!
  setLine(line, edge, point)
  placeDot(dot, edge)
  dot.style.display = edge.x === point.x && edge.y === point.y ? 'none' : ''
}

// 只在画布上隐藏没有间距的连线。几何函数仍按第九题的约定工作。
function separated(a: Rect, b: Rect) {
  return a.x + a.width < b.x || b.x + b.width < a.x ||
    a.y + a.height < b.y || b.y + b.height < a.y
}

function render() {
  for (const box of [a, b]) box.group.setAttribute('transform', `translate(${box.x} ${box.y})`)
  const ca = getCenter(a)
  const cb = getCenter(b)
  setLine(guides.querySelector('line')!, ca, cb)
  placeDot(guides.querySelector('circle')!, ca)
  placeDot(guides.querySelector('circle:last-child')!, cb)

  document.querySelector('#order')!.textContent = reversed ? 'B → A' : 'A → B'
  reference.ariaPressed = String(!showMine)
  practice.ariaPressed = String(showMine)

  const gap = { start: gapStart.valueAsNumber, end: gapEnd.valueAsNumber }
  document.querySelector('#start-gap-value')!.textContent = String(gap.start)
  document.querySelector('#end-gap-value')!.textContent = String(gap.end)
  const edges = reversed ? getArrowEndpoints(b, a) : getArrowEndpoints(a, b)
  const points = edges && separated(a, b) ? applyArrowGap(edges, gap) : null
  connection.style.display = points ? '' : 'none'
  document.querySelector('#start-value')!.textContent = points ? coords(points.start) : '—'
  document.querySelector('#end-value')!.textContent = points ? coords(points.end) : '—'
  pathValue.textContent = '—'
  notice.textContent = ''
  feedback.textContent = ''
  if (!edges || !points) {
    if (!edges) notice.textContent = '两个中心重合，请移动一个矩形。'
    else if (!separated(a, b)) notice.textContent = '矩形相接或重叠，拉开一点再画。'
    else notice.textContent = '间距已占满整条线段，请减小间距或拉开矩形。'
    return
  }

  const { start, end } = points
  markGap(0, edges.start, start)
  markGap(1, edges.end, end)
  const straight = Math.hypot(end.x - start.x, end.y - start.y)
  // 连线很短时等比缩小箭头尖，防止它越过起点。
  for (const marker of [tip, customTip]) {
    const { width, height } = marker.viewBox.baseVal
    const factor = Math.min(1, straight / width)
    marker.setAttribute('markerWidth', String(width * factor))
    marker.setAttribute('markerHeight', String(height * factor))
  }
  placeDot(connection.querySelector('#start')!, start)
  placeDot(endDot, end)
  endDot.style.display = showMine ? '' : 'none'
  setLine(example, start, end)
  example.style.display = showMine ? 'none' : ''
  mine.style.display = showMine ? '' : 'none'
  if (!showMine) {
    feedback.textContent = '参考箭头用 <line> 绘制。试着用 <path> 连接相同的两个点。'
    return
  }

  mine.removeAttribute('d')
  try {
    const d = drawPath(points).trim()
    if (!d) {
      feedback.textContent = '路径还是空的。实心点是起点，空心点是终点。'
      return
    }
    pathValue.textContent = d
    if (!validPath(d)) {
      feedback.textContent = '检查路径里的命令字母和坐标格式。'
      return
    }
    mine.setAttribute('d', d)
    const length = mine.getTotalLength()
    const near = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y) < 0.01
    const matches = near(mine.getPointAtLength(0), start) && near(mine.getPointAtLength(length), end)
    if (!matches) {
      feedback.textContent = '端点还没对齐，检查 M 和 L 后面的坐标。'
      return
    }
    endDot.style.display = 'none'
    feedback.textContent = Math.abs(length - straight) < 0.01
      ? '端点对齐，长度正确。试试反向或拖动矩形！'
      : '端点已对齐，但路径长度与直线不同。'
  } catch (error) {
    feedback.textContent = error instanceof Error ? error.message : String(error)
  }
}

function selectScene(scene: keyof typeof scenes) {
  [a.x, a.y, b.x, b.y] = scenes[scene]
  for (const button of presets) button.ariaPressed = String(button.dataset.scene === scene)
  render()
}

function move(box: typeof a, x: number, y: number) {
  const view = stage.viewBox.baseVal
  box.x = Math.max(view.x + 4, Math.min(Math.round(x), view.x + view.width - box.width - 4))
  box.y = Math.max(view.y + 4, Math.min(Math.round(y), view.y + view.height - box.height - 4))
  for (const button of presets) button.ariaPressed = 'false'
  render()
}

// 将浏览器中的指针位置转换为画布坐标，页面缩放后依旧能抓住原来的位置。
function localPoint(event: PointerEvent) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(stage.getScreenCTM()!.inverse())
}

const keys: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
}
for (const box of [a, b]) {
  const { group } = box
  group.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary) return
    const point = localPoint(event)
    const dx = point.x - box.x
    const dy = point.y - box.y
    group.setPointerCapture(event.pointerId)
    group.onpointermove = event => {
      if (!group.hasPointerCapture(event.pointerId)) return
      const cursor = localPoint(event)
      move(box, cursor.x - dx, cursor.y - dy)
    }
  }
  group.onlostpointercapture = () => { group.onpointermove = null }
  group.onkeydown = event => {
    const delta = keys[event.key]
    if (!delta) return
    event.preventDefault()
    const step = event.shiftKey ? 10 : 1
    move(box, box.x + delta[0] * step, box.y + delta[1] * step)
  }
}

for (const button of presets) {
  button.onclick = () => selectScene(button.dataset.scene as keyof typeof scenes)
}
const toggle = document.querySelector<HTMLInputElement>('#show-guides')!
gapStart.oninput = gapEnd.oninput = render
toggle.onchange = () => { guides.style.display = toggle.checked ? '' : 'none' }
document.querySelector<HTMLButtonElement>('#swap')!.onclick = () => { reversed = !reversed; render() }
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  reversed = false
  gapStart.value = gapStart.defaultValue
  gapEnd.value = gapEnd.defaultValue
  toggle.checked = true
  guides.style.display = ''
  selectScene('diagonal')
}
reference.onclick = () => { showMine = false; render() }
practice.onclick = () => { showMine = true; render() }
updateHead(getArrowHeadPath)
selectScene('diagonal')

// 保存练习时保留矩形的位置，直接显示新路径。
if (import.meta.hot) {
  import.meta.hot.accept('./12-arrow-head.ts', updated => {
    if (!updated) return
    updateHead(updated.getArrowHeadPath)
    showMine = true
    render()
  })
  import.meta.hot.accept('./10-arrow.ts', updated => {
    if (!updated) return
    drawPath = updated.getArrowPath
    showMine = true
    render()
  })
}
