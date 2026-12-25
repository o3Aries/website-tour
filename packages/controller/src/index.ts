/** Why a run ended. `close` allows a restart, while `destroy` permanently disables the controller. */
export type EndReason = 'complete' | 'close' | 'missing' | 'destroy'

/**
 * Manage navigation without accessing the DOM.
 * @param count - Number of steps. Must be a positive integer.
 * @param onStep - Runs synchronously with the zero-based index when a step starts.
 * @param onEnd - Runs after the index resets to -1, with the reason the run ended.
 * @returns Navigation methods and the current step index.
 * @throws RangeError if `count` is not a positive integer.
 */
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
    /** Zero-based current step index, or `-1` when inactive. */
    get index() { return current },
    /**
     * Start or restart at a valid step.
     * @param index - Zero-based starting index. Defaults to 0.
     */
    start,
    /**
     * Change steps during an active run.
     * @param index - Zero-based destination. The current index and out-of-range values are ignored.
     */
    goTo,
    /** Advance one step or end the run with `complete`. */
    next() {
      if (current === count - 1) end('complete')
      else goTo(current + 1)
    },
    /** Move back one step if a previous step exists. */
    prev() { goTo(current - 1) },
    /** End the current run with `close` and allow a restart. */
    close() { end() },
    /** End the current run with `missing` when the target is unavailable. */
    missing() { end('missing') },
    /** End any active run with `destroy` and prevent future starts. */
    destroy() {
      destroyed = true
      end('destroy')
    },
  }
}
