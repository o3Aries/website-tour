import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Vector } from '../src/index.ts'
import { cubicTangent } from './16-tangent.ts'

const a = Object.freeze({ x: 0, y: 0 })
const b = Object.freeze({ x: 0, y: 100 })
const c = Object.freeze({ x: 100, y: 100 })
const d = Object.freeze({ x: 100, y: 0 })

function check(actual: Vector | null, x: number, y: number) {
  assert.ok(actual, '这里有明确的切线方向')
  assert.ok(Math.abs(Math.hypot(actual.x, actual.y) - 1) < 1e-9, '切向量的长度应为 1')
  assert.ok(Math.hypot(actual.x - x, actual.y - y) < 1e-9,
    `预期方向 (${x}, ${y})，实际得到 (${actual.x}, ${actual.y})`)
}

test('起点沿 A → B，终点沿 C → D', () => {
  check(cubicTangent(a, b, c, d, 0), 0, 1)
  check(cubicTangent(a, b, c, d, 1), 0, -1)
})

test('四分之一处向右下方，四分之三处向右上方', () => {
  check(cubicTangent(a, b, c, d, 0.25), 0.6, 0.8)
  check(cubicTangent(a, b, c, d, 0.75), 0.6, -0.8)
})

test('中点处水平向右', () => {
  check(cubicTangent(a, b, c, d, 0.5), 1, 0)
})

test('反向走到同一个点，方向相反', () => {
  check(cubicTangent(d, c, b, a, 0.75), -0.6, -0.8)
})

test('非对称曲线，起点和终点重合也能有方向', () => {
  check(cubicTangent(a, { x: -8, y: 4 }, { x: 4, y: -12 }, a, 0.5), 0.6, -0.8)
})

test('端点与相邻控制点重合，端点的一阶导数为零', () => {
  assert.equal(cubicTangent(a, a, c, d, 0), null)
  assert.equal(cubicTangent(a, b, d, d, 1), null)
  check(cubicTangent(a, a, d, d, 0.5), 1, 0)
})

test('C 和 D 在同一个小数坐标，终点不应产生虚假的方向', () => {
  const end = { x: 0.1, y: 0 }
  assert.equal(cubicTangent(a, d, end, end, 1), null)
})

test('C 和 D 相距极近但确实不同，终点仍有方向', () => {
  const control = { x: 0.1, y: 0 }
  const end = { x: 0.1, y: 1e-15 }
  check(cubicTangent(a, d, control, end, 1), 0, 1)
})

test('四点互异也会出现驻点，前后方向不同', () => {
  check(cubicTangent(a, c, b, d, 0.25), 1 / Math.sqrt(5), 2 / Math.sqrt(5))
  assert.equal(cubicTangent(a, c, b, d, 0.5), null)
  check(cubicTangent(a, c, b, d, 0.75), 1 / Math.sqrt(5), -2 / Math.sqrt(5))
})

test('整条曲线缩成一个点', () => {
  assert.equal(cubicTangent(b, b, b, b, 0.4), null)
})
