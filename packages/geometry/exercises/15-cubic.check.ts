import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Point } from '../src/index.ts'
import { cubicPoint, cubicPointByLevels } from './15-cubic.ts'

const a = Object.freeze({ x: 0, y: 0 })
const b = Object.freeze({ x: 0, y: 100 })
const c = Object.freeze({ x: 100, y: 100 })
const d = Object.freeze({ x: 100, y: 0 })

function check(actual: Point, expected: Point) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-9,
    `预期 (${expected.x}, ${expected.y})，实际 (${actual.x}, ${actual.y})`)
}

for (const solve of [cubicPoint, cubicPointByLevels]) {
  test(`${solve.name} · 起点和终点`, () => {
    check(solve(a, b, c, d, 0), a)
    check(solve(a, b, c, d, 1), d)
  })

  test(`${solve.name} · 四分之一处`, () => {
    check(solve(a, b, c, d, 0.25), { x: 15.625, y: 56.25 })
  })

  test(`${solve.name} · 反向走四分之三`, () => {
    check(solve(d, c, b, a, 0.75), { x: 15.625, y: 56.25 })
  })

  test(`${solve.name} · 不对称控制点和负坐标`, () => {
    check(solve({ x: -8, y: 2 }, { x: 12, y: -6 }, { x: 20, y: 14 }, { x: 40, y: -2 }, 0.5),
      { x: 16, y: 3 })
  })

  test(`${solve.name} · 四点重合`, () => {
    check(solve(b, b, b, b, 0.4), b)
  })
}
