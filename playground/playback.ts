/** 曲线实验共用 0–100 的滑块，播放全程用时 5 秒。 */
export function setupPlayback(render: (t: number) => void) {
  const progress = document.querySelector<HTMLInputElement>('#progress')!
  const play = document.querySelector<HTMLButtonElement>('#play')!

  function update() {
    const t = progress.valueAsNumber / 100
    document.querySelector('#t')!.textContent = `t = ${t.toFixed(2)}`
    progress.setAttribute('aria-valuetext', `${progress.value}%`)
    render(t)
  }

  let frame = 0
  function pause() {
    cancelAnimationFrame(frame)
    frame = 0
    play.textContent = '播放'
  }
  play.onclick = () => {
    if (frame) return pause()
    const initial = progress.valueAsNumber === 100 ? 0 : progress.valueAsNumber
    const started = performance.now()
    play.textContent = '暂停'
    function tick(now: number) {
      progress.valueAsNumber = Math.min(100, initial + Math.max(0, now - started) / 50)
      update()
      if (progress.valueAsNumber === 100) pause()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  progress.oninput = () => { pause(); update() }
  update()
  return update
}
