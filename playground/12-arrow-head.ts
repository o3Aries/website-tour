/** 第 12 题：用局部坐标画一个朝右的三角形，返回 SVG 路径 d。 */
export function getArrowHeadPath(width: number, height: number): string {
  const halfHeight = height / 2;
  const notchRatio = 0.2;
  return `M 0 0 L ${width} ${halfHeight} L ${0} ${height} L ${width * notchRatio} ${halfHeight} Z`;
}
