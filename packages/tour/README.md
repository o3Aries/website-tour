# Website Tour 使用指南

先在根目录运行 `pnpm dev`，打开[引导实验室](http://127.0.0.1:5173/tour.html)。右侧的小图通过独立的 `createArrow` 预览样式。展开「提示框与高亮框动画」调节延迟和时长，时间条会同步变化。点击「开始引导」或下方任一步骤体验效果。

## 在原生页面使用

运行 `pnpm build:tour` 后，复制 `packages/tour/dist/index.js` 到网站中，下面假设将它命名为 `website-tour.js`。ESM 文件已包含几何计算和默认样式。使用 HTTP 服务打开 HTML。

```html
<button id="help">使用说明</button>
<input id="name" placeholder="作品名称">
<button id="save">保存</button>

<script type="module">
  import { createTour } from './website-tour.js'

  const tour = createTour({
    steps: [
      { target: '#name', title: '命名作品', content: '试着在这里输入一个名字。', mask: { allowInteraction: true } },
      { target: '#save', title: '保存作品', placement: 'bottom' },
      { title: '引导完成', content: '现在可以自由编辑了。', mask: { duration: 500 } },
    ],
    arrow: { color: '#ffda59', duration: 450 },
    onEnd(reason) { console.log(reason) },
  })

  document.querySelector('#help').onclick = () => tour.start()
</script>
```

在当前 pnpm 工作区中可以直接从 `@website-tour/tour` 导入。实例创建时不读取 DOM。放到框架里时，等目标挂载后调用 `start()`，组件卸载时调用 `destroy()`。当前包供本地工作区使用，尚未发布到 npm。

## 控制步骤

| 接口 | 行为 |
| --- | --- |
| `start(index = 0)` | 从指定下标进入，从 0 开始。重新调用会重建当前步骤 |
| `next()`、`prev()`、`goTo(index)` | 已启动时切换，最后一步前进会完成，无效下标不生效 |
| `index` | 当前下标，未运行时为 −1 |
| `refresh()` | 立即重新测量和定位 |
| `close()` | 移除当前引导，之后可再次启动 |
| `destroy()` | 销毁实例，之后调用 start 无效 |

`steps` 至少包含一步。每步需要 `title`，其余字段可选。

- `target` 接受选择器、Element 或返回元素的函数。省略时显示居中气泡。指定的元素不存在、脱离文档或没有宽高时，引导结束并报告 `missing`。同一帧内节点被替换时，选择器和函数可以命中新节点。
- `content` 接受纯文本或返回新 HTMLElement 的函数。字符串不会解析为 HTML。复杂交互可替换整个气泡。
- `placement` 接受 top、bottom、left、right，默认 bottom。首选边放不下时会尝试其他边，再缩小间距。默认气泡宽度最多 336 px，内容过长时内部可滚动。
- `padding` 控制高亮向目标外扩的距离，默认 6 px。`gap` 控制高亮和气泡之间的间距，有箭头时默认 90 px，关闭箭头时默认 16 px。
- `mask` 可设置 `color`、`ring`、`radius`、`allowInteraction`。默认阻止点击目标，设为 `true` 后可点击高亮区域并用 Tab 访问其中的控件。传入 `mask: false` 可关闭遮罩。
- `popover` 控制提示框的淡入动画。可单独设置 `duration`、`delay` 和 `easing`，和高亮框的动画互相独立。
- `accent` 设置主按钮颜色。
- `scrollIntoView` 默认开启。高亮外已有 12 px 留白时保持原位。需要纵向滚动时尽量将目标居中，横向只滚动必要的距离。居中后放不下气泡时改用就近滚动。页面有固定顶栏时，可在滚动容器上设置 `scroll-padding-top` 预留顶栏高度。

上述选项以及 `arrow` 支持全局和单步设置，单步优先。`popover`、`arrow`、`mask` 与 `scrollIntoView` 按字段合并。后三者还可以设为 false 关闭。

滚动默认耗时 400 ms。两个有目标的步骤之间，高亮框从当前位置直接移向下一处。需要滚动时，先保留当前高亮框的位置和大小，暂时拦截点击。新目标进入可见区域后，提示框和高亮框分别开始计时，并跟随目标移动。滚动、提示框淡入和高亮过渡都完成后，才绘制箭头、恢复目标交互并触发 `onStep`。中途切步、关闭或销毁会取消旧动画。可以使用[滚动模块的选项](../scroller/README.md)，其中 `margin` 在高亮留白之外叠加。

可见性检测使用 [observeEntry](../observer/src/index.ts)，会考虑嵌套滚动容器的裁剪。如果浏览器缺少 `IntersectionObserver`，或滚动结束前未收到进入通知，则在滚动结束后开始高亮过渡。

```ts
const guide = createTour({
  scrollIntoView: { duration: 350, block: 'smart' },
  steps: [
    { target: '#name', title: '名称' },
    { target: '#save', title: '保存', scrollIntoView: { behavior: 'instant' } },
  ],
})
```

全局 `labels` 可覆盖 prev、next、finish、close 文案。`keyboard: false` 禁用方向键与 Esc 快捷键，默认在输入框中保留光标移动行为。`closeOnBackdrop: false` 禁用点击背景退出。`zIndex` 设置整个引导的层级。

Tour 默认锁定背景滚动。引导期间可以滚动气泡内的长内容，切换步骤时仍会按 `scrollIntoView` 自动定位。退出时恢复页面原有的滚动样式，保留最后一次定位的位置。若希望用户能在引导期间滚动背景，在 `createTour` 的全局选项中设置 `lockScroll: false`。

回调 `onStep(index, step)` 在步骤就绪后触发。过渡期间被跳过的步骤不会触发该回调。`onEnd(reason)` 在清理后触发，原因有 complete、close、missing、destroy。退出会取消动画帧、移除引导 DOM 与键盘监听，并尝试恢复进入前的焦点。

## 提示框和高亮框的并行动画

默认提示框立即开始淡入，耗时 160 ms。高亮框等待 60 ms，再用 320 ms 移动或展开。两段动画从目标可见时分别计时，各自的 `delay` 决定何时开始，`duration` 决定持续时间，`easing` 决定缓动曲线。

省略 `target` 可显示居中提示，适合欢迎页和结束页。已有高亮会立即开始向视口中心收拢，默认耗时 480 ms。没有箭头，背景遮罩保留。设置 `mask: false` 会移除整层遮罩。

```ts
const guide = createTour({
  popover: { duration: 160, delay: 0 },
  mask: { duration: 360, delay: 80 },
  steps: [
    { target: '#name', title: '写下标题' },
    { target: '#save', title: '保存作品', popover: { duration: 220 } },
    // 最后一步让高亮先收拢一段距离，再淡入提示框。
    { title: '引导完成', mask: { delay: 0, duration: 480 }, popover: { delay: 240 } },
  ],
})
```

设置 `duration: 0, delay: 0` 可以单独跳过某个动画。系统偏好减少动态效果时会跳过动画和延迟。单独使用气泡包时，`fadeInPopover(element, options, onFinish)` 返回取消函数。

单独使用遮罩时，`update` 立即绘制，`transitionTo` 从当前画面开始过渡。两者都会取消未结束的过渡。`mask.current` 返回当前帧的高亮矩形，无高亮时返回 `null`。自定义遮罩也可以提供这个只读属性，让 Tour 在跨屏滚动时保留当前高亮。动画期间高亮口暂时拦截点击，到位后才按 `allowInteraction` 开放交互。

```ts
import { createMask } from '@website-tour/mask'

const mask = createMask(document.body)
mask.update({ x: 40, y: 60, width: 120, height: 40 })
mask.transitionTo({ x: 150, y: 280, width: 180, height: 60 }, { duration: 350 }, () => {
  mask.transitionTo(null, { duration: 500 }, () => mask.destroy())
})
```

## 自定义箭头

箭头沿气泡与高亮区域的相向边界连接。两框相交、接触、间距不够时隐藏箭头。默认遵循系统的减少动态效果偏好。

```ts
import { createArrow, type ArrowOptions } from '@website-tour/arrow'
import { easeInOut } from '@website-tour/animation'

const style: ArrowOptions = {
  color: '#4346ce',
  width: 3,
  dash: '6 5',
  bend: 26,
  duration: 500,
  easing: easeInOut,
  gapStart: 6,
  gapEnd: 8,
  headWidth: 18,
  headHeight: 14,
  headInset: 9,
  head: (w, h) => `M0 0 L${w} ${h / 2} L0 ${h} L${w / 4} ${h / 2} Z`,
}

const arrow = createArrow(document.body)
const from = document.querySelector('#name')!
const to = document.querySelector('#save')!
arrow.update(from.getBoundingClientRect(), to.getBoundingClientRect(), style)
// 位置改变时再次调用 update，第四个参数传 false 可跳过重播。
// 不再使用时调用 arrow.destroy()。
```

同一份 style 可以传给 `createTour({ steps, arrow: style })`。设置 `bend: 0` 绘制直线，负值向另一侧弯曲。可传入 `controls(start, end)` 返回两个自定义控制点来替代 bend。尖端路径默认朝右，顶点放在 (w, h / 2)。动画按贝塞尔参数 t 推进，速度随曲线变化。

`gapEnd` 决定箭头尖与目标的间距。`headInset` 决定线身在尖端之前多少像素停止，默认取箭头宽度和线宽两者较大值的一半。使用自定义空心箭头时可按形状调整，设为 0 会让线身一直画到尖端。

## 独立模块与替换

下列模块可以按包直接引入，原有的 `@website-tour/tour` 入口也保留了这些导出。使用 `modules` 覆盖其中一个即可替换 Tour 的默认实现。自定义模块负责释放自己创建的资源。

| modules 键 | 入口 | 职责 |
| --- | --- | --- |
| controller | [createController](../controller/src/index.ts) | 纯步骤状态和结束原因 |
| scroller | [createScroller](../scroller/src/index.ts) | 每个 Tour 实例独立控制滚动、等待完成和取消 |
| mask | [createMask](../mask/src/index.ts) | 在高亮区挖孔、描边和处理背景点击 |
| popover | [createPopover](../popover/src/index.ts) | 标题、内容、计数和导航按钮 |
| position | [placePopover](../position/src/index.ts) | 从目标框、气泡尺寸和视口计算位置 |
| arrow | [createArrow](../arrow/src/index.ts) | 两个矩形之间的 SVG 动画 |
| observe | [observeLayout](../observer/src/index.ts) | 只在步骤显示期间逐帧比较矩形和视口尺寸，变化时通知定位，返回停止监听函数 |

监听包名是 `@website-tour/observer`，配置键沿用 `modules.observe`。箭头包复用 [animation](../animation/src/index.ts) 的计时逻辑。默认线性推进参数 t，可以传入 `easing` 调整进度。调用 `animate(duration, draw, easing)` 可独立启动动画，返回的函数用于取消后续帧。

例如只改气泡外观，可以复用按钮和键盘操作。

```ts
import { createPopover, createTour } from '@website-tour/tour'

const guide = createTour({
  steps: [{ target: '#save', title: '保存作品' }],
  modules: {
    popover(container, state) {
      const panel = createPopover(container, state)
      panel.element.style.borderRadius = '4px'
      panel.element.style.borderLeft = '5px solid teal'
      return panel
    },
  },
})
guide.start()
```

完全自定义气泡时返回 `{ element, destroy }`。将 element 挂到 container 下，使用 fixed 定位并启用 pointer-events，提供可聚焦的导航按钮。Tour 设置 left 和 top。自定义箭头与遮罩只需提供 `update` 和 `destroy`。连续启用遮罩的步骤共用同一实例。自定义遮罩可选实现 `transitionTo(target, options, onFinish, readTarget)`，每帧通过 `readTarget?.() ?? target` 获取当前终点，结束时调用 `onFinish?.()` 通知 Tour。参数见 [TourOptions](src/tour.ts)。

## 从哪里开始读

1. 先读 [curveFrame](../geometry/src/curve.ts)。第 15–18 题中间结果 E、F、G、H、I、R 只算一次。前段是 A、E、H、R，方向由 H → I 得出。
2. 再读 [connectRects 和 createArrow](../arrow/src/index.ts)。找到每帧更新 SVG 路径、平移和旋转箭头尖的地方。修改 bend 观察轨迹。
3. 对照 [演示页](../../playground/tour.ts) 的 steps 与 [createTour](src/tour.ts) 的 show、paint、clearStep，沿一次「下一步」追踪渲染和清理。
4. 在根目录执行 `pnpm test:all` 检查算法与控制器，执行 `pnpm test:browser` 用 Chrome 检查生产构建。测试需要本机 Chrome，或通过 `CHROME_PATH` 指定 Chromium。

当前以同一文档内、已有可见尺寸的目标为范围。异步页面应在目标准备好后启动。超大目标占满视口时气泡可能覆盖目标，必要时选择更小的子元素或替换定位函数。跨 iframe、跨页面续播和框架适配器未包含在这一版中。
