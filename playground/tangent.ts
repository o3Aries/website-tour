import type { Point, Vector } from '@website-tour/geometry'
import { quadraticPoint } from '../packages/geometry/exercises/14-quadratic.ts'
import { cubicPoint } from '../packages/geometry/exercises/15-cubic.ts'
import { cubicTangent } from '../packages/geometry/exercises/16-tangent.ts'
import { getArrowAngle } from '../packages/geometry/exercises/17-angle.ts'
import { cubicPrefix } from '../packages/geometry/exercises/18-prefix.ts'
import { getArrowHeadPath } from './12-arrow-head.ts'
import { setupPlayback } from './playback.ts'

const a = { x: 100, y: 30 }
const d = { x: 300, y: 30 }
const left = { x: 100, y: 230 }
const right = { x: 300, y: 230 }
let cusp = false
let solve = cubicTangent
let solveAngle = getArrowAngle
let solvePrefix = cubicPrefix
const exercise = new URLSearchParams(location.search).get('exercise')
const angleMode = exercise === '17'
const prefixMode = exercise === '18'

const element = (id: string) => document.getElementById(id)!
const coords = ({ x, y }: Point) => `${x} ${y}`
const format = ({ x, y }: Point) => `(${+x.toFixed(3)}, ${+y.toFixed(3)})`

function place(id: string, point: Point) {
  element(id).setAttribute('transform', `translate(${coords(point)})`)
}

if (angleMode) {
  document.title = '旋转箭头尖 · Website Tour'
  document.querySelector('h1')!.textContent = '让箭头尖跟着曲线转弯'
  document.querySelector('main > p')!.textContent =
    '拖动进度，观察第 12 题的箭头尖。橙色是参考方向，深色是你算出的旋转角度。'
  element('result-title').textContent = '从方向到角度'
  element('my-label').textContent = '我的角度'
  element('lesson-16').hidden = true
  element('lesson-17').hidden = false
  element('angle-label').hidden = false
  element('angle').hidden = false
}

if (prefixMode) {
  document.title = '曲线箭头动画 · Website Tour'
  document.querySelector('h1')!.textContent = '让曲线跟着箭头一起画出来'
  document.querySelector('main > p')!.textContent =
    '橙色是从 A 到 R 的参考轨迹，灰色虚线是还没走完的部分。播放时，检查你的深色线能否一直贴着橙色线。'
  element('lesson-16').hidden = true
  element('lesson-18').hidden = false
  element('result-title').textContent = '已经画出的曲线'
  element('my-label').textContent = '我的终点'
  element('curve').setAttribute('stroke', '#939fba')
  element('curve').setAttribute('stroke-dasharray', '3 3')
  document.querySelector<HTMLInputElement>('#guides')!.checked = false
  element('construction').setAttribute('visibility', 'hidden')
}

if (angleMode || prefixMode) {
  // 第 12 题的尖端位于 (width, height / 2)，把它移到旋转中心 R。
  for (const [id, width, height] of [['reference', 24, 18], ['answer', 16, 10]] as const) {
    const path = element(id).querySelector('path')!
    path.setAttribute('d', getArrowHeadPath(width, height))
    path.setAttribute('transform', `translate(${-width} ${-height / 2})`)
  }
}

function showPrefix(b: Point, c: Point, t: number) {
  // 用原曲线上的采样点画参考轨迹，独立检查练习返回的三次曲线。
  const samples = Array.from({ length: 65 }, (_, i) => cubicPoint(a, b, c, d, t * i / 64))
  element('reference-prefix').setAttribute('d', 'M ' + samples.map(coords).join(' L '))
  element('my-prefix').removeAttribute('d')
  const points = solvePrefix(a, b, c, d, t)
  if (points.length !== 4 || !points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))) {
    throw new Error('请按顺序返回四个坐标有效的点。')
  }
  const [start, first, second, end] = points
  element('my-prefix').setAttribute('d', `M ${coords(start)} C ${coords(first)} ${coords(second)} ${coords(end)}`)
  element('my-value').textContent = format(end)
  const match = samples.every((expected, i) => {
    const actual = cubicPoint(...points, i / 64)
    return Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-9
  })
  const feedback = element('feedback')
  feedback.dataset.match = String(match)
  feedback.textContent = match ? '前段曲线与参考轨迹重合。' : '请检查起点、终点和中间两个控制点。'
}

function referenceAngle(vector: Vector | null) {
  return vector ? Math.atan2(vector.y, vector.x) * 180 / Math.PI : null
}

function pointArrow(id: string, angle: number | null) {
  const arrow = element(id)
  arrow.setAttribute('visibility', angle === null ? 'hidden' : 'visible')
  if (angle !== null) arrow.setAttribute('transform', `rotate(${angle})`)
}

