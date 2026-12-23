import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTour } from '../src/index.ts'

test('创建实例不依赖 DOM，拒绝空列表', () => {
  assert.throws(() => createTour({ steps: [] }), RangeError)
  const tour = createTour({ steps: [{ title: '你好' }] })
  assert.equal(tour.index, -1)
  tour.destroy()
  tour.start()
  assert.equal(tour.index, -1)
})
