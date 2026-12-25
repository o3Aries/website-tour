import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const root = '[data-tour="root"]'
const panel = root + ' [role="dialog"]'
const readyPanel = panel + ':not([aria-busy="true"])'
const next = panel + ' [data-action="next"]'
const arrow = root + ' [data-tour="arrow"]'
const hole = root + ' [data-tour="mask"] path:last-child'

async function checkDemo(page, url, width) {
  const height = width < 400 ? 635 : 780
  await page.setViewportSize({ width, height })
  await page.goto(url)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.click('#timing summary')
  await page.fill('#mask-delay', '600')
  assert.equal(await page.textContent('#timeline'), '0 – 920 ms')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.click('#timing button[type=reset]')
  await page.waitForFunction(() => document.querySelector('#timeline').textContent === '0 – 380 ms')
  await page.click('#timing summary')

  async function checkStep(title, selector) {
    await page.locator(readyPanel).waitFor({ state: 'visible' })
    assert.equal(await page.getAttribute(panel, 'aria-label'), title)
    const box = await page.locator(panel).boundingBox()
    const target = await page.locator(selector).boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height)
    assert.ok(box.x > target.x + target.width || box.y > target.y + target.height ||
      box.x + box.width < target.x || box.y + box.height < target.y, title + ' 被气泡遮挡')
  }

  await page.click('#tip button:last-child')
  await page.click('#inks button:nth-child(3)')
  await page.click('#line button:last-child')
  await page.click('#start')
  await checkStep('写下标题', '.name')
  assert.equal(await page.getAttribute(arrow + ' path:last-child', 'fill'), '#69edca')
  assert.match(await page.getAttribute(arrow + ' path:last-child', 'd'), /a/)
  assert.equal(await page.getAttribute(arrow + ' path', 'stroke-dasharray'), '6 7')
  await page.fill('#name', '落日')
  await page.press('#name', 'ArrowRight')
  await checkStep('写下标题', '.name')
  await page.click(next)
  await checkStep('选择配色', '#palette')
  await page.click('#palette button:nth-child(2)')
  assert.equal(await page.getAttribute('#palette button:nth-child(2)', 'aria-pressed'), 'true')
  await page.keyboard.press('ArrowRight')
  await checkStep('盖上邮戳', '#seal')
  await page.click('#seal')
  assert.equal(await page.getAttribute('#stamp', 'visibility'), 'visible')
  await page.click(next)
  await checkStep('导出明信片', '#save')
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')])
  assert.equal(download.suggestedFilename(), '落日.svg')
  const svg = await readFile(await download.path(), 'utf8')
  assert.match(svg, /落日/)
  assert.ok(!svg.includes('data-tour'))
  assert.ok(await page.evaluate(data => !new DOMParser().parseFromString(data, 'image/svg+xml').querySelector('parsererror'), svg))
  await page.click(next)
  await page.locator(readyPanel).waitFor({ state: 'visible' })
  assert.equal(await page.getAttribute(panel, 'aria-label'), '引导完成')
  assert.equal(await page.getAttribute(panel, 'data-placement'), 'center')
  const end = await page.locator(panel).boundingBox()
  assert.ok(Math.abs(end.x + end.width / 2 - width / 2) <= 1 && Math.abs(end.y + end.height / 2 - height / 2) <= 1)
  assert.equal(await page.getAttribute(hole, 'd'), '')
  assert.equal(await page.locator(arrow).count(), 0)
  assert.equal(await page.textContent(next), '完成')
  await page.click(next)
  assert.equal(await page.locator(root).count(), 0)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'start')

  await page.click('#steps button:nth-child(3)')
  await checkStep('盖上邮戳', '#seal')
  await page.keyboard.press('ArrowLeft')
  await checkStep('选择配色', '#palette')
  await page.keyboard.press('ArrowLeft')
  await checkStep('写下标题', '.name')
  assert.ok((await page.locator(hole).boundingBox()).y >= 1, '从下方步骤返回时高亮上边框应完整可见')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator(root).count(), 0)
  await page.click('#start')
  await page.mouse.click(4, 4)
  assert.equal(await page.locator(root).count(), 0)
  console.log('通过 · 五步引导、SVG 导出与居中收尾', width, 'px')
}

