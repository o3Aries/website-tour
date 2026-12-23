import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Point } from '../src/index.ts'
import { lerpPoint } from './13-lerp.ts'

const a = Object.freeze({ x: 40, y: 220 })
const b = Object.freeze({ x: 280, y: 40 })
const c = Object.freeze({ x: 360, y: 100 })

function check(actual: Point, expected: Point) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-9,
    `预期 (${expected.x}, ${expected.y})，实际 (${actual.x}, ${actual.y})`)
}

test('进度 0 和 1 分别落在起点和终点', () => {
  check(lerpPoint(a, b, 0), a)
  check(lerpPoint(a, b, 1), b)
})

test('小数端点也要精确返回，不能留下加减运算的舍入误差', () => {
  const start = { x: 100, y: -20 }
  const end = { x: 0.1, y: -0.1 }
  assert.deepEqual(lerpPoint(start, end, 0), start)
  assert.deepEqual(lerpPoint(start, end, 1), end)
})

test('长线段 AB 的四分之一处', () => {
  check(lerpPoint(a, b, 0.25), { x: 100, y: 175 })
})

test('短线段 BC 的四分之一处', () => {
  check(lerpPoint(b, c, 0.25), { x: 300, y: 55 })
})

test('交换方向，从 B 出发走四分之三', () => {
  check(lerpPoint(b, a, 0.75), { x: 100, y: 175 })
})

test('穿过负坐标，保留小数', () => {
  check(lerpPoint({ x: -8, y: 3 }, { x: 7, y: -4 }, 0.3), { x: -3.5, y: 0.9 })
})

test('起终点重合时位置不变', () => {
  check(lerpPoint(a, a, 0.6), a)
})
