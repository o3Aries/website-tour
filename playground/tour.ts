import { easeInOut } from '@website-tour/animation'
import { createArrow, type ArrowOptions } from '@website-tour/arrow'
import { createTour, type Step, type Tour } from '@website-tour/core'

const byId = (id: string) => document.getElementById(id)!
const status = byId('status')
const name = document.querySelector<HTMLInputElement>('#name')!
const speed = document.querySelector<HTMLInputElement>('#speed')!
const preview = byId('preview')
const arrow = createArrow(preview)
let tour: Tour | undefined

// Keep the tour separate from the editor so the exported SVG contains only the postcard.
for (const [x, y, scale] of [
  [7, 214, 1.5], [26, 225, 1.1], [42, 231, 1.5], [63, 235, 0.8], [83, 243, 0.55],
  [109, 258, 0.6], [124, 268, 0.36], [148, 274, 0.53], [170, 281, 0.27],
  [741, 270, 0.55], [759, 266, 0.7], [774, 268, 0.52], [795, 256, 1.2],
  [78, 365, 1.3], [38, 350, 2.4], [149, 396, 0.93], [723, 388, 1.75], [779, 355, 2.45],
] as const) {
  const tree = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  tree.setAttribute('href', '#pine')
  tree.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + scale + ') translate(0 -52)')
  byId('forest').append(tree)
}
name.oninput = () => { byId('caption').textContent = name.value }
const skies = [
  ['#a7d4d8', '#ffe4b6', '#c8e1c7', '#459997', '#ff8755', '#82a9ac', '#477f88', '#205968', '#173c50'],
  ['#ee9f9c', '#ffcc86', '#ffd486', '#b87388', '#fff2ad', '#ba7376', '#744c76', '#462e60', '#48264a'],
  ['#294070', '#9fbbec', '#7293c4', '#36517e', '#fcf8de', '#536596', '#324479', '#20305c', '#ffffff'],
]
function choose(group: string, index: number) {
  byId(group).querySelectorAll('button').forEach((node, i) => node.setAttribute('aria-pressed', String(i === index)))
}
byId('palette').querySelectorAll('button').forEach((button, index) => {
  button.onclick = () => {
    choose('palette', index)
    const colors = skies[index]!
    document.querySelectorAll('#sky stop, #lake stop').forEach((stop, i) => stop.setAttribute('stop-color', colors[i]!))
    ;['sun', 'far', 'middle', 'ridge', 'caption'].forEach((id, i) => byId(id).setAttribute('fill', colors[i + 4]!))
  }
})
byId('seal').onclick = () => {
  const show = byId('seal').getAttribute('aria-pressed') !== 'true'
  byId('stamp').setAttribute('visibility', show ? 'visible' : 'hidden')
  byId('seal').setAttribute('aria-pressed', String(show))
}
byId('save').onclick = () => {
  const data = new XMLSerializer().serializeToString(byId('postcard'))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml' }))
  link.download = (name.value || '明信片') + '.svg'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

const inks = ['#ffda59', '#ffffff', '#69edca', '#ff806c']
const settings = { line: 0, tip: 0, inks: 0 }
const heads = [
  undefined, // Use the default arrowhead.
  (w: number, h: number) => 'M0 0L' + w + ' ' + h / 2 + 'L0 ' + h + 'Z',
  (w: number, h: number) => {
    const r = Math.min(w, h) / 2
    return 'M' + w + ' ' + h / 2 + 'a' + r + ' ' + r + ' 0 1 1 ' + -2 * r + ' 0a' + r + ' ' + r + ' 0 1 1 ' + 2 * r + ' 0'
  },
]
function style(): ArrowOptions {
  return {
    color: inks[settings.inks], head: heads[settings.tip], duration: speed.valueAsNumber, easing: easeInOut,
    dash: settings.line === 2 ? '6 7' : undefined, bend: settings.line === 1 ? 0 : undefined,
  }
}

function drawPreview() {
  const bounds = preview.getBoundingClientRect()
  const local = (id: string) => {
    const { x, y, width, height } = byId(id).getBoundingClientRect()
    return { x: x - bounds.x, y: y - bounds.y, width, height }
  }
  byId('duration').textContent = speed.valueAsNumber ? speed.value + ' ms' : '即时'
  arrow.update(local('from'), local('to'), style())
}
for (const key of ['line', 'tip', 'inks'] as const) {
  byId(key).querySelectorAll('button').forEach((button, i) => {
    if (key === 'inks') button.style.backgroundColor = inks[i]!
    button.onclick = () => {
      settings[key] = i
      choose(key, i)
      drawPreview()
    }
  })
  choose(key, 0)
}
byId('reset').onclick = () => {
  for (const key of ['line', 'tip', 'inks'] as const) {
    settings[key] = 0
    choose(key, 0)
  }
  speed.value = '500'
  drawPreview()
}
speed.oninput = drawPreview
byId('replay').onclick = drawPreview
const observer = new ResizeObserver(drawPreview)
observer.observe(preview)

const timing = document.querySelector<HTMLFormElement>('#timing-settings')!
function readTiming(part: 'popover' | 'mask') {
  const read = (field: string) => {
    const input = timing.querySelector<HTMLInputElement>('#' + part + '-' + field)!
    return Math.max(0, Math.min(input.valueAsNumber || 0, Number(input.max)))
  }
  return { delay: read('delay'), duration: read('duration') }
}
function updateTimeline() {
  const popover = readTiming('popover')
  const mask = readTiming('mask')
  const total = Math.max(popover.delay + popover.duration, mask.delay + mask.duration)
  byId('timeline').textContent = '0 – ' + total + ' ms'
  for (const [part, { delay, duration }] of Object.entries({ popover, mask })) {
    const bar = byId(part + '-bar')
    bar.style.marginLeft = 100 * delay / (total || 1) + '%'
    bar.style.width = 100 * duration / (total || 1) + '%'
  }
}
timing.oninput = updateTimeline
timing.onreset = () => requestAnimationFrame(updateTimeline)
updateTimeline()

const steps: Step[] = [
  { target: '.name', title: '写下标题', content: '点一下标题，写下你想去的地方。文字会出现在画面左上角。', placement: 'right' },
  { target: '#palette', title: '选择配色', content: '试试晚霞或月夜，看看山和湖的颜色怎样一起变化。', placement: 'top' },
  { target: '#seal', title: '盖上邮戳', content: '给这趟旅行留个纪念。再点一次就能移除邮戳。', placement: 'top' },
  { target: '#save', title: '导出明信片', content: '点「导出 SVG」保存你的作品。下载的图片里只会有明信片。', placement: 'bottom' },
  { title: '引导完成', content: '现在轮到你了。换个目的地，试试另一种配色，做一张自己的旅行明信片吧。', mask: { delay: 0, duration: 480 } },
]
status.textContent = '共 ' + steps.length + ' 步'
function start(index: number) {
  tour?.destroy()
  tour = createTour({
    steps, arrow: style(), popover: readTiming('popover'), mask: { allowInteraction: true, ...readTiming('mask') },
    onStep: i => { status.textContent = '正在预览第 ' + (i + 1) + ' 步' },
    onEnd: reason => { status.textContent = reason === 'complete' ? '已完成引导' : '引导已结束' },
  })
  tour.start(index)
}
byId('start').onclick = () => start(0)
steps.forEach((step, i) => {
  const button = document.createElement('button')
  const number = document.createElement('span')
  number.textContent = String(i + 1)
  button.append(number, step.title)
  button.onclick = () => start(i)
  byId('steps').append(button)
})
if (import.meta.hot) import.meta.hot.dispose(() => {
  observer.disconnect()
  arrow.destroy()
  tour?.destroy()
})
