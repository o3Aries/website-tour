import assert from 'node:assert/strict'
import { test } from 'node:test'
import { connectRects } from '../src/index.ts'
import { trimShaft } from '../src/shaft.ts'
import { curveFrame, getDistance, type Cubic } from '@website-tour/geometry'

const target = { x: 350, y: 260, width: 100, height: 80 }

test('箭头连接相向边界，保留两端间距，直线控制点共线', () => {
  const right = { ...target, x: 550 }
  const line = connectRects(target, right, { gapStart: 5, gapEnd: 11, bend: 0 })
  assert.deepEqual(line, [455, 483, 511, 539].map(x => ({ x, y: 300 })))
  assert.deepEqual(connectRects(right, target, { gapStart: 11, gapEnd: 5, bend: 0 }), [...line!].reverse())
})

test('矩形相交、相接、间距过大或者高宽为零时隐藏箭头', () => {
  for (const x of [350, 400, 450, 460]) assert.equal(connectRects(target, { ...target, x }), null)
  assert.equal(connectRects(target, { ...target, x: 560, height: 0 }), null)
})

test('可以用两个自定义控制点替换默认弧度', () => {
  const control = { x: 500, y: 20 }
  const curve = connectRects(target, { ...target, x: 550 }, { controls: (start, end) => {
    assert.equal(start.x, 455)
    assert.equal(end.x, 545)
    return [control, control]
  } })
  assert.deepEqual(curve?.slice(1, 3), [control, control])
})

test('线身沿曲线收短，尖端和原路径保持不变', () => {
  const curve = connectRects(target, { ...target, x: 550 }, { bend: 32 })!
  const original = structuredClone(curve)
  for (const t of [0.2, 0.5, 0.9, 1]) {
    const { prefix } = curveFrame(curve, t)
    const shaft = trimShaft(prefix, 8)!
    assert.ok(Math.abs(getDistance(shaft[3], prefix[3]) - 8) < 0.01)
    assert.deepEqual(shaft[0], prefix[0])
    // The first control point stays on AB, so its position gives the split parameter.
    const u = (shaft[1].x - prefix[0].x) / (prefix[1].x - prefix[0].x)
    const expected = curveFrame(prefix, u).prefix
    shaft.forEach((point, index) => assert.ok(getDistance(point, expected[index]!) < 1e-9))
  }
  assert.deepEqual(curve, original)
})

test('极短线段不反向绘制，自定义零缩进保留原路径', () => {
  const short: Cubic = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }]
  assert.equal(trimShaft(short, 8), null)
  assert.deepEqual(trimShaft(short, 0), short)
})
