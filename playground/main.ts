import { getCenter, type Point } from '@website-tour/geometry'
import { cases } from '../packages/geometry/test/cases.ts'

const plot = document.querySelector<SVGSVGElement>('#plot')!
const x = document.querySelector<HTMLInputElement>('#x')!
const y = document.querySelector<HTMLInputElement>('#y')!
const reveal = document.querySelector<HTMLButtonElement>('#reveal')!
const result = document.querySelector('output')!
const coords = (point: Point) => `(${point.x}, ${point.y})`

function mark(id: string, point?: Point) {
  const dot = document.getElementById(id)!
  dot.setAttribute('visibility', point ? 'visible' : 'hidden')
  if (point) {
    dot.setAttribute('cx', String(point.x))
    dot.setAttribute('cy', String(point.y))
  }
}

function updateGuess() {
  const point = { x: x.valueAsNumber, y: y.valueAsNumber }
  mark('guess', Number.isFinite(point.x) && Number.isFinite(point.y) ? point : undefined)
}

x.oninput = y.oninput = updateGuess
plot.onclick = event => {
  const matrix = plot.getScreenCTM()
  if (!matrix) return
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  x.valueAsNumber = Math.round(point.x)
  y.valueAsNumber = Math.round(point.y)
  updateGuess()
}

function showCase(sample: typeof cases[number]) {
  const { rect, expected } = sample
  const { width, height } = rect
  document.querySelector('#params')!.textContent =
    `x: ${rect.x}, y: ${rect.y}\nwidth: ${width}, height: ${height}`
  plot.querySelector('#box')!.setAttribute('d', `M${rect.x} ${rect.y}h${width}v${height}h-${width}Z`)
  mark('corner', rect)
  const origin = plot.querySelector('#origin')!
  origin.setAttribute('transform', `translate(${rect.x + 5} ${rect.y - 8})`)
  origin.textContent = coords(rect)

  x.value = y.value = ''
  updateGuess()
  function showExpected(show: boolean) {
    mark('expected', show ? expected : undefined)
    reveal.ariaPressed = String(show)
    reveal.textContent = show ? `预期 ${coords(expected)} · 隐藏` : '显示预期中心'
  }
  showExpected(false)
  reveal.onclick = () => showExpected(reveal.ariaPressed !== 'true')

  mark('actual')
  try {
    const point = getCenter(rect)
    const correct = point.x === expected.x && point.y === expected.y
    result.textContent = `${coords(point)} · ${correct ? '与预期一致' : '与预期不同'}`
    mark('actual', point)
  } catch (error) {
    result.textContent = error instanceof Error ? error.message : String(error)
  }
}

const tabs = cases.map(sample => {
  const button = document.createElement('button')
  button.textContent = sample.name
  button.onclick = () => {
    for (const tab of tabs) tab.ariaPressed = String(tab === button)
    showCase(sample)
  }
  document.querySelector('main nav')!.append(button)
  return button
})
tabs[0]!.click()