async function checkModules(page) {
  await page.goto('about:blank')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const names = ['geometry', 'shared', 'controller', 'animation', 'arrow', 'mask', 'popover', 'observer', 'position', 'scroller']
  const sources = await Promise.all(names.map(async name =>
    [name, await readFile('packages/' + name + '/dist/index.js', 'utf8')]))
  // Load each bundle through a Blob URL to catch unresolved imports in the standalone build.
  const result = await page.evaluate(async files => {
    const parts = {}
    for (const [name, code] of files) {
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
      parts[name] = await import(url)
      URL.revokeObjectURL(url)
    }
    const host = document.body
    const target = parts.shared.svg('rect')
    const area = parts.position.highlightRect({ x: 200, y: 80, width: 40, height: 40 }, 5)
    const center = parts.geometry.getCenter(area)
    const mask = parts.mask.createMask(host)
    mask.update(area)
    let closed = false
    mask.transitionTo(null, { duration: 0 }, () => { closed = true })
    if (!closed || mask.element.lastElementChild.getAttribute('d')) throw new Error('即时收拢高亮失败')
    mask.update(area)
    const bubble = parts.popover.createPopover(host, {
      title: '独立气泡', index: 0, total: 1, prev() {}, next() {}, close() {},
    })
    const measured = parts.observer.measure(null, bubble.element)
    const arrow = parts.arrow.createArrow(host)
    arrow.update({ x: 0, y: 80, width: 40, height: 40 }, area, { duration: 0 })
    const [line, head] = arrow.element.querySelectorAll('path')
    const path = line.getAttribute('d')
    const tip = new DOMPoint(16, 6.5).matrixTransform(head.getCTM())
    const end = line.getPointAtLength(line.getTotalLength())
    const inset = Math.hypot(tip.x - end.x, tip.y - end.y)
    if (Math.abs(inset - 8) > 0.02) throw new Error('箭头线身缩进异常')
    arrow.update({ x: 0, y: 80, width: 40, height: 40 }, area, { duration: 0, head: () => '' })
    const untrimmed = line.getPointAtLength(line.getTotalLength())
    if (Math.hypot(tip.x - untrimmed.x, tip.y - untrimmed.y) > 0.01) throw new Error('无箭头时线身未延伸到终点')
    const steps = []
    const controller = parts.controller.createController(2, index => steps.push(index))
    controller.start()
    controller.next()
    controller.destroy()
    const frames = []
    const stop = parts.animation.animate(100, t => frames.push(t))
    stop()
    await new Promise(resolve => requestAnimationFrame(resolve))
    mask.destroy()
    bubble.destroy()
    arrow.destroy()
    const list = document.createElement('div')
    list.style.cssText = 'height:200px; width:300px; overflow:auto; scroll-behavior:smooth'
    list.innerHTML = '<div style="height:900px"></div><button style="height:40px;display:block">目标</button><div style="height:400px"></div>'
    host.append(list)
    const item = list.querySelector('button')
    const scroller = parts.scroller.createScroller()
    const old = scroller.scrollTo(item, { duration: 1500 })
    const start = list.scrollTop
    while (!list.scrollTop && scroller.running) await new Promise(resolve => requestAnimationFrame(resolve))
    const halfway = list.scrollTop
    const current = scroller.scrollTo(item, { block: 'center', duration: 120, easing: t => t * t })
    const scroll = [start, halfway > 0 && halfway < 820, await old, await current, list.scrollTop]
    const stable = scroller.scrollTo(item)
    scroll.push(scroller.running, await stable)
    const cancelled = scroller.scrollTo(item, { block: 'start' })
    scroller.cancel()
    scroller.cancel()
    scroll.push(await cancelled, await scroller.scrollTo(item, { behavior: 'instant', block: 'end' }), list.scrollTop)
    const shifting = scroller.scrollTo(item, { block: 'center', duration: 100 })
    list.firstElementChild.style.height = '1400px'
    scroll.push(await shifting, list.scrollTop)
    list.remove()
    scroll.push(await scroller.scrollTo(item))
    return {
      center, steps, frames, scroll, tag: target.localName, hasPath: path.includes('C'),
      measured: measured.box.width > 0, remaining: host.childElementCount,
    }
  }, sources)
  assert.deepEqual(result, {
    scroll: [0, true, 'cancelled', 'finished', 820, false, 'finished', 'cancelled', 'finished', 740, 'finished', 1320, 'missing'],
    center: { x: 220, y: 100 }, steps: [0, 1], frames: [0], tag: 'rect',
    hasPath: true, measured: true, remaining: 0,
  })
  console.log('通过 · 十个基础包独立加载、调用和清理，独立滚动的中间帧、替换与取消')
}

