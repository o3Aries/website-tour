import type { Point } from '@website-tour/geometry'
import { lerpPoint } from '../packages/geometry/exercises/13-lerp.ts'
import { quadraticPoint } from '../packages/geometry/exercises/14-quadratic.ts'
import { setupPlayback } from './playback.ts'

const a = Object.freeze({ x: 40, y: 220 })
const c = Object.freeze({ x: 360, y: 100 })
const initial = { x: 280, y: 40 }
let b = initial
let solve = quadraticPoint

const plot = document.querySelector<SVGSVGElement>('#plot')!
const control = plot.querySelector<SVGGElement>('#control')!
const pq = plot.querySelector<SVGLineElement>('#pq')!
const answer = plot.querySelector<SVGCircleElement>('#answer')!
const feedback = document.querySelector('output')!
const myValue = document.querySelector('#my-value')!

function coords(point: Point) {
  return `(${+point.x.toFixed(2)}, ${+point.y.toFixed(2)})`
}

function place(id: string, point: Point) {
  plot.querySelector(id)!.setAttribute('transform', `translate(${point.x} ${point.y})`)
}

function render(t: number) {
  const p = lerpPoint(a, b, t)
  const q = lerpPoint(b, c, t)
  place('#p', p)
  place('#q', q)
  document.querySelector('#p-value')!.textContent = coords(p)
  document.querySelector('#q-value')!.textContent = coords(q)
  pq.setAttribute('x1', String(p.x))
  pq.setAttribute('y1', String(p.y))
  pq.setAttribute('x2', String(q.x))
  pq.setAttribute('y2', String(q.y))

  // 用 SVG 测量直线 PQ。曲线上的参数 t 通常不等于已走弧长的比例。
  const length = pq.getTotalLength()
  const ref = length ? pq.getPointAtLength(length * t) : p
  place('#reference', ref)
  document.querySelector('#r-value')!.textContent = coords(ref)

  try {
    const result = solve(a, b, c, t)
    if (!Number.isFinite(result.x) || !Number.isFinite(result.y)) throw new Error('请返回含有两个有限坐标的点。')
    place('#answer', result)
    answer.setAttribute('visibility', 'visible')
    myValue.textContent = coords(result)
    const match = Math.hypot(result.x - ref.x, result.y - ref.y) < 0.001
    feedback.dataset.match = String(match)
    feedback.textContent = match ? '当前位置一致。拖动 B 再试试。' : '检查第二轮的起点、终点和进度。'
  } catch (error) {
    answer.setAttribute('visibility', 'hidden')
    myValue.textContent = '—'
    feedback.dataset.match = 'false'
    feedback.textContent = error instanceof Error ? error.message : String(error)
  }
}

function setControl(point: Point) {
  b = Object.freeze({
    x: Math.max(16, Math.min(384, Math.round(point.x))),
    y: Math.max(16, Math.min(244, Math.round(point.y))),
  })
  place('#control', b)
  document.querySelector('#b-value')!.textContent = coords(b)
  plot.querySelector('#arms')!.setAttribute('d', `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y}`)
  plot.querySelector('#curve')!.setAttribute('d', `M ${a.x} ${a.y} Q ${b.x} ${b.y} ${c.x} ${c.y}`)
}

setControl(initial)
const update = setupPlayback(render)

function localPoint(event: PointerEvent) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(plot.getScreenCTM()!.inverse())
}

control.onpointerdown = event => {
  if (event.button !== 0 || !event.isPrimary) return
  const origin = localPoint(event)
  const start = b
  control.setPointerCapture(event.pointerId)
  control.onpointermove = move => {
    if (!control.hasPointerCapture(move.pointerId)) return
    const cursor = localPoint(move)
    setControl({ x: start.x + cursor.x - origin.x, y: start.y + cursor.y - origin.y })
    update()
  }
}
control.onlostpointercapture = () => { control.onpointermove = null }
control.onkeydown = event => {
  const step = event.shiftKey ? 10 : 1
  const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
  const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
  if (!dx && !dy) return
  event.preventDefault()
  setControl({ x: b.x + dx, y: b.y + dy })
  update()
}

const guides = document.querySelector<HTMLInputElement>('#guides')!
guides.onchange = () => {
  plot.querySelector('#construction')!.setAttribute('visibility', guides.checked ? 'visible' : 'hidden')
}
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => { setControl(initial); update() }

if (import.meta.hot) {
  import.meta.hot.accept('../packages/geometry/exercises/14-quadratic.ts', updated => {
    if (!updated) return
    solve = updated.quadraticPoint
    update()
  })
}
