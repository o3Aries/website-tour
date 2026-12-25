/**
 * Map normalized elapsed time to animation progress.
 * @param progress - Fraction of the duration elapsed, from 0 to 1.
 */
export type Easing = (progress: number) => number

/** Return progress unchanged for constant parameter speed. */
export const linear: Easing = t => t
/** Apply a smoothstep curve with zero slope at both ends. */
export const easeInOut: Easing = t => t * t * (3 - 2 * t)

/**
 * Draw animation frames until completion or cancellation. Reduced motion skips the delay and draws the final frame immediately.
 * @param duration - Active animation time in ms, excluding the delay.
 * @param draw - Receives eased progress in [0, 1]. The final call receives exactly 1.
 * @param easing - Progress mapping. Defaults to `linear`.
 * @param delay - Time in ms before the first frame. Defaults to 0.
 * @returns A function that cancels pending frames without forcing completion.
 */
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