async function checkBundle(page) {
  const source = await readFile('packages/tour/dist/index.js', 'utf8')
  await page.goto('about:blank')
  await page.setViewportSize({ width: 960, height: 680 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setContent(`
    <button id="open">开始</button>
    <div id="scroll" style="height:500px;overflow:auto">
      <div style="height:1300px"></div>
      <button id="target">目标</button>
      <div style="height:300px"></div>
    </div>`)
  await page.evaluate(async code => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    window.lib = await import(url)
    URL.revokeObjectURL(url)
    window.logs = []
    document.querySelector('#open').focus()
    window.guide = lib.createTour({
      steps: [
        { title: '欢迎', content: '<h1>text</h1>' },
        { target: '#target', title: '滚动' },
        { target: () => document.querySelector('#target'), title: '自定义', arrow: false, mask: false, content: () => document.createElement('input') },
      ],
      closeOnBackdrop: false,
      onEnd: reason => logs.push(reason),
    })
    guide.start()
  }, source)
  assert.equal(await page.locator(panel + ' h1').count(), 0)
  assert.equal(await page.getAttribute(panel, 'data-placement'), 'center')
  await page.mouse.click(5, 5)
  assert.equal(await page.locator(root).count(), 1)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'close')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'next')
  await page.click(next)
  assert.ok(await page.locator(arrow + ' path:last-child').isVisible())
  assert.ok(await page.evaluate(() => document.querySelector('#scroll').scrollTop > 0))
  const scroller = await page.locator('#scroll').boundingBox()
  const highlight = await page.locator(hole).boundingBox()
  assert.ok(highlight.y + highlight.height < scroller.y + scroller.height, '高亮应留在嵌套滚动容器内')
  assert.ok(Math.abs(highlight.y + highlight.height / 2 - scroller.y - scroller.height / 2) <= 1,
    '滚动容器中的目标应在容器内垂直居中')

  async function expectMovement(change) {
    const before = await page.getAttribute(hole, 'd')
    await change()
    await page.waitForFunction(([selector, d]) => {
      const node = document.querySelector(selector)
      return node && node.getAttribute('d') !== d
    }, [hole, before])
  }
  await expectMovement(() => page.evaluate(() => { document.querySelector('#scroll').scrollTop += 80 }))
  await expectMovement(() => page.evaluate(() => { document.querySelector('#target').style.transform = 'translateX(45px)' }))
  await expectMovement(() => page.evaluate(() => { document.querySelector('#target').style.width = '128px' }))
  await page.setViewportSize({ width: 375, height: 680 })
  await page.waitForFunction(selector => document.querySelector(selector).getBoundingClientRect().right <= 375, panel)
  await expectMovement(() => page.evaluate(() => {
    const old = document.querySelector('#target')
    const replacement = old.cloneNode()
    replacement.style.width = '160px'
    replacement.textContent = '新的目标元素'
    old.replaceWith(replacement)
  }))
  assert.equal(await page.evaluate(() => guide.index), 1)
  await page.evaluate(() => guide.goTo(2))
  assert.equal(await page.locator(hole).count(), 0)
  assert.equal(await page.locator(arrow).count(), 0)
  assert.equal(await page.locator(panel + ' input').count(), 1)
  await page.evaluate(() => document.querySelector('#target').remove())
  await page.waitForSelector(root, { state: 'detached' })
  await page.evaluate(() => {
    guide.start()
    guide.refresh()
    guide.close()
    guide.start()
    guide.destroy()
    guide.destroy()
    guide.start()
  })
  assert.equal(await page.locator(root).count(), 0)
  assert.deepEqual(await page.evaluate(() => logs), ['missing', 'close', 'destroy'])

  const custom = await page.evaluate(() => {
    const calls = []
    const instance = lib.createTour({
      steps: [{ target: document.querySelector('#open'), title: '标题' }],
      modules: {
        popover(container, step) {
          calls.push(step.title)
          return lib.createPopover(container, step)
        },
        position() { return { x: 57, y: 66, placement: 'top' } },
        observe() { return () => calls.push('停止监听') },
      },
    })
    instance.start()
    calls.push(document.querySelector('[role=dialog]').style.left)
    instance.destroy()
    return calls
  })
  assert.deepEqual(custom, ['标题', '57px', '停止监听'])
  console.log('通过 · 独立 ESM、滚动跟随、键盘、节点替换、缺失目标、销毁与自定义模块')
}

