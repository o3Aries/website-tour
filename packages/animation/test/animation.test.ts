import assert from 'node:assert/strict'
import { test } from 'node:test'
import { animate, easeInOut, linear } from '../src/index.ts'

test('两种缓动保留起止点和中点，缓入缓出前慢后快再减速', () => {
  for (const easing of [linear, easeInOut]) {
    assert.deepEqual([0, 0.5, 1].map(easing), [0, 0.5, 1])
  }
  assert.ok(easeInOut(0.25) < linear(0.25))
  assert.ok(easeInOut(0.75) > linear(0.75))
})

test('无需动画时直接画终点，停止函数可重复调用', () => {
  for (const duration of [0, -1, NaN, Infinity]) {
    const values: number[] = []
    const stop = animate(duration, t => values.push(t))
    stop()
    stop()
    assert.deepEqual(values, [1])
  }
})
