import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Point } from '../src/index.ts'
import { getArrowEndpoints } from './09-arrow.ts'

const a = Object.freeze({ x: 0, y: 0, width: 100, height: 80 })
const b = Object.freeze({ x: 190, y: 120, width: 120, height: 40 })

function checkPoint(actual: Point, expected: Point) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-9,
    `期望 (${expected.x}, ${expected.y})，实际 (${actual.x}, ${actual.y})`)
}

test('水平向右，连接相向的两条边', () => {
  const arrow = getArrowEndpoints(a, { x: 180, y: 20, width: 40, height: 40 })
  assert.ok(arrow)
  checkPoint(arrow.start, { x: 100, y: 40 })
  checkPoint(arrow.end, { x: 180, y: 40 })
})

test('竖直向上，目标位于负坐标', () => {
  const arrow = getArrowEndpoints(a, { x: 30, y: -100, width: 40, height: 60 })
  assert.ok(arrow)
  checkPoint(arrow.start, { x: 50, y: 0 })
  checkPoint(arrow.end, { x: 50, y: -40 })
})

test('斜向连接，从 A 的右边到 B 的上边', () => {
  const arrow = getArrowEndpoints(a, b)
  assert.ok(arrow)
  checkPoint(arrow.start, { x: 100, y: 65 })
  checkPoint(arrow.end, { x: 210, y: 120 })
})

test('交换两个矩形，起点和终点也交换', () => {
  const arrow = getArrowEndpoints(b, a)
  assert.ok(arrow)
  checkPoint(arrow.start, { x: 210, y: 120 })
  checkPoint(arrow.end, { x: 100, y: 65 })
})

test('大小不同但中心重合，返回 null', () => {
  assert.equal(getArrowEndpoints(a, { x: 40, y: 30, width: 20, height: 20 }), null)
})

test('任意一端退化，返回 null', () => {
  assert.equal(getArrowEndpoints({ ...a, width: 0 }, b), null)
  assert.equal(getArrowEndpoints(a, { ...b, height: 0 }), null)
})
