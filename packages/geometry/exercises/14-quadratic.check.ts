import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Point } from '../src/index.ts'
import { quadraticPoint } from './14-quadratic.ts'

const a = Object.freeze({ x: 40, y: 220 })
const b = Object.freeze({ x: 280, y: 40 })
const c = Object.freeze({ x: 360, y: 100 })

function check(actual: Point, expected: Point) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-9,
    `预期 (${expected.x}, ${expected.y})，实际 (${actual.x}, ${actual.y})`)
}

test('t 为 0 和 1 时分别到达 A 和 C', () => {
  check(quadraticPoint(a, b, c, 0), a)
  check(quadraticPoint(a, b, c, 1), c)
})

test('t 为 0.25 时，第二轮也使用 0.25', () => {
  check(quadraticPoint(a, b, c, 0.25), { x: 150, y: 145 })
})

test('t 为 0.5 时，曲线上的点通常与控制点不同', () => {
  check(quadraticPoint(a, b, c, 0.5), { x: 240, y: 100 })
})

test('反向走 75% 与正向走 25% 得到相同位置', () => {
  check(quadraticPoint(c, b, a, 0.75), { x: 150, y: 145 })
})

test('控制点与起点重合时保留小数', () => {
  check(quadraticPoint({ x: -3, y: 2 }, { x: -3, y: 2 }, { x: 7, y: -3 }, 0.5),
    { x: -0.5, y: 0.75 })
})

test('首尾重合也可以有中间轨迹', () => {
  check(quadraticPoint(a, b, a, 0.5), { x: 160, y: 130 })
})

test('三个点重合时位置不变', () => {
  check(quadraticPoint(a, a, a, 0.4), a)
})
