import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createController } from '../src/index.ts'

test('按需开始、前后切换、跳过无效下标、最后一步完成', () => {
  const calls: (number | string)[] = []
  const c = createController(3, i => calls.push(i), reason => calls.push(reason))
  c.next()
  c.goTo(1)
  c.start(1)
  c.prev()
  c.prev()
  c.next()
  c.goTo(3)
  c.goTo(1.5)
  c.goTo(2)
  c.next()
  c.next()
  assert.deepEqual(calls, [1, 0, 1, 2, 'complete'])
  assert.equal(c.index, -1)
})

test('关闭和丢失目标后允许重开，销毁不可逆，回调只执行一次', () => {
  const reasons: string[] = []
  const c = createController(1, () => {}, reason => reasons.push(reason))
  c.start()
  c.close()
  c.close()
  c.start()
  c.missing()
  c.start()
  c.destroy()
  c.destroy()
  c.start()
  assert.equal(c.index, -1)
  assert.deepEqual(reasons, ['close', 'missing', 'destroy'])
})

test('步骤渲染抛错也能退出，并将错误交给调用者', () => {
  let closed = false
  const c = createController(1, () => { throw new Error('渲染失败') }, () => { closed = true })
  assert.throws(() => c.start(), /渲染失败/)
  assert.equal(closed, true)
  assert.equal(c.index, -1)
})
