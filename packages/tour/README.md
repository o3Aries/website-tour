# @o3aries/website-tour

给网页添加分步引导。用一个选择器高亮目标，允许用户在指定步骤直接操作页面，再用居中提示结束导览。内置平滑滚动、自动定位和可自定义的 SVG 箭头。

原生 JavaScript 和 TypeScript 项目都可以使用。提供 ESM 入口与类型声明，无需 UI 框架或额外的 CSS 文件。可在 [GitHub 仓库](https://github.com/o3Aries/website-tour) 查看源码和本地演示说明。

## 快速开始

在 Website Tour 工作区内可以直接导入。发布到 npm 后，在使用 Vite 等构建工具的项目中运行以下命令。

```sh
npm install @o3aries/website-tour
```

假设页面上有一个标题输入框和一个导出按钮。

```html
<button id="help">开始引导</button>
<input id="name" aria-label="明信片标题" placeholder="山间来信">
<button id="save" style="margin-left: 6rem">导出 SVG</button>
```

在页面入口文件中创建导览，等元素挂载后绑定按钮。

```js
import { createTour } from '@o3aries/website-tour'

const tour = createTour({
  steps: [
    {
      target: '#name',
      title: '写下标题',
      content: '点一下高亮区域，输入你想去的地方。',
      mask: { allowInteraction: true },
    },
    {
      target: '#save',
      title: '导出明信片',
      content: '以后可以从这里保存 SVG 文件。',
    },
    {
      title: '准备好了',
      content: '点击完成，回到编辑器。',
    },
  ],
  onEnd(reason) {
    if (reason === 'complete') console.log('已看完引导')
  },
})

document.querySelector('#help')?.addEventListener('click', () => tour.start())
```

点击「开始引导」后，试着在高亮区域输入文字，再点两次「下一步」。最后一步省略了 `target`，高亮口会向屏幕中央收拢，只留下遮罩和居中的提示框。

如果直接使用浏览器原生模块，可以把构建产物 `dist/index.js` 复制到页面旁，命名为 `website-tour.js`。在 `<script type="module">` 中从 `'./website-tour.js'` 导入，通过 HTTP 服务访问页面。

## 自定义箭头

只需要改箭头尖时，给 `head` 传一个返回 SVG 路径字符串的函数。画一个水平向右的图形，把尖端放在 `(w, h / 2)`。Tour 会沿曲线移动它，并根据切线方向旋转。

```ts
import { createTour, type ArrowOptions } from '@o3aries/website-tour'

const arrow: ArrowOptions = {
  color: '#ffda59',
  width: 3,
  dash: '6 5',
  bend: 28,
  duration: 500,
  headWidth: 20,
  headHeight: 16,
  headInset: 10,
  head: (w, h) => `M0 0 L${w} ${h / 2} L0 ${h} L${w / 4} ${h / 2} Z`,
}

const tour = createTour({
  arrow,
  steps: [
    { target: '#name', title: '给明信片取名' },
    { target: '#save', title: '导出作品', arrow: { bend: 0 } },
  ],
})

tour.start()
```

| 想调整的部分 | 选项 |
| --- | --- |
| 线条 | `color` 同时设置线条和箭头尖的颜色，`width` 设线宽，`dash` 对应 SVG 的 `stroke-dasharray` |
| 形状 | `bend: 0` 画直线，负值反向弯曲。也可以用 `controls(start, end)` 返回两个三次贝塞尔控制点，覆盖 `bend` |
| 两端留白 | `gapStart` 控制线条离提示框多远，`gapEnd` 控制箭头尖离高亮边缘多远，默认各 5 px |
| 线条穿出尖端 | 增大 `headInset`，让线条提前结束。默认值是 `Math.max(headWidth, width) / 2` |
| 绘制动画 | `duration` 默认 420 ms，`easing` 将时间进度映射到曲线参数 |

如果提示框和高亮框相交、相接，或间距不足以容纳两端留白，箭头会自动隐藏。可以增大步骤的 `gap` 或换一个 `placement`。

## 配置步骤

`createTour({ steps })` 至少需要一步。每一步都要有 `title`。TypeScript 项目可以从主入口导入 `TourOptions`、`Step`、`Tour` 和 `EndReason` 类型。

- `target` 接受 CSS 选择器、DOM 元素或返回元素的函数，例如 `() => document.querySelector('#save')`。省略它会显示居中提示。
- `content` 接受纯文本或返回新 `HTMLElement` 的函数。字符串中的 HTML 会按文本显示。

下表中的选项既可以写在 `createTour` 顶层，也可以写在单个步骤上。单步设置优先。`arrow`、`mask`、`popover`、`scrollIntoView` 的对象配置按字段合并，所以上例第二步改成直线后仍保留了黄色和虚线。

| 选项 | 默认行为 | 常用设置 |
| --- | --- | --- |
| `placement` | 优先下方，空间不足时尝试其他方向 | `'top'`、`'bottom'`、`'left'`、`'right'` |
| `padding` | 高亮向目标四周扩展 6 px | 设为 `0` 贴合目标 |
| `gap` | 提示框与高亮框相距 90 px，关闭箭头时为 16 px | 空间不足时会自动缩短 |
| `arrow` | 绘制曲线箭头 | 传入 `ArrowOptions` 或用 `false` 关闭 |
| `mask` | 遮罩拦截点击 | `allowInteraction: true` 开放高亮区。用 `color`、`ring`、`radius` 调整外观，`mask: false` 移除遮罩 |
| `popover` | 提示框淡入 | 可设置 `duration`、`delay`、`easing` |
| `accent` | 主按钮为 `#4346ce` | 传入 CSS 颜色 |
| `scrollIntoView` | 需要时平滑滚动到目标 | `{ behavior: 'instant' }` 立即定位，`false` 关闭自动滚动 |

## 滚动与动画

默认锁定背景滚动，提示框内的长内容仍然可以滚动。切步时，Tour 会检查嵌套滚动容器。高亮区域四周已有 12 px 留白时保持原位，需要纵向滚动时尽量居中。如果居中后放不下提示框，就只滚动必要的距离。

目标进入可见区域时，提示框和高亮框分别开始计时。两步都有目标时，高亮从当前位置直接移向下一个目标。滚动、提示框淡入和高亮过渡都结束后，Tour 才开始画箭头、开放允许的交互并调用 `onStep`。

| 动作 | 默认延迟 | 默认时长 |
| --- | --- | --- |
| 平滑滚动 | 0 ms | 400 ms |
| 提示框淡入 | 0 ms | 160 ms |
| 高亮移动或展开 | 60 ms | 320 ms |
| 进入无目标步骤时收拢高亮 | 0 ms | 480 ms |

例如，让最后一步的提示框在高亮收拢到一半时开始淡入。

```js
import { createTour } from '@o3aries/website-tour'

const tour = createTour({
  scrollIntoView: { block: 'smart', duration: 350 },
  steps: [
    { target: '#name', title: '写下标题' },
    { title: '完成', mask: { duration: 480 }, popover: { delay: 240 } },
  ],
})

tour.start()
```

设置 `duration: 0` 和 `delay: 0` 可跳过对应过渡。系统开启「减少动态效果」时会跳过动画和延迟。页面有固定顶栏时，可在滚动容器上设置 `scroll-padding-top`，或用 `scrollIntoView.margin` 额外留出空间。

## 控制导览

| 实例成员 | 用途 |
| --- | --- |
| `tour.start(index = 0)` | 从指定步骤启动，下标从 0 开始 |
| `tour.index` | 读取当前下标，未运行时为 `-1` |
| `tour.prev()`、`tour.next()` | 切换步骤，在最后一步调用 `next()` 完成导览 |
| `tour.goTo(index)` | 在运行中跳转，无效下标会被忽略 |
| `tour.refresh()` | 重新测量目标和提示框，更新位置 |
| `tour.close()` | 关闭并清理当前导览，之后可再次启动 |
| `tour.destroy()` | 永久销毁实例，适合在组件卸载时调用 |

以下设置只放在 `createTour` 顶层。

- `onStep(index, step)` 在步骤就绪时调用。过渡中被跳过的步骤不会触发它。
- `onEnd(reason)` 在清理后调用。结束原因包括看完全部步骤 `complete`、主动关闭 `close`、目标缺失 `missing` 和运行中销毁 `destroy`。
- `labels` 可覆盖 `prev`、`next`、`finish`、`close` 按钮文案。`zIndex` 设置整层导览的层级。
- `lockScroll: false` 允许用户滚动背景。`closeOnBackdrop: false` 禁用点击遮罩退出。
- `keyboard: false` 关闭左右方向键和 Esc 快捷键。默认在输入框内保留方向键的光标操作。启用遮罩时，Tab 在提示框和允许交互的目标之间循环。

## 单独画一支箭头

主入口也导出了各个模块。只想连接两个元素时，直接将两个元素的视口坐标传给 `createArrow` 返回的实例即可。

```js
import { createArrow } from '@o3aries/website-tour'

const from = document.querySelector('#name')
const to = document.querySelector('#save')

if (from && to) {
  const arrow = createArrow(document.body)
  arrow.update(from.getBoundingClientRect(), to.getBoundingClientRect(), {
    color: '#4346ce',
    gapStart: 2,
    gapEnd: 2,
  })
  // 演示结束后移除箭头
  setTimeout(() => arrow.destroy(), 3000)
}
```

两个元素之间要留出足够的间距。独立使用时，元素移动后需要重新测量并调用 `update(fromRect, toRect, options, false)`，最后一个参数用于跳过动画重播。

## 替换模块

可以只替换一个模块，其他模块继续使用默认实现。例如，复用提示框的导航和焦点行为，给它加一条品牌色边框。

```js
import { createPopover, createTour } from '@o3aries/website-tour'

const tour = createTour({
  steps: [{ target: '#save', title: '导出作品' }],
  modules: {
    popover(container, state) {
      const panel = createPopover(container, state)
      panel.element.style.borderRadius = '4px'
      panel.element.style.borderLeft = '5px solid teal'
      return panel
    },
  },
})

tour.start()
```

| 配置键 | 主入口导出的默认实现 | 职责 |
| --- | --- | --- |
| `modules.controller` | `createController` | 步骤状态和结束原因 |
| `modules.scroller` | `createScroller` | 滚动、等待和取消 |
| `modules.mask` | `createMask` | 高亮和背景点击 |
| `modules.popover` | `createPopover` | 提示内容和导航 |
| `modules.position` | `placePopover` | 提示框定位 |
| `modules.arrow` | `createArrow` | 绘制连线和箭头尖 |
| `modules.observe` | `observeLayout` | 监听布局变化 |

完全自定义提示框时，把元素挂到 `container`，设置 `position: fixed` 和 `pointer-events: auto`，提供可聚焦的导航按钮，返回 `{ element, destroy }`。Tour 负责设置 `left` 和 `top`，模块负责在 `destroy()` 中释放自己的资源。

自定义箭头和遮罩都要提供 `update` 与 `destroy`。连续开启遮罩的步骤共用同一实例。要保留移动动画，可以额外实现 `current` 和 `transitionTo(target, options, onFinish, readTarget)`，每帧通过 `readTarget?.() ?? target` 获取目标位置，并在过渡结束时调用 `onFinish?.()`。

## 常见问题

**为什么启动后立即结束？** 指定了 `target` 却找不到元素、元素脱离文档或宽高为零时，导览会以 `missing` 结束。异步页面请等目标渲染后再进入对应步骤。选择器或函数可以在同一帧内重新找到被替换的节点。

**如何在框架里使用？** 默认模块创建实例时不读取 DOM。等页面挂载后再调用 `start()`，卸载时调用 `destroy()`。目标应与导览处在同一文档内，跨 iframe 和跨页面续播需要应用自行处理。

**为什么提示框挡住了目标？** 目标几乎占满视口时，四周可能都没有足够空间。可以选中更小的子元素，或通过 `modules.position` 自定义定位。

## 许可证

MIT © 2026 o3Aries。完整许可条款见安装包中的 `LICENSE` 文件。