async function checkScrollPadding(page) {
  await page.setViewportSize({ width: 920, height: 600 })
  await page.setContent(`<!doctype html>
    <style>html { scroll-padding-top: 48px } body { margin: 0 80px }</style>
    <header style="position:fixed;top:0;width:100%;height:48px">固定顶栏</header>
    <div style="height:800px"></div>
    <button id="above" style="scroll-margin-top: 10px !important">上方目标</button>
    <div style="height:1000px"></div>
    <button id="below">下方目标</button>
    <div style="height:800px"></div>`)
  const before = await page.getAttribute('#above', 'style')
  await page.evaluate(() => {
    window.guide = lib.createTour({
      padding: 16,
      steps: [
        { title: '向下', target: '#below' },
        { title: '向上', target: '#above', padding: 28 },
        { title: '原地', target: '#above', padding: 28 },
        { title: '禁用定位', target: '#below', scrollIntoView: false },
      ],
    })
    guide.start()
  })
  const bounds = () => page.locator(hole).evaluate(path => path.getBoundingClientRect().toJSON())
  const middle = (600 + 48) / 2
  const lower = await bounds()
  assert.ok(Math.abs(lower.y + lower.height / 2 - middle) <= 1, '向下滚动应居中在顶栏下方的可用区域')
  assert.equal(await page.getAttribute('#below', 'style'), null)
  await page.click(next)
  const { top, height } = await bounds()
  assert.ok(Math.abs(top + height / 2 - middle - 5) <= 1, '向上居中时应计入目标上方 10px 滚动偏移')
  assert.equal(top, (await page.locator('#above').boundingBox()).y - 28)
  assert.equal(await page.getAttribute('#above', 'style'), before)
  // The target is fully visible but off center.
  const y = await page.evaluate(() => {
    scrollBy(0, 100)
    return scrollY
  })
  await page.click(next)
  assert.equal(await page.evaluate(() => scrollY), y)
  await page.click(next)
  assert.equal(await page.evaluate(() => scrollY), y)
  await page.evaluate(() => {
    guide.close()
    scrollTo(0, document.querySelector('#above').offsetTop - 60)
    guide.start(1)
  })
  const edge = await bounds()
  assert.ok(Math.abs(edge.y + edge.height / 2 - middle - 5) <= 1, '元素可见但高亮贴边时也应居中')
  await page.evaluate(() => guide.close())
  await page.setViewportSize({ width: 360, height: 380 })
  await page.evaluate(() => {
    guide = lib.createTour({ steps: [{ title: '小屏', target: '#below', content: '第一行\\n第二行\\n第三行' }] })
    guide.start()
  })
  const box = await page.locator(panel).boundingBox()
  const small = await bounds()
  assert.ok(box.y + box.height <= small.top && small.bottom <= 380 - 12, '小屏应给气泡留出空间')
  await page.evaluate(() => guide.close())
  console.log('通过 · 贴边和越界居中、可见时保持原位、小屏避让、顶栏偏移与禁用定位')
}

