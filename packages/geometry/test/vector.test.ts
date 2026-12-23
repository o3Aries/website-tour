import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getVector } from '../src/index.ts'

const a = Object.freeze({ x: 2, y: 3 })
const b = Object.freeze({ x: 6, y: 6 })

test('getVector · 箭头从 A 指向 B', () => {
  assert.deepEqual(getVector(a, b), { x: 4, y: 3 })
})

test('getVector · 交换起点和终点', () => {
  assert.deepEqual(getVector(b, a), { x: -4, y: -3 })
})

test('getVector · 水平向左，跨过原点', () => {
  assert.deepEqual(getVector({ x: 3, y: 0 }, { x: -2, y: 0 }), { x: -5, y: 0 })
})

test('getVector · 竖直向下，保留小数', () => {
  assert.deepEqual(getVector({ x: 1, y: -1.5 }, { x: 1, y: 2.25 }), { x: 0, y: 3.75 })
})

test('getVector · 起点和终点重合', () => {
  assert.deepEqual(getVector(a, a), { x: 0, y: 0 })
})

// 加练：把 A 和 B 同时向右移 20、向上移 10，自己写一条测试。
