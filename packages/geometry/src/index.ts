export type Point = Readonly<{ x: number; y: number }>;

export type Size = Readonly<{ width: number; height: number }>;
export type Rect = Point & Size;

export function getCenter(rect: Rect): Point {
  const { x, y, width, height } = rect;

  return {
    x: x + width / 2,
    y: y + height / 2,
  };
}

// 第 3 题：暂时复用 Point 的结构。想想 Vector 和 Point 的含义有什么区别。
export type Vector = Point;

/** 箭头从 from 指向 to。返回水平和竖直位移，向右、向下为正。 */
export function getVector(from: Point, to: Point): Vector {
  const { x: fromX, y: fromY } = from;
  const { x: toX, y: toY } = to;
  return {
    x: toX - fromX,
    y: toY - fromY,
  };
}

export function getMagnitude(vector: Vector): number {
  return Math.hypot(vector.x, vector.y);
}

export function getDistance(a: Point, b: Point): number {
  return getMagnitude(getVector(a, b));
}

export function scale(vector: Vector, scalar: number): Vector {
  return {
    x: vector.x * scalar,
    y: vector.y * scalar,
  };
}

/** 保留方向，将非零向量的长度变为 1。零向量没有方向，返回新的零向量。 */
export function normalize(vector: Vector): Vector {
  const max = Math.max(Math.abs(vector.x), Math.abs(vector.y));
  if (max === 0) return { x: 0, y: 0 };

  // 等比例缩放后，模长在 1 和 √2 之间。直接做除法，避免极小数的倒数溢出。
  const scaled = { x: vector.x / max, y: vector.y / max };
  const magnitude = getMagnitude(scaled);
  return {
    x: scaled.x / magnitude,
    y: scaled.y / magnitude,
  };
}

/** 将位移加到起点上，得到新位置。 */
export function translate(point: Point, vector: Vector): Point {
  return {
    x: point.x + vector.x,
    y: point.y + vector.y,
  };
}

/** 正距离最多走到终点，负距离反向移动。两点重合时保持原位。 */
export function moveTowards(from: Point, to: Point, distance: number): Point {
  const offset = getVector(from, to);
  const remaining = getMagnitude(offset);
  if (remaining === 0 || distance === 0) return { x: from.x, y: from.y };
  if (distance >= remaining) return { x: to.x, y: to.y };

  // 异号的极大坐标相减可能溢出。先将两点同时减半，方向保持不变。
  const direction = Number.isFinite(remaining)
    ? normalize(offset)
    : normalize(getVector(scale(from, 0.5), scale(to, 0.5)));

  return translate(from, scale(direction, distance));
}

/** 从矩形中心向目标发射射线。宽高非正或目标与中心重合时，返回 null。 */
export function getRectIntersection(rect: Rect, target: Point): Point | null {
  if (rect.width <= 0 || rect.height <= 0) return null;

  const center = getCenter(rect);
  const offset = getVector(center, target);
  if (offset.x === 0 && offset.y === 0) return null;

  const direction = normalize(offset);
  const halfWidth = rect.width / 2;
  const halfHeight = rect.height / 2;

  const distance = Math.min(
    halfWidth / Math.abs(direction.x),
    halfHeight / Math.abs(direction.y),
  );

  return translate(center, scale(direction, distance))
}

export { curveFrame, type Cubic } from './curve.ts'