async function checkMaskTransition(page) {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 900, height: 600 })
  await page.setContent(`<!doctype html>
    <div id="a" style="position:absolute;left:40px;top:50px;width:100px;height:40px"></div>
    <div id="b" style="position:absolute;left:600px;top:400px;width:200px;height:80px"></div>`)
  const frames = await page.evaluate(async ({ hole, panel }) => {
    window.logs = []
    window.guide = lib.createTour({
      steps: [
        { target: '#a', title: '起点' },
        { target: '#b', title: '终点' },
        { title: '完成', popover: { delay: 220, duration: 120 }, mask: { delay: 0, duration: 480 } },
      ],
      popover: { duration: 240 },
      mask: { allowInteraction: true, delay: 100, duration: 400 }, padding: 0,
      onStep: index => logs.push(index),
    })
    guide.start()
    const path = document.querySelector(hole)
    const start = performance.now()
    while (!logs.length) {
      if (performance.now() - start > 3000) throw new Error('初始气泡未完成')
      await new Promise(resolve => requestAnimationFrame(resolve))
    }
    async function sample() {
      guide.next()
      const values = []
      const start = performance.now()
      while (document.querySelector(panel).hasAttribute('aria-busy')) {
        if (performance.now() - start > 3000) throw new Error('高亮过渡未完成')
        if (document.querySelector(hole) !== path) throw new Error('动画时遮罩被替换')
        if (path.style.pointerEvents === 'none') throw new Error('过渡期间高亮口允许点击穿透')
        const { x, y, width, height } = path.getBBox()
        const style = getComputedStyle(document.querySelector(panel))
        const opacity = style.visibility === 'hidden' ? 0 : Number(style.opacity)
        values.push([x + width / 2, y + height / 2, width, height, opacity])
        await new Promise(resolve => requestAnimationFrame(resolve))
      }
      return values
    }
    const moving = await sample()
    const interactive = path.style.pointerEvents
    const closing = await sample()
    return { moving, closing, interactive }
  }, { hole, panel })
  assert.equal(frames.interactive, 'none')
  assert.ok(frames.moving.some(([, , w, , alpha]) => w === 100 && alpha > 0), '气泡先于高亮开始')
  assert.ok(frames.moving.some(([, , w, , alpha]) => w > 100 && w < 200 && alpha > 0 && alpha < 1),
    '气泡淡入和高亮移动应当重叠')
  assert.ok(frames.moving.some(([, , w, , alpha]) => w > 100 && w < 200 && alpha === 1), '气泡先完成')
  assert.ok(frames.closing.some(([, , w, , alpha]) => w < 200 && alpha === 0), '单步可以让高亮先动')
  assert.ok(frames.closing.some(([, , w, , alpha]) => w > 0 && alpha === 1), '收拢完成前可读到居中提示')
  assert.ok(frames.moving.some(([x, y, w, h]) =>
    x > 90 && x < 700 && y > 70 && y < 440 && w > 100 && w < 200 && h > 40 && h < 80))
  assert.ok(frames.closing.some(([x, y, w, h]) =>
    x > 450 && x < 700 && y > 300 && y < 440 && w > 0 && w < 200 && h > 0 && h < 80))
  for (const [x, y, w, h] of frames.closing) {
    assert.ok(Math.abs(x - 450 - 250 * w / 200) < 0.01)
    assert.ok(Math.abs(y - 300 - 140 * h / 80) < 0.01)
  }
  assert.equal(await page.getAttribute(hole, 'd'), '')
  assert.deepEqual(await page.evaluate(() => logs), [0, 1, 2])
  await page.keyboard.press('ArrowLeft')
  await page.locator(readyPanel).waitFor({ state: 'visible' })
  assert.equal(await page.locator(hole).evaluate(path => path.getBBox().width), 200)
  await page.evaluate(() => guide.prev())
  await page.waitForFunction(selector => document.querySelector(selector).getBBox().width < 190, hole)
  assert.equal(await page.evaluate(selector => {
    const previous = document.querySelector(selector).getAttribute('d')
    guide.goTo(2)
    return document.querySelector(selector).getAttribute('d') === previous
  }, hole), true)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator(root).count(), 0)
  assert.deepEqual(await page.evaluate(() => logs), [0, 1, 2, 1])
  console.log('通过 · 气泡和高亮并行动画、独立延迟、反向展开、连续切换与中途退出')
}

