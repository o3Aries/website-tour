import type { Point, Rect } from '../src/index.ts'

export const cases = [
  {
    name: '普通矩形',
    rect: { x: 60, y: 40, width: 200, height: 120 },
    expected: { x: 160, y: 100 },
  },
  {
    name: '负坐标',
    rect: { x: -80, y: -40, width: 120, height: 160 },
    expected: { x: -20, y: 40 },
  },
  {
    name: '奇数宽高',
    rect: { x: 40, y: 20, width: 241, height: 165 },
    expected: { x: 160.5, y: 102.5 },
  },
  {
    name: '宽度为零',
    rect: { x: 140, y: 20, width: 0, height: 180 },
    expected: { x: 140, y: 110 },
  },
] as const satisfies readonly { name: string; rect: Rect; expected: Point }[]