function showAngle(direction: Vector | null, expected: number | null) {
  const formatAngle = (angle: number | null) => angle === null ? 'null' : `${+angle.toFixed(2)}°`
  element('angle').textContent = formatAngle(expected)
  const actual = solveAngle(direction)
  if (actual !== null && (!Number.isFinite(actual) || Math.abs(actual) > 180)) {
    throw new Error('请返回 -180° 到 180° 之间的角度或 null。')
  }
  pointArrow('answer', actual)
  element('my-value').textContent = formatAngle(actual)
  const match = actual === null || expected === null
    ? actual === expected
    : Math.abs(actual - expected) < 1e-9
  const feedback = element('feedback')
  feedback.dataset.match = String(match)
  if (expected === null) {
    feedback.textContent = match ? '这里没有方向，箭头已隐藏。' : '没有方向时应返回 null。'
  } else {
    feedback.textContent = match ? '箭头方向正确。' : '检查参数顺序和角度单位，保留计算精度。'
  }
}

// 两条固定样例的解析导数，省去公共正因子 600，独立验证练习结果。
function reference(t: number): Vector | null {
  const y = 1 - 2 * t
  const x = cusp ? y * y : 2 * t * (1 - t)
  const length = Math.hypot(x, y)
  return length === 0 ? null : { x: x / length, y: y / length }
}

const update = setupPlayback(t => {
  const b = cusp ? right : left
  const c = cusp ? left : right
  place('b', b)
  place('c', c)
  element('arms').setAttribute('d', `M ${coords(a)} L ${coords(b)} ${coords(c)} ${coords(d)}`)
  element('curve').setAttribute('d', `M ${coords(a)} C ${coords(b)} ${coords(c)} ${coords(d)}`)

  const p = quadraticPoint(a, b, c, t)
  const q = quadraticPoint(b, c, d, t)
  const r = cubicPoint(a, b, c, d, t)
  element('pq').setAttribute('d', `M ${coords(p)} L ${coords(q)}`)
  for (const [id, point] of Object.entries({ p, q, r })) {
    place(id, point)
    element(`${id}-value`).textContent = format(point)
  }

  const expected = reference(t)
  const angle = referenceAngle(expected)
  if (!prefixMode) pointArrow('reference', angle)
  element('direction').textContent = expected ? format(expected) : 'null'
  const feedback = element('feedback')
  try {
    const actual = solve(a, b, c, d, t)
    const valid = actual === null || (Number.isFinite(actual.x) && Number.isFinite(actual.y))
    if (!valid) throw new Error('请返回有限向量或 null')
    if (prefixMode) {
      pointArrow('reference', solveAngle(actual))
      return showPrefix(b, c, t)
    }
    const match = actual && expected
      ? Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-9
      : actual === expected
    if (angleMode) return showAngle(actual, angle)
    pointArrow('answer', actual && Math.hypot(actual.x, actual.y) > 0 ? referenceAngle(actual) : null)
    element('my-value').textContent = actual ? format(actual) : 'null'
    feedback.dataset.match = String(match)
    feedback.textContent = match
      ? expected ? '方向正确，长度为 1。' : 'P 和 Q 重合，正确返回了 null。'
      : expected ? '检查方向和向量长度，计算中保留小数。' : '一阶导数为零，应返回 null。'
  } catch (error) {
    pointArrow('answer', null)
    element('my-value').textContent = '—'
    feedback.dataset.match = 'false'
    feedback.textContent = error instanceof Error ? error.message : String(error)
  }
})

const progress = document.querySelector<HTMLInputElement>('#progress')!
for (const id of ['arc', 'cusp']) {
  element(id).onclick = () => {
    cusp = id === 'cusp'
    element('arc').setAttribute('aria-pressed', String(!cusp))
    element('cusp').setAttribute('aria-pressed', String(cusp))
    progress.value = cusp ? '50' : '25'
    progress.dispatchEvent(new Event('input'))
  }
}

const guides = document.querySelector<HTMLInputElement>('#guides')!
guides.onchange = () => {
  element('construction').setAttribute('visibility', guides.checked ? 'visible' : 'hidden')
}

if (import.meta.hot) {
  import.meta.hot.accept('../packages/geometry/exercises/18-prefix.ts', updated => {
    if (!updated) return
    solvePrefix = updated.cubicPrefix
    update()
  })
  import.meta.hot.accept('../packages/geometry/exercises/17-angle.ts', updated => {
    if (!updated) return
    solveAngle = updated.getArrowAngle
    update()
  })
  import.meta.hot.accept('../packages/geometry/exercises/16-tangent.ts', updated => {
    if (!updated) return
    solve = updated.cubicTangent
    update()
  })
}
