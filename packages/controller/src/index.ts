export type EndReason = 'complete' | 'close' | 'missing' | 'destroy'

/** 纯步骤控制器，完全不需要 DOM。关闭后可重新开始，销毁后不可复用。 */
export function createController(count: number, onStep: (index: number) => void, onEnd?: (reason: EndReason) => void) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('至少需要一个引导步骤')
  let current = -1
  let destroyed = false

  function end(reason: EndReason = 'close') {
    if (current === -1) return
    current = -1
    onEnd?.(reason)
  }

  function start(index = 0) {
    if (destroyed || !Number.isInteger(index) || index < 0 || index >= count) return
    current = index
    try {
      onStep(index)
    } catch (error) {
      end('close')
      throw error
    }
  }

  function goTo(index: number) {
    if (current !== -1 && current !== index) start(index)
  }

  return {
    get index() { return current },
    start,
    goTo,
    next() {
      if (current === count - 1) end('complete')
      else goTo(current + 1)
    },
    prev() { goTo(current - 1) },
    close() { end() },
    missing() { end('missing') },
    destroy() {
      destroyed = true
      end('destroy')
    },
  }
}