async function checkMovingTarget(page, fromTarget) {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 900, height: 600 })
  await page.setContent(`<!doctype html>
    <div id="origin" style="position:absolute;left:620px;top:50px;width:64px;height:40px"></div>
    <div id="list" style="margin:80px;height:200px;overflow:auto">
      <div style="height:340px"></div>
      <div id="item" style="width:120px;height:40px"></div>
      <div style="height:400px"></div>
    </div>`)
  const frames = await page.evaluate(async ({ hole, panel, arrow, fromTarget }) => {
    const list = document.querySelector('#list')
    const item = document.querySelector('#item')
    const steps = []
    const instance = lib.createTour({
      steps: [
        { title: '开始', target: fromTarget ? '#origin' : undefined, popover: { duration: 0 }, mask: { duration: 0 } },
        { target: item, title: '列表项' },
      ],
      scrollIntoView: { duration: 1200, easing: t => t },
      mask: { duration: 160, allowInteraction: true },
      onStep: index => steps.push(index),
    })
    instance.start()
    instance.next()
    const path = document.querySelector(hole)
    const samples = []
    const start = performance.now()
    while (steps.length < 2) {
      if (performance.now() - start > 3500) throw new Error('滚动高亮未完成')
      if (document.querySelector(arrow)) throw new Error('滚动结束前显示了箭头')
      const visible = getComputedStyle(document.querySelector(panel)).visibility === 'visible'
      const box = path.getBBox()
      const rect = item.getBoundingClientRect()
      samples.push({ scroll: list.scrollTop, visible, x: box.x, width: box.width, height: box.height, error: Math.abs(box.y - rect.top + 6) })
      if (box.width && path.style.pointerEvents === 'none') throw new Error('滚动期间高亮允许点击穿透')
      // Sample after both frame callbacks to avoid mixing scroll and mask positions from different frames.
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
    }
    const result = { samples, steps, end: list.scrollTop, interaction: path.style.pointerEvents }
    instance.destroy()
    return result
  }, { hole, panel, arrow, fromTarget })
  assert.equal(frames.end, 260)
  assert.ok(frames.samples.some(s => s.visible && s.scroll < frames.end && s.width < 132), '气泡应在滚动和高亮完成前展示')
  const initialWidth = fromTarget ? 76 : 0
  assert.ok(frames.samples.every(s => s.scroll >= 140 || (!s.visible && s.width === initialWidth)),
    '新目标露出前应保持当前高亮')
  if (fromTarget) {
    assert.ok(frames.samples.every(s => s.width >= 75.99 && s.width <= 132.01 && Math.abs(s.height - 52) < 0.01),
      '两个目标间应直接插值，不能先缩向中心')
    assert.ok(frames.samples.every(s => s.scroll >= 140 || s.x === 614), '等待滚动时保持上一帧的位置')
  }
  assert.ok(frames.samples.some(s => s.scroll < frames.end && s.width > initialWidth && s.width < 132), '滚动到位前应已开始过渡')
  const tracking = frames.samples.filter(s => s.width === 132 && s.scroll < frames.end && s.error < 1)
  assert.ok(new Set(tracking.map(s => s.scroll)).size >= 2, '高亮完成后仍应跟随移动的目标')
  assert.deepEqual(frames.steps, [0, 1])
  assert.equal(frames.interaction, 'none')
  console.log('通过 · 嵌套列表滚动跟随', fromTarget ? '目标之间直接过渡' : '从无目标步骤展开')
}

