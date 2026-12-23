import assert from 'node:assert/strict'
import { test } from 'node:test'
import { curveFrame, type Cubic } from '../src/index.ts'
import { cubicPrefix } from '../exercises/18-prefix.ts'
import { cubicTangent } from '../exercises/16-tangent.ts'
import { getArrowAngle } from '../exercises/17-angle.ts'

const curve: Cubic = [{ x: 1, y: 4 }, { x: -25, y: 30 }, { x: 50, y: 100 }, { x: 80, y: 0.1 }]

test('逐层插值的正式实现与第 16–18 题在 101 个采样点上吻合', () => {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    const { prefix, angle } = curveFrame(curve, t)
    assert.deepEqual(prefix, cubicPrefix(...curve, t))
    const expected = getArrowAngle(cubicTangent(...curve, t))
    assert.ok(expected !== null && angle !== null && Math.abs(expected - angle) < 1e-9)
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
