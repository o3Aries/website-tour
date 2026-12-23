import assert from 'node:assert/strict'
import { test } from 'node:test'
import { moveTowards, translate } from '../src/index.ts'

const from = Object.freeze({ x: 10, y: 20 })
const to = Object.freeze({ x: 40, y: 60 })

test('translate · 按位移平移，保留符号和小数', () => {
  assert.deepEqual(translate(from, { x: 3, y: 4 }), { x: 13, y: 24 })
  assert.deepEqual(translate(from, { x: -2.5, y: 0.5 }), { x: 7.5, y: 20.5 })
})

test('moveTowards · 从起点沿目标方向移动指定距离', () => {
  assert.deepEqual(moveTowards({ x: 0, y: 0 }, { x: 30, y: 40 }, 10), { x: 6, y: 8 })
  assert.deepEqual(moveTowards(from, to, 10), { x: 16, y: 28 })
  assert.deepEqual(moveTowards(from, to, -10), { x: 4, y: 12 })
})

test('moveTowards · 到达或超过剩余距离时停在终点', () => {
  assert.deepEqual(moveTowards(from, to, 50), to)
  assert.deepEqual(moveTowards(from, to, 60), to)
})

test('moveTowards · 不移动时也返回新点', () => {
  for (const point of [moveTowards(from, to, 0), moveTowards(from, from, -5)]) {
    assert.deepEqual(point, from)
    assert.notEqual(point, from)
  }
})

test('moveTowards · 极小位移和两个相反的极大坐标', () => {
  const origin = { x: 0, y: 0 }
  const max = Number.MAX_VALUE
  assert.deepEqual(moveTowards(origin, { x: 1e-310, y: 0 }, 5e-311), { x: 5e-311, y: 0 })
  assert.deepEqual(moveTowards({ x: -max, y: 0 }, { x: max, y: 0 }, max), origin)
})
