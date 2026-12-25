/** A position in a two-dimensional coordinate system. */
export type Point = Readonly<{
  /** Horizontal coordinate, increasing to the right in screen space. */
  x: number;
  /** Vertical coordinate, increasing downward in screen space. */
  y: number;
}>;

/** Dimensions in the same units as the associated coordinates. */
export type Size = Readonly<{
  /** Horizontal extent. */
  width: number;
  /** Vertical extent. */
  height: number;
}>;
/** Axis-aligned rectangle with its origin at the top-left corner. */
export type Rect = Point & Size;

/**
 * Return the midpoint of a rectangle, preserving fractional coordinates.
 * @param rect - Top-left position and dimensions.
 */
export function getCenter(rect: Rect): Point {
  const { x, y, width, height } = rect;

  return {
    x: x + width / 2,
    y: y + height / 2,
  };
}

/** Horizontal and vertical displacement, expressed as `x` and `y` components. */
export type Vector = Point;

/**
 * Compute the displacement from one point to another.
 * @param from - Origin of the vector.
 * @param to - Destination of the vector.
 * @returns The signed component differences `to - from`.
 */
export function getVector(from: Point, to: Point): Vector {
  const { x: fromX, y: fromY } = from;
  const { x: toX, y: toY } = to;
  return {
    x: toX - fromX,
    y: toY - fromY,
  };
}

/**
 * Return the Euclidean length of a vector.
 * @param vector - Horizontal and vertical displacement.
 */
export function getMagnitude(vector: Vector): number {
  return Math.hypot(vector.x, vector.y);
}

/**
 * Return the straight-line distance between two points.
 * @param a - First point.
 * @param b - Second point in the same coordinate system.
 */
export function getDistance(a: Point, b: Point): number {
  return getMagnitude(getVector(a, b));
}

/**
 * Multiply both vector components by a scalar.
 * @param vector - Displacement to scale.
 * @param scalar - Scale factor. A negative factor reverses the direction.
 */
export function scale(vector: Vector, scalar: number): Vector {
  return {
    x: vector.x * scalar,
    y: vector.y * scalar,
  };
}

/**
 * Return a unit vector in the same direction, or a new zero vector for zero input.
 * @param vector - Vector to normalize.
 */
export function normalize(vector: Vector): Vector {
  const max = Math.max(Math.abs(vector.x), Math.abs(vector.y));
  if (max === 0) return { x: 0, y: 0 };

  // Keep the scaled length in [1, √2]. Divide directly to avoid overflowing the reciprocal of a tiny value.
  const scaled = { x: vector.x / max, y: vector.y / max };
  const magnitude = getMagnitude(scaled);
  return {
    x: scaled.x / magnitude,
    y: scaled.y / magnitude,
  };
}

/**
 * Return a new point offset by the given displacement.
 * @param point - Starting position.
 * @param vector - Displacement to add to the starting position.
 */
export function translate(point: Point, vector: Vector): Point {
  return {
    x: point.x + vector.x,
    y: point.y + vector.y,
  };
}

/**
 * Move along the line through two points. Coincident points stay in place.
 * @param from - Starting position.
 * @param to - Destination that limits forward movement.
 * @param distance - Signed distance in coordinate units. Negative values move away from the destination.
 * @returns A new point that never overshoots the destination in the forward direction.
 */
export function moveTowards(from: Point, to: Point, distance: number): Point {
  const offset = getVector(from, to);
  const remaining = getMagnitude(offset);
  if (remaining === 0 || distance === 0) return { x: from.x, y: from.y };
  if (distance >= remaining) return { x: to.x, y: to.y };

  // Halve both endpoints before subtraction if opposite signs caused overflow. This preserves direction.
  const direction = Number.isFinite(remaining)
    ? normalize(offset)
    : normalize(getVector(scale(from, 0.5), scale(to, 0.5)));

  return translate(from, scale(direction, distance));
}

/**
 * Intersect the rectangle boundary with a ray from its center toward a point.
 * @param rect - Rectangle with positive width and height.
 * @param target - Point defining the direction. It may lie inside the rectangle.
 * @returns The boundary point, or `null` for nonpositive dimensions or a target at the center.
 */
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
