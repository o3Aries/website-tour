export type Easing = (progress: number) => number

export const linear: Easing = t => t
export const easeInOut: Easing = t => t * t * (3 - 2 * t)

/** 把经过的时间转换成 0 到 1 的进度，返回停止函数。 */
export function animate(duration: number, draw: (progress: number) => void, easing: Easing = linear, delay = 0) {
  const wait = Number.isFinite(delay) ? Math.max(0, delay) : 0
  if (!Number.isFinite(duration) || (duration <= 0 && !wait) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw(1)
    return () => {}
  }

  const now = performance.now()
  const start = now + wait
  let frame: number | undefined
  let stopped = false
  function tick(now: number) {
    if (now < start) {
      frame = requestAnimationFrame(tick)
      return
    }
    const progress = duration > 0 ? (now - start) / duration : 1
    if (progress >= 1) {
      frame = undefined
      draw(1)
      return
    }
    draw(Math.min(1, Math.max(0, easing(progress))))
    if (!stopped) frame = requestAnimationFrame(tick)
  }
  tick(now)
  return () => {
    stopped = true
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
}
