import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getRectIntersection } from '../src/index.ts'

const rect = Object.freeze({ x: 0, y: 0, width: 100, height: 60 })

test('getRectIntersection · 目标与平移后的矩形中心重合时没有射线方向', () => {
  const shifted = { ...rect, x: -10, y: 20 }
  assert.equal(getRectIntersection(shifted, { x: 40, y: 50 }), null)
})

for (const [width, height] of [[0, 60], [100, 0], [0, 0], [-1, 60], [100, -1]] as const) {
  test(`getRectIntersection · 宽高为 ${width} × ${height} 时返回 null`, () => {
    assert.equal(getRectIntersection({ ...rect, width, height }, { x: 150, y: 70 }), null)
  })
}

for (const [x, y, expectedX, expectedY] of [
  [150, 30, 100, 30],
  [-50, 30, 0, 30],
  [50, -30, 50, 0],
  [50, 90, 50, 60],
  [150, 70, 100, 50],
  [70, -30, 60, 0],
  [150, 90, 100, 60],
  [60, 35, 100, 55], // The ray reaches the boundary even when the target lies inside the rectangle.
] as const) {
  test(`getRectIntersection · 朝 (${x}, ${y}) 发射的射线与边界相交`, () => {
    const hit = getRectIntersection(rect, { x, y })
    assert.ok(hit)
    assert.ok(Math.abs(hit.x - expectedX) < 1e-9)
    assert.ok(Math.abs(hit.y - expectedY) < 1e-9)
  })
}
