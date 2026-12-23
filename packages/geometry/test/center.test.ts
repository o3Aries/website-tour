import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getCenter } from '../src/index.ts'
import { cases } from './cases.ts'

for (const { name, rect, expected } of cases) {
  test(`getCenter · ${name}`, () => {
    assert.deepEqual(getCenter(Object.freeze(rect)), expected)
  })
}
