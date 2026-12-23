import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyArrowGap } from './11-arrow-gap.ts'

const horizontal = Object.freeze({
  start: Object.freeze({ x: 0, y: 0 }),
  end: Object.freeze({ x: 100, y: 0 }),
})

test('两端间距不同', () => {
  assert.deepEqual(applyArrowGap(horizontal, { start: 10, end: 15 }), {
    start: { x: 10, y: 0 },
    end: { x: 85, y: 0 },
  })
})

test('斜向箭头的间距沿直线测量', () => {
  const arrow = { start: { x: 10, y: 20 }, end: { x: 40, y: 60 } }
  assert.deepEqual(applyArrowGap(arrow, { start: 10, end: 5 }), {
    start: { x: 16, y: 28 },
    end: { x: 37, y: 56 },
  })
})

test('间距为零时保留原坐标', () => {
  assert.deepEqual(applyArrowGap(horizontal, { start: 0, end: 0 }), horizontal)
})

test('间距刚好耗尽或超过箭头长度时返回 null', () => {
  assert.equal(applyArrowGap(horizontal, { start: 40, end: 60 }), null)
  assert.equal(applyArrowGap(horizontal, { start: 60, end: 60 }), null)
})
