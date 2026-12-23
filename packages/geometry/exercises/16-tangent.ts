import type { Point, Vector } from '../src/index.ts'
import { getVector, normalize } from '../src/index.ts'
import { quadraticPoint } from './14-quadratic.ts'

/** 返回 t 增大时的单位切向量。若一阶导数为零，返回 null。 */
export function cubicTangent(a: Point, b: Point, c: Point, d: Point, t: number): Vector | null {
  const abc = quadraticPoint(a, b, c, t)
  const bcd = quadraticPoint(b, c, d, t)

  if (abc.x === bcd.x && abc.y === bcd.y) {
    return null
  }

  const vector = getVector(abc, bcd)
  return normalize(vector)
}
