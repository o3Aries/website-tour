import type { Point } from '@website-tour/geometry'
import { lerpPoint } from '../packages/geometry/exercises/13-lerp.ts'
import { setupPlayback } from './playback.ts'

const feedback = document.querySelector('output')!
let solve = lerpPoint

function place(dot: SVGCircleElement, point: Point) {
  dot.setAttribute('cx', String(point.x))
  dot.setAttribute('cy', String(point.y))
}

function coords(p: Point) {
  return `(${+p.x.toFixed(2)}, ${+p.y.toFixed(2)})`
}

// 用浏览器测量 SVG 线段，提供独立于练习代码的参考点。
function segment(id: string) {
  const line = document.querySelector<SVGLineElement>(`#${id}`)!
  const walked = document.querySelector<SVGLineElement>(`#walk-${id}`)!
  const ref = document.querySelector<SVGCircleElement>(`#ref-${id}`)!
  const mine = document.querySelector<SVGCircleElement>(`#mine-${id}`)!
  const total = line.getTotalLength()
  const a = Object.freeze({ x: line.x1.baseVal.value, y: line.y1.baseVal.value })
  const b = Object.freeze({ x: line.x2.baseVal.value, y: line.y2.baseVal.value })
  walked.setAttribute('x1', String(a.x))
  walked.setAttribute('y1', String(a.y))

  return (t: number) => {
    const distance = total * t
    const point = line.getPointAtLength(distance)
    place(ref, point)
    walked.setAttribute('x2', String(point.x))
    walked.setAttribute('y2', String(point.y))
    document.querySelector(`#length-${id}`)!.textContent = String(+distance.toFixed(2))
    document.querySelector(`#position-${id}`)!.textContent = coords(point)
    const answer = document.querySelector(`#answer-${id}`)!
    answer.textContent = '—'
    mine.setAttribute('visibility', 'hidden')
    try {
      const result = solve(a, b, t)
      if (!Number.isFinite(result.x) || !Number.isFinite(result.y)) return '请返回含有两个有限坐标的点。'
      place(mine, result)
      mine.setAttribute('visibility', 'visible')
      answer.textContent = coords(result)
      if (Math.hypot(result.x - point.x, result.y - point.y) > 0.001) return '检查起点和方向，两个分量都要使用同一个 t。'
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }
}

const segments = [segment('ab'), segment('bc')]
function render(t: number) {
  const issue = segments.map(update => update(t)).find(Boolean)
  feedback.dataset.match = String(!issue)
  feedback.textContent = issue || '两个点都对齐了。再换个进度试试！'
}

const update = setupPlayback(render)

if (import.meta.hot) {
  import.meta.hot.accept('../packages/geometry/exercises/13-lerp.ts', updated => {
    if (!updated) return
    solve = updated.lerpPoint
    update()
  })
}