async function checkSmoothScroll(page) {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 920, height: 600 })
  await page.setContent(`<!doctype html><style>body { margin: 0 60px; height: 3600px }</style>
    <button id="first" style="position:absolute;top:1200px">中途目标</button>
    <button id="last" style="position:absolute;top:2600px">最终目标</button>`)
  await page.evaluate(() => {
    window.logs = []
    window.guide = lib.createTour({
      scrollIntoView: { duration: 240 },
      steps: [
        { title: '引言' },
        { title: '中途目标', target: '#first', scrollIntoView: { duration: 1500 } },
        { title: '最终目标', target: '#last' },
      ],
      onStep: i => logs.push(i),
      onEnd: reason => logs.push(reason),
    })
    guide.start()
  })
  await page.locator(readyPanel).waitFor({ state: 'visible' })
  await page.click(next)
  await page.waitForFunction(() => scrollY > 0)
  assert.equal(await page.locator(panel).isVisible(), false)
  assert.equal(await page.locator(arrow).count(), 0)
  assert.equal(await page.getAttribute(hole, 'd'), '')
  await page.keyboard.press('ArrowRight')
  await page.locator(readyPanel).waitFor({ state: 'visible' })
  assert.deepEqual(await page.evaluate(() => logs), [0, 2])
  assert.equal(await page.getAttribute(panel, 'aria-label'), '最终目标')
  const position = await page.locator('#last').boundingBox()
  assert.ok(Math.abs(position.y + position.height / 2 - 300) <= 1)
  assert.ok(await page.getAttribute(hole, 'd'))
  assert.equal(await page.locator(arrow).count(), 1)

  await page.evaluate(() => guide.prev())
  await page.waitForFunction(() => scrollY < 2300)
  await page.keyboard.press('Escape')
  const stopped = await page.evaluate(() => scrollY)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await page.evaluate(() => scrollY), stopped)
  assert.equal(await page.locator(root).count(), 0)
  assert.equal(await page.evaluate(() => document.documentElement.style.overflowY), '')
  assert.deepEqual(await page.evaluate(() => logs), [0, 2, 'close'])

  await page.evaluate(() => {
    window.scrollTo(0, 0)
    guide.start(2)
    const last = document.querySelector('#last')
    const replacement = last.cloneNode(true)
    replacement.style.top = '850px'
    last.replaceWith(replacement)
  })
  await page.locator(readyPanel).waitFor({ state: 'visible' })
  assert.deepEqual(await page.evaluate(() => logs), [0, 2, 'close', 2])
  assert.ok(Math.abs((await page.locator('#last').boundingBox()).y - 300) < 30)
  await page.evaluate(() => {
    guide.start(1)
    document.querySelector('#first').remove()
  })
  await page.waitForSelector(root, { state: 'detached' })
  assert.equal(await page.evaluate(() => logs.at(-1)), 'missing')
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    guide.start(2)
    guide.destroy()
  })
  assert.equal(await page.locator(root).count(), 0)
  assert.equal(await page.evaluate(() => logs.at(-1)), 'destroy')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  console.log('通过 · 目标出现前保持遮罩、连续切步、Esc 取消、目标替换和移除、销毁')
}

