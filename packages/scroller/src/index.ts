import { animate, easeInOut, type Easing } from '@website-tour/animation'
import { plan, type Alignment } from './plan.ts'

export interface ScrollOptions {
  behavior?: 'smooth' | 'instant'
  block?: Alignment
  inline?: ScrollLogicalPosition
  /** 在目标原有 scroll-margin 外额外预留的像素。 */
  margin?: number
  duration?: number
  easing?: Easing
}

export type ScrollResult = 'finished' | 'cancelled' | 'missing'

/** 每个实例同时只执行一次滚动。新请求会取消上一次并从当前坐标出发。 */
export function createScroller() {
  let cancelCurrent: (() => void) | undefined

  function cancel() {
    cancelCurrent?.()
  }

  function scrollTo(target: Element, options: ScrollOptions = {}): Promise<ScrollResult> {
    cancel()
    if (!target.isConnected || !target.getClientRects().length) return Promise.resolve('missing')
    const { block = 'smart', inline = 'nearest', margin = 0, easing = easeInOut } = options
    const measure = () => plan(target, block, inline, Math.max(0, margin))
    const moves = measure()
    if (!moves.length) return Promise.resolve('finished')
    const duration = options.behavior === 'instant' ? 0 : options.duration ?? 400

    function apply(frames: typeof moves, progress: number) {
      for (const { container, x, y, dx, dy } of frames) {
        container.scrollTo({ left: x + dx * progress, top: y + dy * progress, behavior: 'instant' })
      }
    }

    return new Promise((resolve, reject) => {
      let stop: (() => void) | undefined
      function finish(result: ScrollResult) {
        stop?.()
        cancelCurrent = undefined
        resolve(result)
      }
      const abort = () => finish('cancelled')
      cancelCurrent = abort
      let animated = false
      stop = animate(duration, t => {
        if (t === 0) {
          animated = true
          return
        }
        if (!target.isConnected || !target.getClientRects().length) return finish('missing')
        try {
          const progress = t === 1 ? 1 : Math.min(1, Math.max(0, easing(t)))
          if (cancelCurrent !== abort) return
          apply(moves, progress)
          if (t === 1) {
            // 图片等内容可能在途中撑开布局，结束前再检查一次目标位置。
            if (animated) apply(measure(), 1)
            finish('finished')
          }
        } catch (error) {
          stop?.()
          if (cancelCurrent === abort) cancelCurrent = undefined
          reject(error)
        }
      })
    })
  }

  return { scrollTo, cancel, get running() { return !!cancelCurrent } }
}

export type Scroller = ReturnType<typeof createScroller>
