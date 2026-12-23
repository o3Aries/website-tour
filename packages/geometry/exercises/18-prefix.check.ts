import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Point } from '../src/index.ts'
import { cubicPoint } from './15-cubic.ts'
import { cubicPrefix } from './18-prefix.ts'

const a = Object.freeze({ x: 0, y: 0 })
const b = Object.freeze({ x: 0, y: 100 })
const c = Object.freeze({ x: 100, y: 100 })
const d = Object.freeze({ x: 100, y: 0 })

test('进度 0，四个点都落在起点', () => {
  assert.deepEqual(cubicPrefix(a, b, c, d, 0), [a, a, a, a])
})

test('进度 1，完整保留原曲线的四个点', () => {
  assert.deepEqual(cubicPrefix(a, b, c, d, 1), [a, b, c, d])
})

test('进度 0.25，两个控制点也要跟着变', () => {
  assert.deepEqual(cubicPrefix(a, b, c, d, 0.25), [
    a, { x: 0, y: 25 }, { x: 6.25, y: 43.75 }, { x: 15.625, y: 56.25 },
  ])
})

function checkShape(points: [Point, Point, Point, Point], t: number) {
  const prefix = cubicPrefix(...points, t)
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const actual = cubicPoint(...prefix, u)
    const expected = cubicPoint(...points, t * u)
    assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-9,
      `前段的 u = ${u} 应与原曲线的 t = ${t * u} 重合，预期 (${expected.x}, ${expected.y})，实际 (${actual.x}, ${actual.y})`)
  }
}

test('非对称曲线，整段轨迹与原曲线重合', () => {
  checkShape([{ x: -8, y: 2 }, { x: 12, y: -6 }, { x: 20, y: 14 }, { x: 40, y: -2 }], 0.37)
})

test('反向绘制，从 D 开始截取', () => checkShape([d, c, b, a], 0.7))
test('折返点没有方向，仍保留已经画出的曲线', () => checkShape([a, c, b, d], 0.5))
test('从折返点继续前进', () => checkShape([a, c, b, d], 0.8))
test('整条曲线缩成一个点', () => checkShape([b, b, b, b], 0.4))