async function checkScrollLock(page, doctype) {
  await page.setViewportSize({ width: 920, height: 600 })
  await page.setContent(doctype + '<body></body>')
  await page.evaluate(() => {
    document.documentElement.style.overflowY = 'scroll'
    document.body.style.setProperty('overflow-x', 'hidden', 'important')
    document.body.innerHTML = `
      <div style="height:1050px"></div>
      <div id="nested" tabindex="0" style="width:200px;height:120px;overflow:auto">
        <div style="height:800px">目标内容</div>
      </div>
      <div style="height:1200px"></div>`
    window.guide = lib.createTour({
      steps: [{ title: '开始' }, { title: '长说明', target: '#nested', content: '向下阅读。'.repeat(500) }],
      mask: { allowInteraction: true },
    })
    window.scrollTo(0, 80)
    guide.start()
  })
  const wheel = async (x, y, delta) => {
    await page.mouse.move(x, y)
    await page.mouse.wheel(0, delta)
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  }
  await wheel(5, 5, 250)
  await page.keyboard.press('PageDown')
  assert.equal(await page.evaluate(() => window.scrollY), 80)
  await page.click(next)
  const y = await page.evaluate(() => window.scrollY)
  assert.ok(y > 80, '步骤切换仍然可以将目标滚动到可见区域')
  const nested = await page.locator('#nested').boundingBox()
  await wheel(nested.x + 30, nested.y + 30, 160)
  assert.equal(await page.evaluate(() => document.querySelector('#nested').scrollTop), 0)
  assert.equal(await page.evaluate(() => {
    const touch = new Touch({ identifier: 1, target: document.body })
    return document.body.dispatchEvent(new TouchEvent('touchmove', { touches: [touch], cancelable: true, bubbles: true }))
  }), false)

  const box = await page.locator(panel).boundingBox()
  await wheel(box.x + 80, box.y + 65, 200)
  await page.waitForFunction(selector => document.querySelector(selector).scrollTop > 0, panel)
  assert.equal(await page.evaluate(() => window.scrollY), y)

  await page.evaluate(() => guide.next())
  const original = ['scroll', '', 'hidden', 'important']
  const styles = () => page.evaluate(() => [
    document.documentElement.style.overflowY, document.body.style.overflowY,
    document.body.style.overflowX, document.body.style.getPropertyPriority('overflow-x'),
  ])
  assert.deepEqual(await styles(), original)
  await wheel(5, 5, 160)
  await page.waitForFunction(previous => window.scrollY > previous, y)
  await page.evaluate(() => {
    const other = lib.createTour({ steps: [{ title: '第二个实例' }] })
    guide.start()
    other.start()
    guide.close()
    window.other = other
  })
  assert.equal((await styles())[0], 'hidden')
  await page.evaluate(() => other.destroy())
  assert.deepEqual(await styles(), original)
  await page.evaluate(() => {
    guide.start(1)
    document.querySelector('#nested').remove()
  })
  await page.waitForSelector(root, { state: 'detached' })
  assert.deepEqual(await styles(), original)
  await page.evaluate(() => {
    window.free = lib.createTour({ steps: [{ title: '允许背景滚动' }], lockScroll: false })
    free.start()
  })
  assert.deepEqual(await styles(), original)
  const before = await page.evaluate(() => window.scrollY)
  await wheel(5, 5, 100)
  await page.waitForFunction(previous => window.scrollY > previous, before)
  await page.evaluate(() => free.destroy())
  console.log('通过 · 背景滚动锁、气泡滚动、步骤定位、实例共存与样式恢复', doctype ? '标准模式' : '兼容模式')
}

const server = await preview({ root: 'playground', preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  const path = process.env.CHROME_PATH
  browser = await chromium.launch(path ? { executablePath: path } : { channel: 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  await page.setViewportSize({ width: 320, height: 660 })
  const home = server.resolvedUrls.local[0]
  await page.goto(new URL('tour.html', home).href)
  await page.waitForSelector('#start')
  assert.equal(page.url(), new URL('index.html', home).href)
  for (const width of [1250, 375, 320, 768]) {
    await checkDemo(page, home, width)
  }
  await checkModules(page)
  await checkBundle(page)
  await checkScrollPadding(page)
  await checkMaskTransition(page)
  await checkMovingTarget(page, false)
  await checkMovingTarget(page, true)
  await checkSmoothScroll(page)
  await checkScrollLock(page, '<!doctype html>')
  await checkScrollLock(page, '')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
