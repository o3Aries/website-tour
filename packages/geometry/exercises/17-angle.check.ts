import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cubicTangent } from './16-tangent.ts'
import { getArrowAngle } from './17-angle.ts'

function check(actual: number | null, expected: number) {
  assert.ok(actual !== null && Number.isFinite(actual), '这里有方向，请返回一个有限的角度')
  assert.ok(actual >= -180 && actual <= 180, '角度应在 -180° 到 180° 之间')
  const difference = Math.abs(actual - expected)
  assert.ok(difference < 1e-9 || Math.abs(difference - 360) < 1e-9,
    `预期 ${expected}°，实际 ${actual}°。注意 SVG 的 y 轴向下，旋转单位是度。`)
}

for (const [label, x, y, expected] of [
  ['向右', 1, 0, 0],
  ['向下', 0, 1, 90],
  ['向左', -1, 0, 180],
  ['向上', 0, -1, -90],
  ['左下', -1, 1, 135],
  ['左上', -1, -1, -135],
  ['右上，向量长度不影响角度', 3, -4, -53.13010235415598],
] as const) {
  test(label, () => check(getArrowAngle(Object.freeze({ x, y })), expected))
}

test('第 16 题的普通弧线，四分之一处朝右下方', () => {
  const direction = cubicTangent(
    { x: 100, y: 30 }, { x: 100, y: 230 }, { x: 300, y: 230 }, { x: 300, y: 30 }, 0.25,
  )
  check(getArrowAngle(direction), 53.13010235415598)
})

test('没有方向时隐藏箭头，不能误判成向右', () => {
  assert.equal(getArrowAngle(null), null)
  assert.equal(getArrowAngle({ x: 0, y: 0 }), null)
})
