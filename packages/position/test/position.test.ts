import assert from 'node:assert/strict'
import { test } from 'node:test'
import { highlightRect, placePopover } from '../src/index.ts'

const screen = { width: 800, height: 600 }
const box = { width: 200, height: 100 }
const target = { x: 350, y: 260, width: 100, height: 80 }

test('欢迎页没有目标时居中', () => {
  assert.deepEqual(placePopover(null, box, screen), { x: 300, y: 250, placement: 'center' })
})

test('高亮向外扩张，气泡在高亮区域之外留出指定距离', () => {
  const area = highlightRect(target, 8)
  assert.deepEqual(area, { x: 342, y: 252, width: 116, height: 96 })
  assert.deepEqual(placePopover(area, box, screen, 'right', 50), { x: 508, y: 250, placement: 'right' })
  assert.deepEqual(placePopover(area, box, screen, 'top', 50), { x: 300, y: 102, placement: 'top' })
})

test('靠近视口顶端时翻转到下方，靠近右边时横向回移', () => {
  const edge = { ...target, x: 700, y: 0 }
  assert.deepEqual(placePopover(edge, box, screen, 'top', 50), { x: 588, y: 130, placement: 'bottom' })
})

test('窄屏四边均放不下首选间距时，缩短间距保留气泡', () => {
  const view = { width: 320, height: 400 }
  const pos = placePopover({ x: 10, y: 150, width: 60, height: 60 }, { width: 296, height: 160 }, view, 'right', 90)
  assert.deepEqual(pos, { x: 12, y: 228, placement: 'bottom' })
})

test('不同尺寸的气泡在各角落都保持可见', () => {
  for (const width of [320, 640, 1024]) {
    const viewport = { width, height: 640 }
    for (const x of [0, width / 2, width - 50]) {
      for (const y of [0, 320, 590]) {
        for (const side of ['top', 'right', 'bottom', 'left'] as const) {
          const pos = placePopover({ x, y, width: 50, height: 50 }, box, viewport, side)
          assert.ok(pos.x >= 12 && pos.y >= 12)
          assert.ok(pos.x + box.width <= width - 12 && pos.y + box.height <= 628)
        }
      }
    }
  }
})
