import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getMagnitude, normalize } from '../src/index.ts'

test('normalize · 保留方向，零向量返回独立副本', () => {
  assert.deepEqual(normalize({ x: 3, y: -4 }), { x: 0.6, y: -0.8 })
  const zero = Object.freeze({ x: 0, y: 0 })
  const result = normalize(zero)
  assert.deepEqual(result, zero)
  assert.notEqual(result, zero)
})

test('normalize · 极小的非零向量仍然有方向', () => {
  assert.deepEqual(normalize({ x: 1e-310, y: 0 }), { x: 1, y: 0 })
})

for (const size of [Number.MIN_VALUE, 1, Number.MAX_VALUE]) {
  test(`normalize · 分量大小为 ${size} 的斜向向量`, () => {
    const unit = normalize({ x: -size, y: size })
    assert.ok(Math.abs(unit.x + Math.SQRT1_2) < 1e-15)
    assert.ok(Math.abs(unit.y - Math.SQRT1_2) < 1e-15)
    assert.ok(Math.abs(getMagnitude(unit) - 1) < 1e-15)
  })
}
