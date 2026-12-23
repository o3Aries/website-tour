import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createScroller } from '../src/index.ts'
import { offset } from '../src/plan.ts'

test('滚动实例可以在挂载前创建和重复取消', () => {
  const scroller = createScroller()
  scroller.cancel()
  scroller.cancel()
  assert.equal(scroller.running, false)
})

test('智能居中保留可见目标的位置，只有贴边越界时才居中', () => {
  assert.equal(offset(100, -460, 'smart'), 0)
  assert.equal(offset(0, -560, 'smart'), 0)
  assert.equal(offset(-20, 20, 'smart'), 0)
  assert.equal(offset(-10, -570, 'smart'), -290)
  assert.equal(offset(580, 20, 'smart'), 300)
})

test('显式居中和首尾对齐可以移动已经可见的目标', () => {
  assert.equal(offset(100, -460, 'center'), -180)
  assert.equal(offset(100, -460, 'start'), 100)
  assert.equal(offset(100, -460, 'end'), -460)
})

test('就近滚动选择较小位移，保留小数精度', () => {
  assert.equal(offset(580, 20.5, 'nearest'), 20.5)
  assert.equal(offset(-10.5, -570, 'nearest'), -10.5)
  assert.equal(offset(10, -570, 'nearest'), 0)
  assert.equal(offset(15, 60, 'nearest'), 15)
})
