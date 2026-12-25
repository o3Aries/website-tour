import assert from 'node:assert/strict'
import { test } from 'node:test'
import { curveFrame, type Cubic } from '../src/index.ts'

const curve: Cubic = [{ x: 1, y: 4 }, { x: -25, y: 30 }, { x: 50, y: 100 }, { x: 80, y: 0.1 }]

test('curveFrame · 在 101 个采样点验证前段控制点、曲线位置和切线角度', () => {
  const arch: Cubic = [{ x: 0, y: 0 }, { x: 0, y: 100 }, { x: 100, y: 100 }, { x: 100, y: 0 }]
  // Use the polynomial and derivative of this symmetric curve to check the interpolation independently.
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    const { prefix: [a, b, c, end], angle } = curveFrame(arch, t)
    assert.deepEqual(a, arch[0])
    assert.deepEqual(b, { x: 0, y: 100 * t })
    assert.ok(Math.abs(c.x - 100 * t ** 2) < 1e-9)
    assert.ok(Math.abs(c.y - 100 * t * (2 - t)) < 1e-9)
    assert.ok(Math.abs(end.x - 100 * t ** 2 * (3 - 2 * t)) < 1e-9)
    assert.ok(Math.abs(end.y - 300 * t * (1 - t)) < 1e-9)
    const expected = Math.atan2(1 - 2 * t, 2 * t * (1 - t)) * 180 / Math.PI
    assert.ok(angle !== null && Math.abs(angle - expected) < 1e-9)
  }
})

test('动画时间超出范围时固定在起止位置', () => {
  assert.deepEqual(curveFrame(curve, -0.1), curveFrame(curve, 0))
  assert.deepEqual(curveFrame(curve, 1.1).prefix, curve)
})

test('驻点只隐藏尖端，仍保留路径', () => {
  const p = { x: 0, y: 0 }
  const q = { x: 10, y: 20 }
  const { angle, prefix } = curveFrame([p, q, p, q], 0.5)
  assert.equal(angle, null)
  assert.deepEqual(prefix[3], { x: 5, y: 10 })
})
